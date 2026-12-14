'use strict';
// ══════════════════════════════════════════════════════
// 36j-kuheval.js — 흰수리(KUH-1CG) 훈련 · 평가 2 — 교범 보완 '20대 주제' 묶음 4(표준화 평가 18 · 비행 전 브리핑 19)
//   ⑱ 표준화 평가 자동 채점 — 기동별 허용 오차 두 겹(표준 ± · 최대 ±)으로 구간(실시간 5 Hz 또는 📋 강평의 A~B 구간)을 잰다:
//      허용 안 비율(In-Tolerance %) · RMSE · 최대 이탈 → 항목마다 S · A · B · Re-check, 전체는 가장 낮은 항목.
//      기본 프로파일 — 정밀 제자리비행(RA ±3/±5 ft · 위치 ±5/±10 ft · 기수 ±5/±10°) · 순항(IAS ±5/±10 kt · 고도 ±50/±100 ft · 기수 ±5/±10°) ·
//      계기접근 ILS(IAS ±5/±10 kt · LOC · GS ±½/±1 dot) · 자동회전(활공 75 ±5/±10 kt · NR 무동력 녹색). 기관 기준표가 있으면 JSON(kuhEvalCfg)만 바꾼다.
//      등급 기준(기본): S — 표준 안 90% 이상이고 최대 이탈이 최대 ± 안 · A — 표준 안 75% · 최대 ± 안 95% · B — 최대 ± 안 80% · 그 밖 Re-check
//   ⑲ 비행 전 브리핑 한 장 — 기상 · 환경(PA · OAT · DA · 바람 정풍/측풍/배풍) · W/B(36e kuhWbCalc — 운용 · 승무원 · 탑승자 · 화물 · 연료 · TOW · 종횡 CG · ZFW CG) ·
//      성능(09h perfExt — MTA · IGE/OGE 요구 토크와 여유 · MAX GW · VNE 동력/무동력 · Vy · OEI 상승률) · 연료(총 · 순항 흐름 · 예비 340 · BINGO · 최대 체공 · 항속)
//      → 인쇄(새 창) · HTML 파일로 저장
// ══════════════════════════════════════════════════════
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const _nrB = () => { const lo = kuhLimV('nrOffLo'), hi = kuhLimV('nrOffHi'), m = (lo + hi) / 2; return [m, (hi - lo) / 2, Math.max(kuhLimV('nrOffHiRed') - m, m - kuhLimV('nrOffLoRed'))]; };
  // 항목: { k, name, unit, tgt('start' 이면 시작할 때 값), t1(표준 ±), t2(최대 ±) }
  function _evalDef0() {
    const [nm, n1, n2] = _nrB();
    const I = (k, name, unit, tgt, t1, t2) => ({ k, name, unit, tgt, t1, t2 });
    return {
      grade: { S1: 90, A1: 75, A2: 95, B2: 80 },
      prof: {
        hover: { name: '정밀 제자리비행', items: [I('ra', 'RA 고도', 'ft', 'start', 3, 5), I('pos', '위치 이탈', 'ft', 0, 5, 10), I('hdg', '기수', '°', 'start', 5, 10)] },
        cruise: { name: '순항', items: [I('ias', '지시속도', 'kt', 'start', 5, 10), I('alt', '고도', 'ft', 'start', 50, 100), I('hdg', '기수', '°', 'start', 5, 10)] },
        ils: { name: '계기접근(ILS)', items: [I('ias', '지시속도', 'kt', 'start', 5, 10), I('loc', 'LOC 편차', 'dot', 0, 0.5, 1), I('gs', 'GS 편차', 'dot', 0, 0.5, 1)] },
        auto: { name: '자동회전', items: [I('ias', '활공 속도', 'kt', 75, 5, 10), I('nr', 'NR(무동력)', '%', nm, n1, n2)] },
      },
    };
  }
  const _EV_KEYS = { ra: 'RA', pos: '위치', hdg: '기수', ias: 'IAS', alt: '고도', loc: 'LOC', gs: 'GS', nr: 'NR', vs: '승강률', bnk: '경사' };
  function _evalCfgOk(c) {
    if (!c || typeof c !== 'object' || !c.prof || typeof c.prof !== 'object') return '형식이 아닙니다({ grade, prof })';
    for (const [id, p] of Object.entries(c.prof)) {
      if (!p || !Array.isArray(p.items) || !p.items.length) return `${id} — items 가 없습니다`;
      for (const it of p.items) {
        if (!_EV_KEYS[it.k]) return `${id} — 모르는 값 ${it.k}`;
        if (!(it.t1 > 0) || !(it.t2 >= it.t1)) return `${id} · ${it.k} — t1 > 0 · t2 ≥ t1`;
        if (it.tgt !== 'start' && !Number.isFinite(+it.tgt)) return `${id} · ${it.k} — tgt 는 숫자나 'start'`;
      }
    }
    return '';
  }
  const kuhEval = { cfg: null, cur: null, last: null, hist: lsJson('kuhEvalHist', []) || [] };
  if (!Array.isArray(kuhEval.hist)) kuhEval.hist = [];
  { const c = lsJson('kuhEvalCfg', null); kuhEval.cfg = c && !_evalCfgOk(c) ? c : _evalDef0(); }
  function kuhEvalCfgSet(c) {
    if (typeof c === 'string') { try { c = JSON.parse(c); } catch (e) { return '읽을 수 없는 JSON'; } }
    if (c === null) { kuhEval.cfg = _evalDef0(); lsDel('kuhEvalCfg'); return ''; }
    const why = _evalCfgOk(c); if (why) return why;
    c.grade = Object.assign({}, _evalDef0().grade, c.grade || {});
    kuhEval.cfg = c; lsSetJson('kuhEvalCfg', c); return '';
  }
  // CDI 편차(dot · + 코스 오른쪽) — PFD HSI 와 같은 기준(03b-pfd-draw.js)
  function kuhCdiDots() {
    try {
      if (navSrc === 'FMS') { if (!(S.awp >= 0 && S.awp < S.wps.length)) return null; return clamp(courseXtk(activeCourseLine()) / rnp, -1.25, 1.25) * 2; }
      if (navLat == null || navLon == null || !navInRange(navRadios[navSrc])) return null;
      const dev = normAS(bearing(navLat, navLon, S.lat, S.lon) - normA(vorObsCrs + 180));
      return clamp(-Math.sin(dev * D2R) / Math.sin(15 * D2R), -1.25, 1.25) * 2;
    } catch (e) { _swallow(e); return null; }
  }
  // 지금 값
  function _evLive(k, st) {
    switch (k) {
      case 'ra': try { return radarAltFt(); } catch (e) { return null; }
      case 'pos': { const [n, e] = llNEm(st.lat, st.lon, S.lat, S.lon); return Math.hypot(n, e) / FT2M; }
      case 'hdg': return S.hdg;
      case 'ias': return afcsIasNow();
      case 'alt': return S.alt;
      case 'loc': return kuhCdiDots();
      case 'gs': { const g = gsDeviation(); return g ? g.dots : null; }
      case 'nr': try { return engParams().nr; } catch (e) { return null; }
      case 'vs': return S.vs;
      case 'bnk': return S.bnk;
    }
    return null;
  }
  // 📋 강평 기록 한 줄의 값(RA · LOC · GS 는 기록에 없다)
  function _evRow(k, r, r0) {
    switch (k) {
      case 'pos': { const [n, e] = llNEm(r0.lat, r0.lon, r.lat, r.lon); return Math.hypot(n, e) / FT2M; }
      case 'hdg': return r.hdg; case 'ias': return r.ias; case 'alt': return r.alt; case 'nr': return r.nr; case 'vs': return r.vs; case 'bnk': return r.bnk;
    }
    return null;
  }
  const _evWrap = (k, d) => (k === 'hdg' ? ((d + 540) % 360) - 180 : d);
  function _evNew(pid, val) {
    const P = kuhEval.cfg.prof[pid]; if (!P) return null;
    const acc = {};
    P.items.forEach(it => {
      const v0 = val(it.k);
      acc[it.k] = { it, tgt: it.tgt === 'start' ? v0 : +it.tgt, n: 0, in1: 0, in2: 0, sq: 0, max: 0, none: 0 };
    });
    return { pid, name: P.name, t: 0, at: Date.now(), acc };
  }
  function _evAdd(E, val, dt) {
    E.t += dt;
    Object.values(E.acc).forEach(a => {
      const v = val(a.it.k);
      if (a.tgt == null && Number.isFinite(v)) a.tgt = v;   // 'start' 목표인데 시작할 때 값이 없었으면(RA 등) 처음 잡힌 값을 목표로
      if (!Number.isFinite(v) || !Number.isFinite(a.tgt)) { a.none += dt; return; }
      const d = Math.abs(_evWrap(a.it.k, v - a.tgt));
      a.n += dt; if (d <= a.it.t1 + 1e-9) a.in1 += dt; if (d <= a.it.t2 + 1e-9) a.in2 += dt;
      a.sq += d * d * dt; a.max = Math.max(a.max, d);
    });
  }
  const _evGR = ['S', 'A', 'B', 'Re-check'];
  function _evResult(E, src) {
    const G = kuhEval.cfg.grade;
    const items = Object.values(E.acc).map(a => {
      if (!(a.n > 0)) return { k: a.it.k, name: a.it.name, unit: a.it.unit, tgt: a.tgt, t1: a.it.t1, t2: a.it.t2, none: true, grade: null };
      const in1 = 100 * a.in1 / a.n, in2 = 100 * a.in2 / a.n, rms = Math.sqrt(a.sq / a.n);
      const grade = in1 >= G.S1 && a.max <= a.it.t2 + 1e-9 ? 'S' : in1 >= G.A1 && in2 >= G.A2 ? 'A' : in2 >= G.B2 ? 'B' : 'Re-check';
      return { k: a.it.k, name: a.it.name, unit: a.it.unit, tgt: a.tgt, t1: a.it.t1, t2: a.it.t2, in1: Math.round(in1), in2: Math.round(in2), rms: Math.round(rms * 100) / 100, max: Math.round(a.max * 100) / 100, grade };
    });
    const g = items.filter(x => x.grade);
    const grade = g.length ? _evGR[Math.max(...g.map(x => _evGR.indexOf(x.grade)))] : '—';
    const score = g.length ? Math.round(g.reduce((s, x) => s + x.in1, 0) / g.length) : null;
    return { pid: E.pid, name: E.name, at: E.at, dur: Math.round(E.t), src, items, grade, score };
  }
  // 실시간 — 시작 · 끝
  function kuhEvalStart(pid) {
    const st = { lat: S.lat, lon: S.lon };
    const E = _evNew(pid, k => _evLive(k, st)); if (!E) return null;
    E.st = st; kuhEval.cur = E;
    try { fdrNote(`표준화 평가 시작 — ${E.name}`, ''); } catch (e) { _swallow(e); }
    _evRender(true);
    return E;
  }
  function kuhEvalStep(dt) { const E = kuhEval.cur; if (!E || !(dt > 0)) return; _evAdd(E, k => _evLive(k, E.st), dt); }
  function _evKeep(R) {
    kuhEval.last = R; kuhEval.hist.unshift(R); kuhEval.hist.length = Math.min(kuhEval.hist.length, 30);
    lsSetJson('kuhEvalHist', kuhEval.hist);
    try { fdrNote(`표준화 평가 — ${R.name}: ${R.grade}${R.score == null ? '' : ' · 표준 안 ' + R.score + '%'}`, R.grade === 'Re-check' ? 'warn' : ''); } catch (e) { _swallow(e); }
    _evRender(true);
    return R;
  }
  function kuhEvalStop() {
    const E = kuhEval.cur; if (!E) return null;
    kuhEval.cur = null;
    return _evKeep(_evResult(E, '실시간'));
  }
  // 📋 강평 기록 구간(a ~ b 줄)
  function kuhEvalFdr(pid, a, b) {
    const rows = fdr.rows;
    if (a == null || b == null) { try { a = _grade.a; b = _grade.b; } catch (e) { _swallow(e); } }
    if (!(a >= 0 && b > a && b < rows.length)) { uiToast('📋 강평에서 시간 막대를 옮겨 A · B 구간을 먼저 고르십시오', 'warn', 3000); return null; }
    const seg = rows.slice(a, b + 1), r0 = seg[0];
    const E = _evNew(pid, k => _evRow(k, r0, r0)); if (!E) return null;
    for (let i = 1; i < seg.length; i++) { const dt = Math.max(0, (seg[i].t - seg[i - 1].t) || 0); if (dt > 0) _evAdd(E, k => _evRow(k, seg[i], r0), dt); }
    return _evKeep(_evResult(E, `강평 ${a}~${b}`));
  }
  let _k5T = 0;
  frameOn('kuhEval', now => {
    const dt = _k5T ? Math.min(1, (now - _k5T) / 1000) : 0; _k5T = now;
    if (dt > 0 && kuhEval.cur) { try { kuhEvalStep(dt); } catch (e) { _swallow(e); } }
  }, 5);

  // ── ⑲ 비행 전 브리핑 ──
  function kuhBriefData() {
    const D = { at: new Date(), ac: 'KUH-1CG' };
    let P = null; try { P = perfExt(); } catch (e) { _swallow(e); }
    let pa = null; try { pa = Math.round(kuhPressAltFt()); } catch (e) { pa = Math.round(S.alt || 0); }
    let oat = null; try { oat = Math.round(oatNowC() * 10) / 10; } catch (e) { _swallow(e); }
    const wd = +windDir || 0, ws = +windSpd || 0, a = (wd - (S.hdg || 0)) * D2R;
    const head = ws * Math.cos(a), cross = ws * Math.sin(a);
    let home = null; try { const H = bingoHome(); home = H ? H.name : null; } catch (e) { _swallow(e); }
    D.wx = { home, pa, oat, da: P ? Math.round(P.da) : null, wd: Math.round(wd), ws: Math.round(ws), hdg: Math.round(S.hdg || 0),
      head: Math.round(head * 10) / 10, cross: Math.round(cross * 10) / 10 };
    let W = null; try { W = kuhWbCalc(); } catch (e) { _swallow(e); }
    if (W) {
      const o = kuhWb, sum = ks => ks.reduce((s, k) => s + (+o[k] || 0), 0);
      const zl = kuhCgLim(W.zfw), zOk = W.zfwLong >= zl.fwd - 1e-6 && W.zfwLong <= zl.aft + 1e-6;
      D.wb = { basic: Math.round(+o.basic || 0), crew: sum(['pilot', 'copilot', 'crewHoist']), pax: sum(['r2', 'r3', 'r4', 'r5']), cargo: sum(['cD', 'cE', 'cF', 'hoist']), eaft: W.eaft ? Math.round(TUNE.kuhFlm.eaft.hw) : 0,   // EAFT 탱크 자체 무게(달았을 때 총중량에 든다)
        fuel: Math.round(W.fuel), tow: Math.round(W.gw), maxGw: W.maxGw, long: Math.round(W.long * 10) / 10, fwd: Math.round(W.fwd * 10) / 10, aft: Math.round(W.aft * 10) / 10,
        lat: Math.round(W.lat * 100) / 100, latSt: W.latSt, zfw: Math.round(W.zfw), zfwLong: Math.round(W.zfwLong * 10) / 10, zfwOk: zOk,
        st: W.ok && zOk && W.latSt === 'SAFE' ? 'SAFE' : W.ok && zOk ? 'CAUTION' : 'EXCEED' };
    }
    if (P) {
      D.perf = { tql: perfCfg.tql, mta: Math.round(P.mta * 10) / 10, ige: Math.round(P.ige * 10) / 10, oge: Math.round(P.oge * 10) / 10,
        igeM: Math.round((P.mta - P.ige) * 10) / 10, ogeM: Math.round((P.mta - P.oge) * 10) / 10, gwCap: Math.round(P.gwCap), wt: Math.round(P.wt),
        vne: P.vne, vneOff: P.vneOff, vy: P.vy, roc: P.roc, rocOei: P.rocOei };
    }
    let fuelLb = null; try { fuelLb = Math.round(fuelTotal()); } catch (e) { _swallow(e); }
    let B = null; try { B = bingoCalc(); } catch (e) { _swallow(e); }
    D.fuel = { total: fuelLb, ff: P ? Math.round(P.ffRng || 0) : null, res: kuhLimV('fuelRes'), bingo: B ? Math.round(B.bingo) : null, bHome: B ? B.home.name : null,
      bDist: B ? Math.round(B.dist * 10) / 10 : null, margin: B ? Math.round(B.margin) : null,
      endHr: P ? Math.round((P.endHr || 0) * 10) / 10 : null, endSpd: P ? P.endSpd : null, rngNm: P ? Math.round(P.rngNm || 0) : null, rngSpd: P ? P.rngSpd : null };
    return D;
  }
  function kuhBriefHtml(D) {
    D = D || kuhBriefData();
    const e = escHtml, n = (v, u) => (v == null || !Number.isFinite(+v) ? '—' : (+v).toLocaleString() + (u || '')), W = D.wb, P = D.perf, F = D.fuel, X = D.wx;
    const row = (k, v) => `<tr><th>${e(k)}</th><td>${v}</td></tr>`;
    const st = s => `<b class="${s === 'SAFE' ? 'ok' : s === 'CAUTION' ? 'cau' : 'bad'}">${e(s)}</b>`;
    const blk = (t, rows) => `<section><h2>${e(t)}</h2><table>${rows.join('')}</table></section>`;
    const wind = X.ws ? `${n(X.wd, '°')} / ${n(X.ws, ' kt')} — 기수 ${n(X.hdg, '°')} 기준 ${X.head >= 0 ? '정풍' : '배풍'} ${n(Math.abs(X.head), ' kt')} · 측풍 ${n(Math.abs(X.cross), ' kt')}(${X.cross >= 0 ? '오른쪽' : '왼쪽'}에서)` : '무풍';
    const body = [
      blk('① 기상 · 환경', [row('기지 · 지역', e(X.home || '—')), row('기압고도(PA)', n(X.pa, ' ft')), row('외기(OAT)', n(X.oat, ' °C')), row('밀도고도(DA)', n(X.da, ' ft')), row('바람', wind)]),
      blk('② 무게 · 균형(W/B)', W ? [row('기본 자기 무게', n(W.basic, ' lb')), row('승무원 · 탑승자 · 화물', `${n(W.crew)} · ${n(W.pax)} · ${n(W.cargo)} lb`), ...(W.eaft ? [row('EAFT 외부 보조연료탱크(빈 탱크)', n(W.eaft, ' lb'))] : []), row('연료', n(W.fuel, ' lb')),
        row('이륙 총중량(TOW)', `${n(W.tow, ' lb')} / 최대 ${n(W.maxGw, ' lb')}`), row('종 CG', `${n(W.long)} in(한계 ${n(W.fwd)} ~ ${n(W.aft)})`), row('횡 CG', `${n(W.lat)} in · ${st(W.latSt)}`),
        row('무연료(ZFW)', `${n(W.zfw, ' lb')} · 종 CG ${n(W.zfwLong)} in ${W.zfwOk ? st('SAFE') : st('CAUTION')}`), row('판정', st(W.st))] : [row('W/B', '흰수리에서 계산')]),
      blk('③ 성능 · 한계(PERF)', P ? [row(`MTA(${P.tql})`, n(P.mta, ' %')), row('IGE 요구 · 여유', `${n(P.ige, ' %')} · <b class="${P.igeM >= 0 ? 'ok' : 'bad'}">${n(P.igeM, ' %')}</b>`),
        row('OGE 요구 · 여유', `${n(P.oge, ' %')} · <b class="${P.ogeM >= 0 ? 'ok' : 'bad'}">${n(P.ogeM, ' %')}</b>`), row('MAX GW(제자리)', `${n(P.gwCap, ' lb')}(지금 ${n(P.wt, ' lb')})`),
        row('VNE 동력 · 무동력', `${n(P.vne, ' KIAS')} · ${n(P.vneOff, ' KIAS')}`), row('Vy · 상승률', `${n(P.vy, ' KIAS')} · ${n(P.roc, ' fpm')}`), row('OEI 상승률', n(P.rocOei, ' fpm'))] : [row('PERF', '—')]),
      blk('④ 연료 계획 · BINGO', [row('총 탑재 연료', n(F.total, ' lb')), row('순항 연료 흐름', n(F.ff, ' lb/hr')), row('예비 연료', n(F.res, ' lb')),
        row('BINGO(귀환)', F.bingo == null ? '—' : `${n(F.bingo, ' lb')} — ${e(F.bHome || '')} ${n(F.bDist, ' NM')} · 여유 <b class="${F.margin >= 0 ? 'ok' : 'bad'}">${n(F.margin, ' lb')}</b>`),
        row('최대 체공', `${n(F.endHr, ' 시간')} @ ${n(F.endSpd, ' KIAS')}`), row('최대 항속', `${n(F.rngNm, ' NM')} @ ${n(F.rngSpd, ' KIAS')}`)]),
    ].join('');
    const ts = D.at.toLocaleString();
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>비행 전 브리핑 — ${e(D.ac)}</title>` +
      `<style>body{font:13px/1.45 system-ui,sans-serif;margin:16px;color:#111;background:#fff}h1{font-size:18px;margin:0 0 2px}small{color:#555}` +
      `main{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}section{border:1px solid #999;border-radius:6px;padding:6px 8px}h2{font-size:14px;margin:0 0 4px}` +
      `table{border-collapse:collapse;width:100%}th{text-align:left;font-weight:500;color:#333;width:42%;padding:2px 4px;vertical-align:top}td{padding:2px 4px}` +
      `.ok{color:#137a13}.cau{color:#a66b00}.bad{color:#c01818}@media (max-width:640px){main{grid-template-columns:1fr}}@media print{body{margin:8mm}}</style></head>` +
      `<body><h1>비행 전 브리핑 — ${e(D.ac)}</h1><small>${e(ts)} · 시뮬레이터 계산값(교범 도표 · 지금 설정) — 실제 비행 계획에는 교범과 승인된 자료를 쓴다</small><main>${body}</main></body></html>`;
  }
  function kuhBriefPrint() {
    const url = URL.createObjectURL(new Blob([kuhBriefHtml()], { type: 'text/html' }));
    uiOpenExternal(url); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function kuhBriefSave() { const d = new Date(), p = v => String(v).padStart(2, '0'); appDownload(`briefing-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.html`, kuhBriefHtml(), 'text/html'); }

  // ── 창 ──
  let _k5Tab = 'eval';
  const _evWin = appModal('kuheval-wrap', {
    cls: 'diag-like', attr: 'k5',
    onClick(v, b, e, w) {
      const [k, a] = v.split(':');
      if (k === 'x') _evWin.close();
      else if (k === 'tab') _k5Tab = a;
      else if (k === 'go') kuhEvalStart(a);
      else if (k === 'stop') kuhEvalStop();
      else if (k === 'fdr') kuhEvalFdr(a);
      else if (k === 'cfg') { const t = w.querySelector('[data-k5v="cfg"]'); const why = kuhEvalCfgSet(t ? t.value : ''); uiToast(why || '평가 기준을 바꿨습니다', why ? 'err' : '', 2500); }
      else if (k === 'cfg0') kuhEvalCfgSet(null);
      else if (k === 'hclr') { kuhEval.hist = []; lsSetJson('kuhEvalHist', []); }
      else if (k === 'print') kuhBriefPrint();
      else if (k === 'save') kuhBriefSave();
      _evRender(true);
    },
    onOpen: () => { _evRender(true); frameOn('kuhEvalWin', () => _evRender(), 2); },
    onClose: () => frameOff('kuhEvalWin'),
  });
  function kuhEvalOpen(tab) { if (tab) _k5Tab = tab; _evWin.open(); }
  function kuhBriefOpen() { kuhEvalOpen('brief'); }
  const _evB = (act, txt, on, tip) => `<button class="sim-btn${on ? ' on' : ''}" data-k5="${escHtml(act)}"${tip ? ` title="${escHtml(tip)}"` : ''} style="font-size:11px;padding:4px 6px">${escHtml(txt)}</button>`;
  const _evGc = g => ({ S: '#3ad13a', A: '#9be39b', B: '#ffb000', 'Re-check': '#ff5555' })[g] || 'inherit';
  const _evF = v => (v == null || !Number.isFinite(+v) ? '—' : Math.round(v * 100) / 100);
  function _evResHtml(R) {
    if (!R) return '';
    return `<div class="set-note"><b>${escHtml(R.name)}</b> — ${escHtml(R.src)} · ${R.dur}초 · <b style="color:${_evGc(R.grade)}">${escHtml(R.grade)}</b>${R.score == null ? '' : ` · 표준 안 평균 ${R.score}%`}</div>` +
      `<table class="kl-tbl"><tr><td>항목(목표 · ±표준/최대)</td><td>표준 안 · 최대 안 · RMSE · 최대 이탈 · 등급</td></tr>${R.items.map(x => `<tr><td>${escHtml(x.name)}(${_evF(x.tgt)} ${escHtml(x.unit)} · ±${x.t1}/${x.t2})</td>` +
      `<td>${x.none ? '기록 없음' : `${x.in1}% · ${x.in2}% · ${x.rms} · ${x.max} · <b style="color:${_evGc(x.grade)}">${x.grade}</b>`}</td></tr>`).join('')}</table>`;
  }
  function _evRender(force) {
    const w = document.getElementById('kuheval-wrap'); if (!w || w.style.display !== 'flex') return;
    const tabs = [['eval', '📏 표준화 평가'], ['cfg', '⚙ 평가 기준(JSON)'], ['brief', '🗒 비행 전 브리핑']].map(([k, t]) => _evB('tab:' + k, t, _k5Tab === k)).join(' ');
    let body = '';
    const C = kuhEval.cfg;
    if (_k5Tab === 'eval') {
      const E = kuhEval.cur;
      body = `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${Object.entries(C.prof).map(([id, p]) => _evB('go:' + id, '▶ ' + p.name, E && E.pid === id, '지금부터 실시간으로 잰다')).join('')}</div>`;
      if (E) {
        body += `<div class="set-note"><b>${escHtml(E.name)}</b> 재는 중 — ${E.t.toFixed(0)}초</div><table class="kl-tbl">${Object.values(E.acc).map(a => {
          const v = _evLive(a.it.k, E.st), d = Number.isFinite(v) && Number.isFinite(a.tgt) ? _evWrap(a.it.k, v - a.tgt) : null;
          return `<tr><td>${escHtml(a.it.name)}(목표 ${_evF(a.tgt)} ${escHtml(a.it.unit)})</td><td style="color:${d == null ? 'inherit' : Math.abs(d) <= a.it.t1 ? '#3ad13a' : Math.abs(d) <= a.it.t2 ? '#ffb000' : '#ff5555'}">${d == null ? '—' : (d >= 0 ? '+' : '') + _evF(d)}${a.n > 0 ? ` · 표준 안 ${Math.round(100 * a.in1 / a.n)}%` : ''}</td></tr>`;
        }).join('')}</table><div style="margin-top:4px">${_evB('stop', '■ 끝내고 채점')}</div>`;
      }
      body += `<div class="set-note" style="margin-top:6px"><b>📋 강평 구간(A~B)</b>으로 채점 — ${Object.entries(C.prof).map(([id, p]) => _evB('fdr:' + id, p.name)).join(' ')} <small>(기록에는 RA · LOC · GS 가 없다)</small></div>` +
        (kuhEval.last ? `<div style="margin-top:6px">${_evResHtml(kuhEval.last)}</div>` : '') +
        (kuhEval.hist.length > 1 ? `<div class="set-note">지난 평가: ${kuhEval.hist.slice(1, 8).map(R => `${new Date(R.at).toLocaleDateString()} ${escHtml(R.name)} <b style="color:${_evGc(R.grade)}">${escHtml(R.grade)}</b>`).join(' · ')} ${_evB('hclr', '기록 지우기')}</div>` : '') +
        `<div class="set-note">등급 — S: 표준 ± 안 ${C.grade.S1}% 이상 · 최대 이탈이 최대 ± 안 / A: 표준 안 ${C.grade.A1}% · 최대 안 ${C.grade.A2}% / B: 최대 안 ${C.grade.B2}% / 그 밖 Re-check — 전체는 가장 낮은 항목.
      'start' 목표는 시작할 때 값. 기관 표준화 평가 기준표가 있으면 ⚙ 평가 기준에서 JSON 을 바꾼다.</div>`;
    } else if (_k5Tab === 'cfg') {
      body = `<textarea data-k5v="cfg" rows="14" style="width:100%;font:11px/1.35 monospace">${escHtml(JSON.stringify(C, null, 1))}</textarea>` +
        `<div style="margin-top:4px">${_evB('cfg', '이 기준으로 바꾸기')}${_evB('cfg0', '기본값으로')}</div>` +
        `<div class="set-note">값(k): ${Object.entries(_EV_KEYS).map(([k, n]) => `${k}(${n})`).join(' · ')} · tgt 숫자 또는 "start" · t1 표준 ± · t2 최대 ± · grade { S1 · A1 · A2 · B2 }(%).</div>`;
    } else {
      body = `<div style="display:flex;gap:4px;margin:4px 0">${_evB('print', '🖨 인쇄(새 창)')}${_evB('save', '⬇ HTML 저장')}</div>` +
        `<iframe data-k5v="brief" title="비행 전 브리핑" style="width:100%;height:58vh;border:1px solid #555;background:#fff"></iframe>`;
    }
    const html = `<div class="set-box diag-box"><div class="set-bar"><b>📏 흰수리 표준화 평가 · 🗒 비행 전 브리핑</b><button class="sim-btn" data-k5="x">✕</button></div>` +
      (KUH_HUMS ? '' : '<div class="set-note">흰수리(KUH-1CG) 값으로 계산합니다.</div>') + `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:4px">${tabs}</div><div data-k5v="body"></div></div>`;
    if (force || !w.querySelector('[data-k5v="body"]') || w._k5tab !== _k5Tab) { w.innerHTML = html; w._k5tab = _k5Tab; w._b = ''; }
    const bd = w.querySelector('[data-k5v="body"]');
    if (_k5Tab === 'cfg' && !force && w._b) return;                // 고치는 동안 다시 쓰지 않는다
    if (_k5Tab === 'brief') {
      if (force || !w._b) { w._b = 'brief'; bd.innerHTML = body; const f = bd.querySelector('iframe'); if (f) f.srcdoc = kuhBriefHtml(); }
      return;
    }
    if (w._b !== body) { w._b = body; bd.innerHTML = body; }
  }
  appRegister({ kuhEvalOpen, kuhBriefOpen });
  SCN_EMG.push(['📏 표준화 평가 · 🗒 비행 전 브리핑', 'kuhEvalOpen', () => (kuhEval.cur ? `${kuhEval.cur.name} 재는 중` : '')]);
  Object.assign(self, { kuhEval, kuhEvalCfgSet, kuhCdiDots, kuhEvalStart, kuhEvalStep, kuhEvalStop, kuhEvalFdr, kuhBriefData, kuhBriefHtml, kuhBriefPrint, kuhBriefSave, kuhEvalOpen, kuhBriefOpen });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
