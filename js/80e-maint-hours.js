// 🔧 HUMS 분석 — ⏱ 비행시간 관리: 이번 비행의 OH(가동 — 첫 시동 ~ 마지막 정지) · FH(비행 — 이륙 ~ 착륙) · Landing · 엔진마다 시동 · 사이클 · 가동 ·
//   점검(여럿 — 시간 · 횟수 · 사이클 · 날짜 기준)까지 잔여.
//   이전 누계와 점검 시기를 적으면 누계 · 잔여를 저절로 셈한다 — 기체마다 이 기기에 기억(localStorage mtHours).
//   '이 비행 반영'은 누계를 다음 비행의 이전 값으로 옮긴다(같은 비행을 두 번 더하지 않게 비행 id 를 적어 둔다 · 되돌리기 있음).
//   시간은 시+분(h+mm) · 분은 반올림. 적는 칸은 1234+05 · 1234:05 · 1234.5(시간 — 1234+30) 모두 받는다.
//   80b-maint-ui.js 의 탭(MT_TABS 'hr')이 부른다 — 이 파일은 정비 파일과 함께 처음 열 때 읽힌다(data-lazy="maint").

(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-hr', String.raw`
#mt-wrap .mh-big { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
#mt-wrap .mh-t { background: #0a1219; border: 1px solid #22313f; border-radius: 8px; padding: 10px 12px; text-align: center; min-width: 0; }
#mt-wrap .mh-t span { display: block; color: #8fa6b6; font-size: 12px; }
#mt-wrap .mh-t b { display: block; font-size: 30px; line-height: 1.2; font-variant-numeric: tabular-nums; color: #ffd9a8; }
#mt-wrap .mh-t small { display: block; color: #8fa6b6; font-size: 11px; }
#mt-wrap .mh-t.exc { border-color: #ff3a2a; } #mt-wrap .mh-t.exc b { color: #ff6b5f; }
#mt-wrap .mh-t.cau { border-color: #8a7a2a; } #mt-wrap .mh-t.cau b { color: #ffd23a; }
#mt-wrap .mh-in td { vertical-align: middle; }
#mt-wrap .mh-in input, #mt-wrap .mh-in select { width: 9.5em; padding: 5px 7px; border-radius: 6px; border: 1px solid #34495c; background: #0b131b; font-variant-numeric: tabular-nums; }
#mt-wrap .mh-in input.n { text-align: right; }
#mt-wrap .mh-acts { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 8px; }
#mt-wrap .mh-ins input, #mt-wrap .mh-ins select { width: 100%; min-width: 7em; }
#mt-wrap .mh-ins td.w { min-width: 11em; } #mt-wrap .mh-eng input { width: 6.5em; }
#mt-wrap .mh-ins tr.exc td.n b { color: #ff6b5f; } #mt-wrap .mh-ins tr.cau td.n b { color: #ffd23a; }
`);

  const MT_HR_KEY = 'mtHours', MT_INS_MAX = 12;
  // 점검 기준 — [이름, 단위(h 시간 · n 횟수 · d 날짜), 주의 문턱(잔여가 이것보다 적으면)]
  const MT_INS_B = { fh: ['FH(비행)', 'h', 600], oh: ['OH(가동)', 'h', 600], ldg: ['Landing', 'n', 10], c1: ['1번 엔진 사이클', 'n', 10], c2: ['2번 엔진 사이클', 'n', 10], date: ['날짜', 'd', 14] };
  const MT_ENG_K = [['st', '시동', '회'], ['fc', '완전 사이클', '회'], ['pc', '부분 사이클', '회'], ['run', '가동 시간', '시+분']];
  // 분 → '01+35' · 음수는 '−01+35' · 없으면 '—'
  function mtHm(min) {
    if (min == null || !Number.isFinite(min)) return '—';
    const s = min < 0 ? '−' : '', m = Math.abs(Math.round(min));
    return `${s}${String(Math.floor(m / 60)).padStart(2, '0')}+${String(m % 60).padStart(2, '0')}`;
  }
  // '1234+05' · '1234:05' · '1234 05' → 분 · '1234.5'(시간) → 분 · 빈칸 → null · 못 읽으면 NaN
  function mtHmParse(v) {
    v = String(v == null ? '' : v).trim().replace(/,/g, ''); if (!v) return null;
    let m = v.match(/^(\d+)\s*[+: ]\s*(\d{1,2})$/); if (m) return +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN;
    m = v.match(/^\d+(\.\d+)?$/); return m ? Math.round(parseFloat(v) * 60) : NaN;
  }

  // ── 이번 비행의 시간 — HUMS 기록(H.pts · H.air · H.legs)과 분석(A.starts · A.shuts)에서 ──
  //   OH: 첫 시동(NG 15% 넘어 오름) ~ 마지막 정지(NG 40% 아래로) · 못 찾으면 엔진이 돈(NG 60%↑) 처음 · 끝 점
  //   FH: 공중 구간(이륙 ~ 착륙)의 합 · Landing: 기록이 끝나기 전에 내려앉은 공중 구간 수
  //   엔진마다(cyc): 시동 = 시동 시도(NG 15% 넘어 오름 — 걸린 시동 포함) · 완전 사이클 = NG 60% 에 이른 시동 ·
  //   부분 사이클 = 돌다가 NG 가 ⚙ cycHi 넘은 뒤 cycLo 아래로 내려갔다가 다시 cycHi 를 넘은 번 수(교범 값이 아닌 기본값 — ⚙ 기준) · 가동 = 시동 ~ 정지
  function mtHrOf(F) {
    const H = F.H, P = H.pts, N = P.length, A = F.A, ms = i => P[i].t;
    const span = ns => {
      const st = A.starts.filter(s => ns.includes(s.n)).map(s => s.a), sh = A.shuts.filter(s => ns.includes(s.n)).map(s => s.i);
      let i1 = -1, i2 = -1; for (let i = 0; i < N; i++) if (ns.some(n => _mtOn(P[i], n))) { if (i1 < 0) i1 = i; i2 = i; }
      const a = Math.min(...[...st, i1].filter(i => i >= 0)), b = Math.max(...[...sh, i2].filter(i => i >= 0));
      return Number.isFinite(a) && Number.isFinite(b) && b > a ? { a, b, s: (ms(b) - ms(a)) / 1000, cut0: i1 === 0 && !st.length, cut1: i2 === N - 1 } : null;
    };
    const all = span([1, 2]), eng = [span([1]), span([2])];
    const legs = H.legs.map(([a, b]) => ({ a, b, s: (ms(b) - ms(a)) / 1000, land: b < N - 1, air0: a === 0 }));
    const fh = legs.reduce((s, l) => s + l.s, 0), L = A.L;
    const cyc = [1, 2].map((n, k) => {
      let pc = 0, hi = false, lo = false;
      for (let i = 0; i < N; i++) {
        const g = P[i].x['ng' + n] || 0;
        if (g < 40) { hi = lo = false; continue; }
        if (g >= L.cycHi) { if (hi && lo) pc++; hi = true; lo = false; } else if (hi && g <= L.cycLo) lo = true;
      }
      const S = A.starts.filter(s => s.n === n);
      return { st: S.length, fc: S.filter(s => s.ok).length, pc, run: eng[k] ? Math.round(eng[k].s / 60) : 0 };
    });
    return { oh: all ? all.s : 0, fh, ldg: legs.filter(l => l.land).length, all, eng, legs, cyc,
      min: { oh: Math.round((all ? all.s : 0) / 60), fh: Math.round(fh / 60), ldg: legs.filter(l => l.land).length } };
  }

  // 기체마다 적어 둔 값 { oh, fh, ldg(이전 누계 · 분 · 회 · 비면 null) · eng[엔진]{ st, fc, pc, run(이전 누계) } ·
  //   ins[점검]{ what(이름), basis(MT_INS_B 키), due(그 기준의 누계 — 분 · 회 · 날짜 'YYYY-MM-DD') } · done[비행 id] }
  //   예전(점검 하나 — due · what · basis)은 ins 첫 줄로 옮겨 읽는다
  function _mtHrE(tail, all) {
    const e = (all || lsJson(MT_HR_KEY, {}))[tail || '?'] || {}, num = v => v == null || v === '' || !Number.isFinite(+v) ? null : +v;
    const ins0 = Array.isArray(e.ins) ? e.ins : e.due != null || e.what ? [{ what: e.what, basis: e.basis, due: e.due }] : [];
    const ins = ins0.filter(x => x && typeof x === 'object').slice(0, MT_INS_MAX).map(x => {
      const basis = MT_INS_B[x.basis] ? x.basis : 'fh';
      return { what: typeof x.what === 'string' ? x.what : '', basis, due: basis === 'date' ? (/^\d{4}-\d\d-\d\d$/.test(x.due) ? x.due : null) : num(x.due) };
    });
    const eng = [0, 1].map(k => { const o = (Array.isArray(e.eng) && e.eng[k]) || {}; return { st: num(o.st), fc: num(o.fc), pc: num(o.pc), run: num(o.run) }; });
    return { oh: num(e.oh), fh: num(e.fh), ldg: num(e.ldg), ins, eng, done: Array.isArray(e.done) ? e.done.filter(x => typeof x === 'string') : [], u: num(e.u) || 0 };
  }
  // u: 고친 때 — 🌐 비행시간 웹 남기기(80k)가 기기끼리 더 새것을 고른다 · 고치면 올린다(걸이 mtHours)
  function _mtHrPut(tail, E, all) { all = all || lsJson(MT_HR_KEY, {}); all[tail || '?'] = { ...E, u: Date.now() }; lsSetJson(MT_HR_KEY, all); appHookRun('mtHours', tail); }
  // 오늘 0시(이 컴퓨터 시각) — 날짜 점검의 남은 날
  function _mtToday() { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; }
  // 점검 하나의 잔여 — { rem(분 · 회 · 날), u, lv('exc' 넘음 · 'cau' 문턱 아래), f(급한 정도 — 작을수록 급함) }
  function _mtInsRem(x, T) {
    const [, u, lim] = MT_INS_B[x.basis];
    let rem = null;
    if (x.due != null) rem = u === 'd' ? Math.round((Date.parse(x.due + 'T00:00:00') - _mtToday()) / 864e5) : T[x.basis] == null ? null : x.due - T[x.basis];
    return { ...x, u, rem, lv: rem == null ? '' : rem < 0 ? 'exc' : rem < lim ? 'cau' : '', f: rem == null ? Infinity : rem / lim };
  }
  // 누계(이번 비행 포함) — 이 비행을 이미 반영했으면 이전 값에 이미 들어 있다 · ins 마다 잔여 · top = 가장 급한 점검
  function _mtHrTot(E, r, on) {
    const add = (p, v) => p == null ? null : p + (on ? 0 : v);
    const T = { oh: add(E.oh, r.min.oh), fh: add(E.fh, r.min.fh), ldg: add(E.ldg, r.min.ldg),
      eng: [0, 1].map(k => Object.fromEntries(MT_ENG_K.map(([f]) => [f, add(E.eng[k][f], r.cyc[k][f])]))) };
    T.c1 = T.eng[0].fc; T.c2 = T.eng[1].fc;
    T.ins = E.ins.map(x => _mtInsRem(x, T));
    T.top = T.ins.filter(x => x.rem != null).sort((a, b) => a.f - b.f)[0] || null;
    return T;
  }
  // 잔여 · 시기 글 — 시간은 시+분 · 횟수는 회 · 날짜는 D-12(남음) · D+3(지남)
  function mtInsFmt(u, v) { return v == null ? '—' : u === 'h' ? mtHm(v) : u === 'd' ? (v >= 0 ? `D-${v}` : `D+${-v}`) : `${v}회`; }
  function _mtInsDue(x) { return x.due == null ? '' : x.basis === 'date' ? x.due : MT_INS_B[x.basis][1] === 'h' ? mtHm(x.due) : String(x.due); }

  function mtHrHtml(F) {
    const r = mtHrOf(F), E = _mtHrE(F.tail), on = E.done.includes(F.id), T = _mtHrTot(E, r, on), top = T.top;
    const hm = (F2, i) => _mtHms(F2, F2.H.pts[i].t).slice(0, 5);
    const tile = (lab, v, sub, cls = '') => `<div class="mh-t ${cls}"><span>${lab}</span><b>${v}</b><small>${sub}</small></div>`;
    const bn = x => MT_INS_B[x.basis][0];
    const remSub = !top ? '점검 시기를 적으면 셉니다' : `${escHtml(top.what || '다음 점검')} ${top.basis === 'date' ? top.due : `${_mtInsDue(top)}(${bn(top)} 누계)`}까지${top.rem < 0 ? ' — 넘었습니다' : ''}${T.ins.filter(x => x.rem != null).length > 1 ? ' · 가장 급한 점검' : ''}`;
    const inp = (k, lab, v, ph, hint) => `<tr><td>${lab}</td><td><input class="n" data-mthr="${k}" value="${v}" placeholder="${ph}" aria-label="${lab}" autocomplete="off"></td><td class="mt-dim">${hint}</td></tr>`;
    const cut = r.all && (r.all.cut0 || r.all.cut1), inc = on ? '(이 비행 포함)' : '';
    // 시각 — 시동 · 이륙 · 착륙 · 정지(이 기체의 현지 시각)
    const rows = [];
    [1, 2].forEach(n => { const s = F.A.starts.find(x => x.n === n); if (s) rows.push([`${n}번 시동`, hm(F, s.a), '']); });
    r.legs.forEach((l, i) => {
      const k = r.legs.length > 1 ? ` ${i + 1}` : '';
      rows.push([`이륙${k}`, l.air0 ? '—' : hm(F, l.a), l.air0 ? '기록이 공중에서 시작' : '']);
      rows.push([`착륙${k}`, l.land ? hm(F, l.b) : '—', `${l.land ? '' : '기록 끝까지 공중(착륙으로 세지 않음) · '}FH ${mtHm(Math.round(l.s / 60))}`]);
    });
    [1, 2].forEach(n => { const s = F.A.shuts.filter(x => x.n === n).pop(); if (s) rows.push([`${n}번 정지`, hm(F, s.i), '']); });
    const lg = mtLogLegs(F);   // HUMS 가 스스로 적은 이착륙(STATUS.HSD — 80h-maint-report.js)과 견줌
    const lgNote = !lg ? '' : `<div class="mt-note">HUMS 자체 기록(STATUS) — 이륙 ${lg.to} · 착륙 ${lg.ld}회 ${lg.ld === r.min.ldg ? '<span class="mt-ok">· 분석과 같음 ✓</span>' : `<span class="mt-cau">· 분석(착륙 ${r.min.ldg}회)과 다릅니다 — 기록부와 맞춰 보세요</span>`}</div>`;
    // 열어 둔 비행이 여럿이면 — 비행마다 · 합(반영 차례를 보기 쉽게)
    const same = _mt.F.filter(f => f.tail === F.tail);   // 같은 호기의 열어 둔 비행만
    const many = same.length > 1 ? (() => {
      const L = same.map(f => ({ f, r: mtHrOf(f), on: _mtHrE(f.tail).done.includes(f.id) })), sum = k => L.reduce((s, x) => s + x.r.min[k], 0);
      return `<div class="mt-card wide"><h3>열어 둔 비행 ${L.length}개</h3><div class="mt-scroll"><table class="mt-nw"><tr><th>비행</th><th class="n">OH</th><th class="n">FH</th><th class="n">Landing</th><th class="n">시동 1 · 2</th><th>누계</th></tr>
      ${L.map(x => `<tr><td>${x.f === F ? '▶ <b>' + escHtml(x.f.name) + '</b>' : escHtml(x.f.name)}</td><td class="n">${mtHm(x.r.min.oh)}</td><td class="n">${mtHm(x.r.min.fh)}</td><td class="n">${x.r.min.ldg}</td><td class="n">${x.r.cyc[0].st} · ${x.r.cyc[1].st}</td><td>${x.on ? '✓ 반영함' : '—'}</td></tr>`).join('')}
      <tr><th>합</th><th class="n">${mtHm(sum('oh'))}</th><th class="n">${mtHm(sum('fh'))}</th><th class="n">${sum('ldg')}</th><th class="n">${L.reduce((s, x) => s + x.r.cyc[0].st, 0)} · ${L.reduce((s, x) => s + x.r.cyc[1].st, 0)}</th><th></th></tr></table></div>
      <div class="mt-note">위에서 비행을 골라 차례대로(먼저 난 비행부터) 반영하세요.</div></div>`;
    })() : '';
    // 점검 표 — 비어 있으면 빈 줄 하나(적으면 생긴다)
    const insRows = (T.ins.length ? T.ins : [{ what: '', basis: 'fh', due: null, u: 'h', rem: null, lv: '' }]).map((x, i) => {
      const u = MT_INS_B[x.basis][1], due = u === 'd'
        ? `<input type="date" data-mthr="i${i}|due" value="${x.due || ''}" aria-label="점검 날짜">`
        : `<input class="n" data-mthr="i${i}|due" value="${_mtInsDue(x)}" placeholder="${u === 'h' ? '0000+00' : '0'}" aria-label="점검 시기(누계)" autocomplete="off">`;
      return `<tr class="${x.lv}"><td class="w"><input data-mthr="i${i}|what" value="${escHtml(x.what)}" placeholder="예: 100시간 점검" aria-label="점검 이름" autocomplete="off"></td>
      <td><select data-mthr="i${i}|basis" aria-label="점검 기준">${Object.entries(MT_INS_B).map(([k, [n]]) => `<option value="${k}" ${k === x.basis ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
      <td>${due}</td><td class="n"><b>${mtInsFmt(u, x.rem)}</b></td>
      <td>${T.ins.length ? `<button type="button" class="mt-btn" data-mt="hr:del|${i}" title="이 점검 지우기" style="padding:1px 6px">🗑</button>` : ''}</td></tr>`;
    }).join('');
    // 엔진 표 — 이번 · 이전(적는 칸) · 누계
    const engRows = MT_ENG_K.map(([f, n, u]) => {
      const fm = v => v == null ? '—' : f === 'run' ? mtHm(v) : v;
      return `<tr><td>${n}</td>${[0, 1].map(k => `<td class="n">${fm(r.cyc[k][f])}</td>`).join('')}
      ${[0, 1].map(k => `<td><input class="n" data-mthr="e${k + 1}|${f}" value="${E.eng[k][f] == null ? '' : f === 'run' ? mtHm(E.eng[k][f]) : E.eng[k][f]}" placeholder="${f === 'run' ? '0000+00' : '0'}" aria-label="${k + 1}번 엔진 이전 ${n}" autocomplete="off"></td>`).join('')}
      ${[0, 1].map(k => `<td class="n"><b>${fm(T.eng[k][f])}</b></td>`).join('')}<td class="mt-dim">${u}</td></tr>`;
    }).join('');
    return `<div class="mt-grid">
    <div class="mt-card wide"><h3>⏱ 이번 비행 — ${escHtml(F.name)}</h3><div class="mh-big">
      ${tile('OH · 가동', mtHm(r.min.oh), '첫 시동 ~ 마지막 정지')}
      ${tile('FH · 비행', mtHm(r.min.fh), '이륙 ~ 착륙' + (r.legs.length > 1 ? ` · ${r.legs.length}구간` : ''))}
      ${tile('Landing', `${r.min.ldg}<small style="display:inline">회</small>`, '내려앉은 횟수')}
      ${tile(top ? `잔여 — ${escHtml(top.what || bn(top))}` : '잔여시간', top ? mtInsFmt(top.u, top.rem) : '—', remSub, top ? top.lv : '')}</div>
      <div class="mt-note">HUMS 기록으로 셉니다(분은 반올림).${cut ? ' <span class="mt-cau">기록이 엔진이 도는 중에 시작 · 끝나 OH 가 실제보다 짧을 수 있습니다 — 기록부와 맞춰 보세요.</span>' : ''}</div></div>
    <div class="mt-card"><h3>이전 누계 — 기체 ${escHtml(F.tail || '?')}${on ? ' <span class="mt-ok" style="font-weight:400">(이 비행 반영함)</span>' : ''}</h3>
      <table class="mh-in">
        ${inp('oh', `이전 OH${inc}`, E.oh == null ? '' : mtHm(E.oh), '0000+00', '시+분')}
        ${inp('fh', `이전 FH${inc}`, E.fh == null ? '' : mtHm(E.fh), '0000+00', '시+분')}
        ${inp('ldg', `이전 Landing${inc}`, E.ldg == null ? '' : E.ldg, '0', '회')}
      </table>
      <div class="mt-note">1234+05 · 1234:05 · 1234.5(시간) 모두 됩니다. 칸을 벗어나거나 Enter 를 누르면 셈합니다 · 기체마다 이 컴퓨터에 기억합니다.</div></div>
    <div class="mt-card"><h3>누계 — 이번 비행 포함</h3><div class="mt-kv">
      <span>총 OH</span><div class="mt-big">${mtHm(T.oh)}</div>
      <span>총 FH</span><div class="mt-big">${mtHm(T.fh)}</div>
      <span>총 Landing</span><div class="mt-big">${T.ldg == null ? '—' : T.ldg + '회'}</div>
      <span>잔여${top ? `(${escHtml(top.what || bn(top))})` : ''}</span><div class="mt-big ${top && top.lv ? 'mt-' + top.lv : ''}">${top ? mtInsFmt(top.u, top.rem) : '—'}</div></div>
      <div class="mh-acts">${on
          ? '<button type="button" class="mt-btn" data-mt="hr:undo" title="이 비행을 누계에서 뺍니다">↩ 반영 취소</button><span class="mt-dim">다음 비행을 열면 지금 누계가 그 비행의 이전 값입니다.</span>'
          : '<button type="button" class="mt-btn mt-hot" data-mt="hr:apply" title="누계를 다음 비행의 이전 값으로 옮깁니다(이 비행을 한 번만 더함 — 엔진 사이클 · 시동도 함께)">✓ 이 비행 반영</button><span class="mt-dim">누르면 위 누계(엔진 사이클 · 시동 포함)가 다음 비행의 이전 값이 됩니다.</span>'}</div></div>
    <div class="mt-card wide"><h3>점검 · 잔여 — 기체 ${escHtml(F.tail || '?')}</h3><div class="mt-scroll"><table class="mh-in mh-ins">
      <tr><th>점검</th><th>기준</th><th>시기(누계 · 날짜)</th><th class="n">잔여</th><th></th></tr>${insRows}</table></div>
      <div class="mh-acts"><button type="button" class="mt-btn" data-mt="hr:add" ${T.ins.length >= MT_INS_MAX ? 'disabled' : ''}>+ 점검 추가</button>
      <span class="mt-dim">시간(FH · OH) · Landing · 엔진 사이클 · 날짜 가운데 고릅니다. 잔여가 시간 10시간 · 횟수 10회 · 날짜 14일 아래면 노랑, 넘으면 빨강 — 가장 급한 점검이 위 잔여 칸에 뜹니다.</span></div></div>
    <div class="mt-card wide"><h3>엔진 시동 · 사이클 · 가동 — 기체 ${escHtml(F.tail || '?')}</h3><div class="mt-scroll"><table class="mh-in mh-eng">
      <tr><th></th><th class="n">이번 1번</th><th class="n">이번 2번</th><th>이전 1번${inc}</th><th>이전 2번${inc}</th><th class="n">누계 1번</th><th class="n">누계 2번</th><th></th></tr>${engRows}</table></div>
      <div class="mt-note">시동 = NG 가 15% 를 넘어 오른 번 수(걸린 시동 포함) · 완전 사이클 = NG 60% 에 이른 시동 ·
        부분 사이클 = 돌다가 NG ${F.A.L.cycHi}% 를 넘은 뒤 ${F.A.L.cycLo}% 아래로 내려갔다가 다시 ${F.A.L.cycHi}% 를 넘은 번 수(교범 값이 아닌 기본값 — ⚙ 기준에서 바꿈 · 기록부의 셈법과 견주세요).</div></div>
    <div class="mt-card"><h3>시각 · 엔진별 가동</h3><div class="mt-scroll"><table class="mt-nw">
      ${rows.map(([a, b, c]) => `<tr><td>${a}</td><td class="n">${b}</td><td class="mt-dim">${c}</td></tr>`).join('')}
      ${[0, 1].map(k => `<tr><td>${k + 1}번 엔진 가동</td><td class="n">${r.eng[k] ? mtHm(Math.round(r.eng[k].s / 60)) : '—'}</td><td class="mt-dim">시동 ~ 정지</td></tr>`).join('')}</table></div>${lgNote}</div>
    ${many}
  </div>`;
  }

  // 칸을 바꾸면(change) — 이 비행의 기체 값에 적고 다시 셈 · k: 'oh' 'fh' 'ldg' · 'e1|st'(엔진 · 항목) · 'i0|what'(점검 줄 · 항목)
  function mtHrSet(k, v) {
    const F = _mtF(); if (!F) return;
    const all = lsJson(MT_HR_KEY, {}), E = _mtHrE(F.tail, all), s = String(v).trim();
    const bad = m => { _mtSay(m, true); _mtBody(); };
    const cnt = () => s === '' ? null : Number.isInteger(+s) && +s >= 0 ? +s : NaN, hm = () => mtHmParse(s);
    const HM = '시간은 1234+05 처럼 시+분으로 적습니다(1234:05 · 1234.5 시간도 됩니다).';
    let m;
    if (k === 'ldg') { const n = cnt(); if (Number.isNaN(n)) return bad('Landing 은 0 이상의 정수로 적습니다.'); E.ldg = n; }
    else if (k === 'oh' || k === 'fh') { const n = hm(); if (Number.isNaN(n)) return bad(HM); E[k] = n; }
    else if ((m = k.match(/^e([12])\|(st|fc|pc|run)$/))) {
      const n = m[2] === 'run' ? hm() : cnt(); if (Number.isNaN(n)) return bad(m[2] === 'run' ? HM : '시동 · 사이클은 0 이상의 정수로 적습니다.');
      E.eng[+m[1] - 1][m[2]] = n;
    } else if ((m = k.match(/^i(\d+)\|(what|basis|due)$/))) {
      const i = +m[1]; if (i > E.ins.length || i >= MT_INS_MAX) return;
      const x = E.ins[i] || (E.ins[i] = { what: '', basis: 'fh', due: null });
      if (m[2] === 'what') x.what = s.slice(0, 40);
      else if (m[2] === 'basis') { const b = MT_INS_B[s] ? s : 'fh'; if (MT_INS_B[b][1] !== MT_INS_B[x.basis][1]) x.due = null; x.basis = b; }
      else {
        const u = MT_INS_B[x.basis][1];
        if (u === 'd') { if (s && !/^\d{4}-\d\d-\d\d$/.test(s)) return bad('날짜는 2026-12-31 처럼 적습니다.'); x.due = s || null; }
        else { const n = u === 'h' ? hm() : cnt(); if (Number.isNaN(n)) return bad(u === 'h' ? HM : '횟수는 0 이상의 정수로 적습니다.'); x.due = n; }
      }
    } else return;
    _mtHrPut(F.tail, E, all); _mtSay(''); _mtBody();
  }
  // 누름 — apply(✓ 이 비행 반영) · undo(↩ 반영 취소) · add(+ 점검 추가) · del|k(점검 지우기)
  function mtHrClick(v) {
    if (v === 'apply' || v === 'undo') return mtHrApply(v === 'undo');
    const F = _mtF(); if (!F) return false;
    const all = lsJson(MT_HR_KEY, {}), E = _mtHrE(F.tail, all);
    if (v === 'add') { if (E.ins.length >= MT_INS_MAX) return false; E.ins.push({ what: '', basis: 'fh', due: null }); }
    else if (/^del\|\d+$/.test(v)) { const i = +v.slice(4); if (!E.ins[i]) return false; E.ins.splice(i, 1); }
    else return false;
    _mtHrPut(F.tail, E, all); _mtBody(); return true;
  }
  // ✓ 이 비행 반영 · ↩ 반영 취소 — 이전 누계에 이 비행을 더하거나 뺀다(적어 둔 칸만 · 같은 비행은 한 번만 · 엔진 시동 · 사이클 · 가동 포함)
  function mtHrApply(undo) {
    const F = _mtF(); if (!F) return false;
    const all = lsJson(MT_HR_KEY, {}), E = _mtHrE(F.tail, all), on = E.done.includes(F.id), r = mtHrOf(F), ks = ['oh', 'fh', 'ldg'], sg = undo ? -1 : 1;
    if (undo ? !on : on) return false;
    if (!undo && ks.every(k => E[k] == null) && E.eng.every(e => MT_ENG_K.every(([f]) => e[f] == null))) { _mtSay('이전 누계(OH · FH · Landing · 엔진)를 먼저 적으세요 — 처음이면 0 을 적습니다.', true); return false; }
    ks.forEach(k => { if (E[k] != null) E[k] = Math.max(0, E[k] + sg * r.min[k]); });
    E.eng.forEach((e, k) => MT_ENG_K.forEach(([f]) => { if (e[f] != null) e[f] = Math.max(0, e[f] + sg * r.cyc[k][f]); }));
    E.done = undo ? E.done.filter(x => x !== F.id) : [...E.done, F.id];   // (KUH-1CG 저장소 — 누적 관리: 200 상한 없앰)
    _mtHrPut(F.tail, E, all);
    _mtSay(undo ? `반영을 취소했습니다 — ${F.name}` : `누계에 반영했습니다 — OH ${mtHm(E.oh)} · FH ${mtHm(E.fh)} · Landing ${E.ldg ?? '—'}회(다음 비행의 이전 값)`);
    _mtBody();
    return true;
  }

  // ── 📉 엔진 추세의 '시동 · 정지 품질' 표 — 저장한 비행마다 엔진별 최고 TOT · NG 60% 까지 · 점화까지 · 식힘 · 걸림 · 고온 ──
  //   값마다 그 앞 비행들(4번 이상)의 평균 ± 2σ 밖이면 ⚠ — 시동기 · 점화 · 연료 조절 장치가 나빠지는 것을 일찍 본다
  function mtStartQHtml(rows) {
    if (!rows.length) return '';
    const day = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10), R = rows.slice(-15), off = rows.length - R.length;
    // [열쇠, 이름, 단위, 값, 나빠지는 쪽(+1 늘면 · −1 줄면), 이만큼은 넘어야 ⚠]
    const col = [['pk', '최고 TOT', '°C', r => r?.st?.pk, 1, 30], ['t60', 'NG 60%', '초', r => r?.st?.t60, 1, 3], ['lo', '점화', '초', r => r?.st?.lo, 1, 2], ['cool', '식힘', '초', r => r?.cool, -1, 15]];
    const flag = (k, n, i) => {
      const [, , , f, dir, tol] = col.find(c => c[0] === k), v = f(rows[off + i].eng[n]), prev = rows.slice(0, off + i).map(r => f(r.eng[n])).filter(Number.isFinite);
      return Number.isFinite(v) && prev.length >= 4 && dir * (v - _mtMean(prev)) > Math.max(2 * _mtSd(prev), tol);
    };
    const cell = (r, n, i) => col.map(([k, , , f]) => { const v = f(r.eng[n]), bad = flag(k, n, i);
      return `<td class="n ${bad ? 'mt-exc' : ''}">${v == null ? '—' : _mtR(v, k === 'pk' || k === 'cool' ? 0 : 1)}${bad ? ' ⚠' : ''}</td>`; }).join('');
    const ex = r => [0, 1].map(n => { const e = r.eng[n]; if (!e) return ''; const a = []; if (e.hung) a.push(`${n + 1}번 걸림 ${e.hung}`); if (e.hot) a.push(`${n + 1}번 고온 ${e.hot}`); if (e.sn > 1) a.push(`${n + 1}번 시동 ${e.sn}번`); return a.join(' · '); }).filter(Boolean).join(' · ');
    const hd = col.map(([, n, u]) => `<th class="n">${n}(${u})</th>`).join('');
    return `<div class="mt-card wide"><h3>🔑 시동 · 정지 품질 — 최근 비행 ${R.length}개</h3><div class="mt-scroll"><table class="mt-nw">
    <tr><th rowspan="2">날짜</th><th colspan="4" style="color:${MT_C1}">1번 엔진</th><th colspan="4" style="color:${MT_C2}">2번 엔진</th><th rowspan="2">시동 이상</th></tr><tr>${hd}${hd}</tr>
    ${R.map((r, i) => ({ r, i })).reverse().map(({ r, i }) => `<tr><td class="n">${day(r.t0)}</td>${cell(r, 0, i)}${cell(r, 1, i)}<td class="${ex(r) ? 'mt-cau' : 'mt-dim'}">${ex(r) || '—'}</td></tr>`).join('')}</table></div>
    <div class="mt-note">점화 = NG 15% 를 넘은 때부터 TOT 가 100°C 오를 때까지 · 식힘 = 마지막 정지 앞 땅에서 NG 90% 아래로 돈 시간.
      ⚠ = 앞 비행들(4번 이상)의 평균보다 나쁜 쪽으로 2σ 와 최소 폭(TOT 30°C · NG 60% 3초 · 점화 2초 · 식힘 15초 짧아짐)을 함께 넘음 —
      점화가 늦어지거나 최고 TOT 가 오르면 점화 · 시동기 · 연료 조절 장치를 의심해 보세요(판단은 정비 교범으로).</div></div>`;
  }
  Object.assign(self, { MT_HR_KEY, mtHm, mtHmParse, mtHrOf, _mtHrE, _mtHrTot, mtInsFmt, mtHrHtml, mtHrSet, mtHrClick, mtHrApply, mtStartQHtml });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
