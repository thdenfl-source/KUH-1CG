'use strict';
// ══ 🔧 MAINTENANCE — HUMS 정비 · 데이터 분석(화면) ══
// 시작 화면에서 기종을 고르고 🔧 MAINTENANCE 를 누르면(28b-hums.js maintOpen → mtShow) 시작 화면 위에 온 화면으로 뜬다 — 비행과 따로 돈다.
//   탭: 📋 개요 · 📈 시계열(채널 겹쳐 보기 · 끌어 확대 · 커서) · ⚠ 한계 · 초과(사건 · TQ 분할 · 시동 · 정지 · 고출력 시간) ·
//       🎯 비행 품질(접근 · 제자리 점수) · ⛽ 연료(구간별) · 📉 엔진 추세(💾 기록 저장한 비행들) · ⚙ 기준(한계 · 점수 기준)
//   💾 기록 저장(이 컴퓨터의 기록 폴더 · 파일) · 🖼 그림 저장(탭을 PNG 로) — 80c-maint-rec.js
//   계산은 80-maint.js. 시작 잠금 덮개(00-gate.js — 키를 붙잡는다)가 떠 있는 동안 키는 mtKey 만 받는다(Esc 닫기 · ←/→ · +/− · 새 호기 칸 Enter).
//   대화 상자(uiAlert 등)는 시작 화면 덮개 아래에 뜨므로 쓰지 않고 아래 알림 줄(mt-msg)에 적는다.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint', String.raw`
#mt-wrap .mt-fday { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; margin: 0 0 10px; padding: 6px 12px; border: 1px solid #2f4a62; border-left: 4px solid #5ec8ff; border-radius: 6px; background: #0f1b26; color: #cfe6f5; }
#mt-wrap .mt-fday b { color: #fff; font-size: 1.08em; }
#mt-wrap .mt-cmpbar { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; margin: 0 0 8px; }
#mt-wrap .mt-cmp { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; align-items: start; }
#mt-wrap .mt-cmp-p { min-width: 0; border: 1px solid #2f4a62; border-top: 3px solid #5ec8ff; border-radius: 8px; padding: 8px; }
#mt-wrap .mt-cmp-p[data-side="b"] { border-color: #5a4a2a; border-top-color: #ffb000; }
#mt-wrap .mt-cmp-h { font-size: 1.15em; margin: 0 0 6px; color: #cfe6f5; }
#mt-wrap .mt-cmp-p label:has(> select[data-mtsel="tail"]), #mt-wrap .mt-cmp-p label:has(> select[data-mtvt="tail"]) { display: none; }
#mt-wrap .mt-cmp-p .vt-grid { grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); }
@media (max-width: 900px) { #mt-wrap .mt-cmp { grid-template-columns: minmax(0, 1fr); } }
#mt-wrap { display: none; outline: none; position: fixed; inset: 0; z-index: 2147483200; flex-direction: column; background: #070b10; color: #dfe8f0;
  font: 13px/1.45 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans KR', sans-serif; }
#mt-wrap .mt-top { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; padding: 8px 12px; background: #0e1620; border-bottom: 1px solid #263646; }
#mt-wrap .mt-logo { color: #ffb15a; font-size: 15px; letter-spacing: 0.5px; margin-right: 4px; }
#mt-wrap .mt-sp { flex: 1; }
#mt-wrap button, #mt-wrap select, #mt-wrap input { font: inherit; color: inherit; }
#mt-wrap .mt-btn { padding: 6px 10px; border-radius: 6px; border: 1px solid #34495c; background: #152230; cursor: pointer; white-space: nowrap; }
#mt-wrap .mt-btn:hover { border-color: #ffb15a; }
#mt-wrap .mt-btn.on { border-color: #ffb15a; background: rgba(255,177,90,0.18); color: #fff; }
#mt-wrap .mt-btn.mt-x { border-color: #6a3a3a; color: #ffb0a8; }
#mt-wrap .mt-btn.mt-warn { border-color: #ff3a2a; color: #ffb3ab; }
#mt-wrap select { padding: 6px 8px; border-radius: 6px; border: 1px solid #34495c; background: #0b131b; max-width: 300px; }
#mt-wrap .mt-ac { display: flex; flex-wrap: wrap; gap: 4px; }
#mt-wrap .mt-ac .mt-btn { padding: 4px 8px; font-size: 12px; }
#mt-wrap .mt-ac .mt-btn.no { opacity: 0.55; }
#mt-wrap .mt-tlrow { padding: 5px 12px; background: #0b121a; }
#mt-wrap .mt-tlrow .mt-tlh { color: #ffb15a; font-weight: 700; margin-right: 2px; }
#mt-wrap .mt-tlrow .mt-btn i { font-style: normal; font-size: 10px; color: #9fb3c4; margin-left: 4px; }
#mt-wrap .mt-tlrow input { width: 150px; padding: 4px 7px; border-radius: 6px; border: 1px solid #34495c; background: #0b131b; }
#mt-wrap .mt-tabs { display: flex; gap: 2px; padding: 0 10px; background: #0e1620; border-bottom: 1px solid #263646; overflow-x: auto; flex: none; }
#mt-wrap .mt-tabs button { padding: 8px 12px; border: 1px solid transparent; border-bottom: 0; border-radius: 6px 6px 0 0; background: none; cursor: pointer; color: #9fb3c4; white-space: nowrap; }
#mt-wrap .mt-tabs button.on { background: #070b10; border-color: #263646; color: #ffd9a8; margin-bottom: -1px; }
#mt-wrap .mt-body { flex: 1; overflow: auto; padding: 12px; -webkit-overflow-scrolling: touch; }
#mt-wrap .mt-tabs, #mt-wrap .mt-body, #mt-wrap .mt-msg { zoom: var(--mt-z, 1); }
#mt-wrap .mt-fs { display: inline-flex; align-items: center; gap: 6px; }
#mt-wrap .mt-fs-g { display: inline-flex; border: 1px solid #34495c; border-radius: 6px; overflow: hidden; }
#mt-wrap .mt-fs-g button { padding: 6px 11px; border: 0; background: #152230; cursor: pointer; }
#mt-wrap .mt-fs-g button + button { border-left: 1px solid #34495c; }
#mt-wrap .mt-fs-g button:hover:not(:disabled) { background: #20364a; color: #fff; }
#mt-wrap .mt-fs-g button:disabled { opacity: 0.35; cursor: default; }
#mt-wrap .mt-fs-g .mt-fs-v { min-width: 56px; font-variant-numeric: tabular-nums; }
#mt-wrap .mt-msg { flex: none; min-height: 20px; padding: 3px 12px; font-size: 12px; color: #9fb3c4; background: #0e1620; border-top: 1px solid #263646; white-space: pre-wrap; }
#mt-wrap .mt-msg.err { color: #ff8a80; }
#mt-wrap .mt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 10px; }
#mt-wrap .mt-card { background: #0d151d; border: 1px solid #22313f; border-radius: 8px; padding: 10px 12px; min-width: 0; }
#mt-wrap .mt-card h3 { margin: 0 0 6px; font-size: 13px; color: #ffd9a8; font-weight: 600; }
#mt-wrap .mt-card.wide { grid-column: 1 / -1; }
#mt-wrap .mt-scroll { overflow-x: auto; }
#mt-wrap .mt-kv { display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; }
#mt-wrap .mt-kv span { color: #8fa6b6; }
#mt-wrap .mt-big { font-size: 24px; font-weight: 700; line-height: 1.1; }
#mt-wrap .mt-exc { color: #ff6b5f; }
#mt-wrap .mt-cau { color: #ffd23a; }
#mt-wrap .mt-ok { color: #3cff6a; }
#mt-wrap .mt-dim { color: #8fa6b6; }
#mt-wrap table { border-collapse: collapse; width: 100%; font-size: 12.5px; }
#mt-wrap th, #mt-wrap td { padding: 4px 6px; border-bottom: 1px solid #1d2a36; text-align: left; vertical-align: top; }
#mt-wrap th { color: #8fa6b6; font-weight: 600; }
#mt-wrap table.mt-nw td, #mt-wrap table.mt-nw th { white-space: nowrap; }
#mt-wrap .n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
#mt-wrap tr[data-mt] { cursor: pointer; }
#mt-wrap tr[data-mt]:hover td, #mt-wrap tr.sel td { background: #132130; }
#mt-wrap .mt-lv { display: inline-block; min-width: 34px; text-align: center; padding: 0 5px; border-radius: 4px; font-size: 11px; font-weight: 700; }
#mt-wrap .mt-lv.exc { background: #5a1410; color: #ffb3ab; border: 1px solid #ff3a2a; }
#mt-wrap .mt-lv.cau { background: #4a3a06; color: #ffe48a; border: 1px solid #ffd23a; }
#mt-wrap .mt-lv.ok { background: #0f3a1c; color: #b5ffc8; border: 1px solid #3aa76d; }
#mt-wrap .mt-note { color: #8fa6b6; font-size: 12px; margin-top: 6px; }
#mt-wrap canvas { display: block; width: 100%; touch-action: none; }
#mt-wrap .mt-tools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 8px; }
#mt-wrap .mt-tools .mt-btn { padding: 4px 9px; font-size: 12px; }
#mt-wrap .mt-read { font-size: 12px; color: #cfe0ee; min-height: 18px; font-variant-numeric: tabular-nums; margin-top: 4px; }
#mt-wrap .mt-drop { border: 2px dashed #34495c; border-radius: 10px; padding: 28px 16px; text-align: center; color: #9fb3c4; cursor: pointer; }
#mt-wrap .mt-drop b { display: block; font-size: 16px; color: #ffd9a8; margin-bottom: 6px; }
#mt-wrap .mt-drop:hover, #mt-wrap.mt-dragging .mt-drop { border-color: #ffb15a; color: #ffd9a8; }
#mt-wrap .mt-bar { display: flex; height: 16px; border-radius: 4px; overflow: hidden; background: #1d2a36; margin: 3px 0 8px; }
#mt-wrap .mt-bar i { display: block; height: 100%; }
#mt-wrap .mt-chip { display: inline-flex; gap: 4px; align-items: center; padding: 1px 7px; border-radius: 10px; border: 1px solid #34495c; font-size: 11px; margin: 1px 2px; white-space: nowrap; }
#mt-wrap .mt-sw { display: inline-block; width: 10px; height: 10px; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
#mt-wrap .mt-sc { font-weight: 700; }
#mt-wrap input[type=number] { width: 90px; padding: 3px 6px; border-radius: 4px; border: 1px solid #34495c; background: #0b131b; text-align: right; }
#mt-wrap input.mt-chg { border-color: #ffb15a; color: #ffd9a8; }
@media (max-width: 640px) { #mt-wrap .mt-body { padding: 8px; } #mt-wrap .mt-grid { grid-template-columns: 1fr; } #mt-wrap select { max-width: 100%; flex: 1 1 100%; } }
`);

  const MT_TABS = [['ar', '📅 기록 조회'], ['hl', '🏥 기체 건강'], ['ov', '📋 개요'], ['hr', '⏱ 비행시간 관리'], ['ts', '📈 시계열'], ['ex', '⚠ 한계 · 초과'], ['q', '🎯 비행 품질'], ['tn', '🛟 훈련 · 해상'], ['ev', '🎓 평가 · 조종사'], ['fu', '⛽ 연료'], ['vb', '🌀 진동'], ['ep', '🔥 엔진 성능'], ['tr', '📉 엔진 추세'], ['vt', '📊 진동 추세'], ['an', '🔬 계통 분석'], ['ra', '🌀 로터 · 구동계'], ['hs', '🩺 HUMS 상태'], ['rp', '🗂 보고 · 자료'], ['cf', '⚙ 기준']];
  const MT_AC = { aw189: 'KUH-1CG 흰수리 HUMS(MFLIT)' };   // HUMS 형식을 읽는 기종(다른 기종은 준비 중)
  const MT_SRC = { FLM: '교범 FLM', PIP: 'PIP', FADEC: 'FADEC', SIM: '시뮬레이터 값', BAND: 'NR 띠', MY: '기본값' };
  const MT_C1 = '#4fc3f7', MT_C2 = '#ffb000';   // 1번 · 2번 엔진 색
  const MT_FLIGHTS_MAX = 12;
  const MT_NOF = new Set(['ar', 'hl', 'tr', 'vt', 'an', 'ra', 'cf', 'ev', 'rp']);   // (분석 강화 — hl 🏥 · an 🔬 · ra 🌀 · 80m · 80n · 80o)   // (KUH-1CG 저장소 — vt 📊 진동 추세 · 80l-maint-vtr.js)   // 비행을 열지 않아도 보이는 탭(기록 조회 · 엔진 추세 · 기준 · 조종사별 기록 · 기간 요약 · 백업)
  const _mt = { ac: 'aw189', F: [], cur: -1, tab: 'ov', msg: '', err: false, win: null, ct: null, drag: null, raf: 0, clr: 0,
    lanes: new Set(['tq', 'tgt', 'ng', 'nr', 'split', 'ias', 'alt']), trTail: '', trBand: 60, hv: 0, fz: clamp(+lsGet('mtFont', 1) || 1, 0.7, 2) };
  // ── 호기(기체) 목록 — 기종마다 · 이 기기 localStorage mtFleet { 기종: { list: [이름 …], cur: 고른 이름 } } · 백업(80i)에 함께 ──
  //   HUMS 를 열면 위에서 고른 호기로 넣는다(파일의 IDENT 기체 표시는 F.ident 에 남긴다) — 비행 고르기 · 💾 모두 저장 · 엔진 추세 ·
  //   비행시간 관리 · 진동 추세 · 기간 요약이 그 호기 것만 본다. 목록에서 빼도 저장한 기록은 지우지 않는다(다시 넣으면 그대로 보인다).
  const MT_FLEET_KEY = 'mtFleet';
  const MT_FLEET_DEF = { aw189: [521, 522, 523, 524, 525, 526, 527, 528].map(n => 'KCG B' + n) };   // 해경 흰수리 B521 ~ B528(처음 값 · 더하고 뺄 수 있다)
  function mtFleet(ac = _mt.ac) {
    const all = lsJson(MT_FLEET_KEY, {}) || {}, e = all[ac];
    const list = e && Array.isArray(e.list) ? e.list.filter(t => typeof t === 'string' && t.trim()) : (MT_FLEET_DEF[ac] || []).slice();
    const ren = e && e.ren && typeof e.ren === 'object' ? e.ren : {};   // (KUH-1CG 저장소) 바꾼 호기 이름 — 옛 이름 → 새 이름(mtTlRen · 80-maint mtTailFixer)
    return { list, cur: e && list.includes(e.cur) ? e.cur : list[0] || '', ren };
  }
  function _mtFleetPut(E, ac = _mt.ac) { const all = lsJson(MT_FLEET_KEY, {}) || {}; all[ac] = { list: E.list, cur: E.cur }; if (E.ren && Object.keys(E.ren).length) all[ac].ren = E.ren; lsSetJson(MT_FLEET_KEY, all); }
  const mtTl = () => mtFleet().cur;
  const _mtTlNorm = v => String(v || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 24);
  // 호기 고르기 — 그 호기의 마지막 열어 둔 비행으로 · 엔진 추세 · 기간 요약도 그 호기로
  function mtTlGo(t) {
    const E = mtFleet(); if (!E.list.includes(t)) return false;
    E.cur = t; _mtFleetPut(E);
    let i = -1; _mt.F.forEach((f, k) => { if (f.tail === t) i = k; });
    _mt.cur = i; _mt.win = null; _mt.ct = null; _mt.hv = 0; _mt.trTail = t;
    mtRpSet('tail', t);
    _mtRender(); return true;
  }
  function mtTlAdd(v) {
    const t = _mtTlNorm(v), E = mtFleet();
    if (!t) { _mtSay('더할 호기 이름을 적으세요 — 예: KCG B529', true); return false; }
    const same = E.list.find(x => x.toUpperCase() === t);
    if (same) { mtTlGo(same); _mtSay(`${same} 는 이미 목록에 있습니다 — 그 호기를 골랐습니다.`); return false; }
    E.list.push(t); E.cur = t; delete E.ren[t]; _mtFleetPut(E);   // 예전에 다른 이름으로 바꾼 이름을 다시 쓰면 — 그 이름의 새 기록은 옮기지 않는다
    mtTlGo(t); _mtSay(`호기 ${t} 를 더했습니다 — 이제 여는 HUMS 는 ${t} 로 들어갑니다.`); return true;
  }
  function mtTlDel(b) {
    const E = mtFleet(), t = E.cur; if (!t) return false;
    if (Date.now() - (_mt.tlDel || 0) > 4000) { _mt.tlDel = Date.now(); if (b) { b.textContent = `정말 ${t} 를 뺄까요? 한 번 더 누르세요`; b.classList.add('mt-warn'); } return false; }
    _mt.tlDel = 0; E.list = E.list.filter(x => x !== t); E.cur = E.list[0] || ''; _mtFleetPut(E);
    if (E.cur) mtTlGo(E.cur); else _mtRender();
    _mtSay(`${t} 를 호기 목록에서 뺐습니다 — 저장한 기록은 그대로입니다(같은 이름으로 다시 더하면 다시 보입니다).`); return true;
  }
  // ✏ 호기 이름 바꾸기(KUH-1CG 저장소 — 누적 관리) — 고른 호기를 새 이름으로: 호기 목록 · 열어 둔 비행 · 엔진 추세 · 비행시간 · 평가 ·
  //   이 기기 보관함 · 기록 폴더(허용된 곳 — 옛 호기 폴더에서 새 호기 폴더로 옮긴다)를 함께 바꾼다. 옛 이름은 mtFleet[기종].ren 에 남겨
  //   나중에 옛 이름으로 들어오는 기록(다른 기기 파일 · 백업 · 허용이 없던 기록 폴더)도 새 이름으로 받는다. 비행 id 는 그대로라 겹치지 않는다.
  async function mtTlRen(v, b) {
    const E = mtFleet(), a = E.cur, t = _mtTlNorm(v);
    if (!a) { _mtSay('이름을 바꿀 호기를 먼저 고르세요.', true); return false; }
    if (!t || t === a) { _mtSay(`${a} 의 새 이름을 호기 칸(＋ 추가 왼쪽)에 적고 ✏ 이름 바꾸기를 누르세요 — 예: KCG B529`, true); return false; }
    if (E.list.some(x => x !== a && x.toUpperCase() === t)) { _mtSay(`${t} 는 이미 호기 목록에 있습니다 — 다른 이름을 적으세요.`, true); return false; }
    if (Date.now() - (_mt.tlRen || 0) > 4000 || _mt.tlRenTo !== t) { _mt.tlRen = Date.now(); _mt.tlRenTo = t; if (b) { b.textContent = `${a} → ${t} — 한 번 더 누르세요`; b.classList.add('mt-warn'); } return false; }
    _mt.tlRen = 0; _mt.tlRenTo = '';
    const ren = { ...E.ren }; delete ren[t]; Object.keys(ren).forEach(k => { if (ren[k] === a) ren[k] = t; }); ren[a] = t;
    E.list = E.list.map(x => x === a ? t : x); E.cur = t; E.ren = ren; _mtFleetPut(E);
    const rn = n => typeof n === 'string' && n.startsWith(a + ' ') ? t + n.slice(a.length) : n;
    let nO = 0; _mt.F.forEach(F => { if (F.tail !== a) return; F.tail = t; F.name = rn(F.name); if (F.sum) F.sum = { ...F.sum, tail: t }; nO++; });
    const nT = mtTrendRetail();
    const H = lsJson(MT_HR_KEY, {}) || {}; let nH = 0;
    if (H[a]) { const o = H[a], n = H[t]; H[t] = n ? { ...n, ...o, done: [...new Set([...(n.done || []), ...(o.done || [])])] } : o; delete H[a]; lsSetJson(MT_HR_KEY, H); appHookRun('mtHours', t); nH = 1; }
    const EV = mtEvalAll(); let nE = 0; Object.values(EV).forEach(r => { if (r && r.tail === a) { r.tail = t; nE++; } }); if (nE) lsSetJson(MG_EVAL_KEY, EV);
    let nS = 0, nD = 0; try { nS = await mtStoreRetail(); } catch (e) { _swallow(e); }
    try { nD = await mtRecRetail(); } catch (e) { _swallow(e); }
    _mt.trTail = t; mtRpSet('tail', t); _mtRender();
    _mtSay(`✏ 호기 ${a} → ${t} 로 바꿨습니다 — 엔진 추세 ${nT} · 이 기기 보관함 ${nS}${nD ? ` · 기록 폴더 ${nD}` : ''} · 열어 둔 비행 ${nO}${nH ? ' · 비행시간 누계' : ''}${nE ? ` · 평가 ${nE}` : ''} 를 새 이름으로 옮겼습니다.` +
      (_mtRec.dir && _mtRec.perm !== 'granted' ? ' 기록 폴더는 허용이 없어 다음에 폴더를 열 때 옮깁니다.' : ''));
    return true;
  }
  function _mtTlHtml() {
    const { list, cur } = mtFleet(), saved = mtTrendAll(), nS = t => saved.filter(x => x.tail === t).length, nO = t => _mt.F.filter(f => f.tail === t).length;
    return `<div class="mt-top mt-tlrow" role="group" aria-label="호기"><span class="mt-tlh">호기</span>
      <span class="mt-ac">${list.length ? list.map(t => { const a = nO(t), n = nS(t);
        return `<button type="button" class="mt-btn ${t === cur ? 'on' : ''}" data-mt="tl:${escHtml(t)}" title="${escHtml(t)} — 열어 둔 비행 ${a} · 저장한 비행 ${n}">${escHtml(t)}${a || n ? `<i>${a ? '▶' + a + ' ' : ''}${n ? '✓' + n : ''}</i>` : ''}</button>`; }).join('')
        : '<span class="mt-dim">호기가 없습니다 — 오른쪽에 이름을 적어 더하세요</span>'}</span>
      <span class="mt-sp"></span>
      <input type="text" data-mtin="tl" maxlength="24" placeholder="새 호기 — 예: KCG B529" aria-label="새 호기 이름">
      <button type="button" class="mt-btn" data-mt="tl+" title="적은 이름을 이 기종의 호기 목록에 더합니다">＋ 추가</button>
      ${cur ? `<button type="button" class="mt-btn" data-mt="tl~" title="고른 호기(${escHtml(cur)})를 왼쪽 칸에 적은 이름으로 바꿉니다 — 쌓인 추세 · 비행시간 · 보관함 기록도 함께 옮깁니다">✏ 이름 바꾸기</button>` : ''}
      ${cur ? `<button type="button" class="mt-btn mt-x" data-mt="tl-" title="고른 호기를 목록에서 뺍니다(저장한 기록은 지우지 않음)">− ${escHtml(cur)} 빼기</button>` : ''}</div>`;
  }
  const _mtWin = appModal('mt-wrap', { attr: 'mt', backdrop: false, init: _mtInit, onClick: (k, b) => { _mtClick(k, b); mtBkSoon(); }, onOpen: w => { _mtRender(); w.focus(); } });   // 열면 글쇠 초점을 창으로(뒤의 처음 화면 단추가 Enter · 빈칸을 받지 않게)

  // ── 열기 · 닫기 · 키 ──
  function mtShow(ac) { _mt.ac = ac || 'aw189'; _mt.trTail = mtTl(); _mtWin.open(); mtStoreInit(); mtRecInit(); mtSyncStart(); return true; }   // 이 기기 보관함 · 기록 폴더 · 🌐 비행시간 웹 남기기를 다시 잇는다(80j · 80c · 80k)
  function mtClose() { _mt.drag = null; _mtWin.close(); }
  function mtKey(e) {
    if (e.type !== 'keydown') return;
    if (e.key === 'Escape') { e.preventDefault(); if (_mt.drag) { _mt.drag = null; _mtDraw(); } else mtClose(); return; }
    if (e.key === 'Enter' && e.target && e.target.dataset && e.target.dataset.mtin === 'tl') { e.preventDefault(); mtTlAdd(e.target.value); mtBkSoon(); return; }   // 새 호기 칸(덮개가 키를 붙잡으므로 여기서)
    if (appKeyTyping(e) || (e.target && e.target.tagName === 'SELECT') || _mt.tab !== 'ts' || !_mtF()) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); _mtPan(e.key === 'ArrowLeft' ? -0.25 : 0.25); }
    else if (e.key === '+' || e.key === '=') _mtZoom(0.5);
    else if (e.key === '-' || e.key === '_') _mtZoom(2);
  }
  function _mtSay(msg, err = false) { _mt.msg = msg; _mt.err = err; const m = document.getElementById('mt-msg'); if (m) { m.textContent = msg; m.classList.toggle('err', err); } }
  const _mtF = () => _mt.F[_mt.cur] || null;
  const _mtHms = (F, t) => new Date(t + (F.H.tz ?? 9) * 3600e3).toISOString().slice(11, 19);
  const _mtMs = s => { s = Math.round(s); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const _mtR = (v, d = 0) => Number.isFinite(v) ? v.toFixed(d) : '—';
  const _mtLvHtml = lv => `<span class="mt-lv ${lv}">${{ exc: '초과', cau: '주의', ok: '정상' }[lv]}</span>`;
  const _mtScHtml = s => s == null ? '—' : `<span class="mt-sc ${s >= 85 ? 'mt-ok' : s >= 70 ? 'mt-cau' : 'mt-exc'}">${s}</span>`;

  // ── 파일 ──
  // kind: 'hums' 파일 · 'dir' 📁 폴더(하위 폴더까지 — 연도 · 날짜별로 모아 둔 HUMS 폴더를 한 번에) · 그 밖 기록 파일(json)
  function _mtPick(kind = 'hums') {
    const w = _mtWin.el(), inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; if (kind !== 'hums' && kind !== 'dir') inp.accept = '.json,application/json'; inp.style.display = 'none';
    if (kind === 'dir') { if (!_mtDirOk()) { _mtSay('이 브라우저는 폴더 고르기를 지원하지 않습니다 — 📂 HUMS 열기로 파일을 고르거나, 폴더를 이 창에 끌어 놓으세요.', true); return; } inp.webkitdirectory = true; }
    w.appendChild(inp);
    inp.onchange = () => { const f = Array.from(inp.files); inp.remove(); if (!f.length) return; if (kind === 'dir') _mtLoadDir(f); else if (kind === 'hums') _mtLoad(f, { ask: true }); else mtRecFiles(f); };
    inp.addEventListener('cancel', () => inp.remove());
    inp.click();
  }
  // ask: 사람이 고른 파일(📂 HUMS 열기 · 끌어 놓기) — 🔒 기록 비밀번호를 먼저 묻는다(80k · 지울 때 그 비밀번호가 필요) · 그만두면 보기만 하고 저장하지 않는다
  //   안 주면(검사 · 다른 길) 이 기기 비밀번호로 잠가 저장한다
  //   batch: 📁 폴더를 묶음씩 읽을 때(_mtLoadDir) — { lock: 먼저 물은 비밀번호, ow: 덮어쓰기 답(한 번 묻고 모두에), n: 센 것 } · 알림은 _mtLoadDir 가
  const _mtDirOk = () => 'webkitdirectory' in HTMLInputElement.prototype && !/iPad|iPhone|iPod/.test(navigator.userAgent);
  async function _mtLoad(files, { ask = false, batch = null } = {}) {
    if (!MT_AC[_mt.ac]) { _mtSay('이 기종의 HUMS 형식은 아직 준비 중입니다 — KUH-1CG 흰수리를 고르세요.', true); return 0; }
    const lock = batch ? batch.lock : ask ? await mtPwAsk('저장') : undefined, save = !ask || !!lock;
    if (!batch) _mtSay('HUMS 를 읽는 중…');
    let R; try { R = await mtReadFiles(files); } catch (e) { _swallow(e); if (batch) { batch.n.bad.push(e.message); return 0; } _mtSay('HUMS 를 읽지 못했습니다 — ' + e.message, true); return 0; }
    if (batch) batch.n.bad.push(...R.bad);
    if (!R.flights.length) { if (!batch) _mtSay(R.err || 'HUMS 에서 비행을 찾지 못했습니다.', true); return 0; }
    const tl = mtTl();
    R.flights.forEach(F => { F.ident = F.tail; if (tl) { F.tail = tl; if (F.name.startsWith(F.ident)) F.name = tl + F.name.slice(F.ident.length); } });   // 고른 호기로 넣는다(파일의 IDENT 표시는 F.ident)
    // (KUH-1CG 저장소 — 누적 관리) 이미 저장한 비행이면 덮어쓸지 묻는다(사람이 고른 파일만) — 건너뛰면 저장한 기록을 그대로 두고 그 호기 이름으로 연다
    const skip = new Set();
    if (ask && save) {
      try { await mtStoreInit(); } catch (e) { _swallow(e); }
      const had = new Map(mtStoreList().map(m => [m.id, m])), dup = R.flights.filter(F => had.has(F.id));
      if (dup.length && batch && batch.ow.v !== undefined) { if (!batch.ow.v) dup.forEach(F => { const m = had.get(F.id), t = m.sum.tail; skip.add(F.id); if (t && t !== F.tail) { if (F.name.startsWith(F.tail + ' ')) F.name = t + F.name.slice(F.tail.length); F.tail = t; } }); }
      else if (dup.length) {
        const other = [...new Set(dup.map(F => had.get(F.id).sum.tail).filter(t => t !== tl))];
        const ow = await uiConfirm(`📂 이미 저장한 비행이 ${dup.length}개 있습니다 — ${dup.slice(0, 4).map(F => F.name.slice(F.tail.length + 1)).join(' · ')}${dup.length > 4 ? ' …' : ''}` +
          (other.length ? `\n⚠ 저장된 호기: ${other.join(' · ')} — 지금 고른 호기는 ${tl || '(없음)'} 입니다.` : '') +
          `\n\n덮어쓰기 — 지금 고른 호기 · 지금 기준으로 다시 저장합니다(같은 비행이라 겹쳐 쌓이지 않습니다).\n건너뛰기 — 저장한 기록을 그대로 두고 저장한 대로 엽니다.` +
          (batch ? '\n\n📁 폴더의 나머지 비행에도 같은 답을 씁니다.' : ''),
          { okText: '덮어쓰기', cancelText: '건너뛰기' });
        if (batch) batch.ow.v = !!ow;
        if (!ow) dup.forEach(F => { const m = had.get(F.id), t = m.sum.tail; skip.add(F.id); if (t && t !== F.tail) { if (F.name.startsWith(F.tail + ' ')) F.name = t + F.name.slice(F.tail.length); F.tail = t; } });
      }
    }
    R.flights.forEach(F => { F.A = mtAnalyze(F.H); F.sum = mtSummary(F, F.A); });
    _mtAdd(R.flights);
    // 저절로 저장 — 이 기기 보관함(늘) · 허용된 기록 폴더 · 엔진 추세(80j mtStoreSave) — 📅 기록 조회에서 날짜별로 다시 연다
    const put = R.flights.filter(F => !skip.has(F.id));
    let sv = { idb: false, dir: undefined, err: save ? '' : '🔒 기록 비밀번호를 넣지 않음' };
    if (save && put.length) try { sv = await mtStoreSave(put, { lock }); } catch (e) { _swallow(e); sv.err = e.message; }
    if (batch) { const n = batch.n; n.f += R.flights.length; n.skip += skip.size; n.put += put.length; if (put.length && !mtStoreWhere(sv)) n.fail += put.length; n.sv = sv; return R.flights.length; }
    _mtRender();
    const e = _mtF().A.ev, nx = e.filter(x => x.lv === 'exc').length, nv = R.flights.reduce((s, f) => s + (f.V ? f.V.n : 0), 0), at = mtStoreWhere(sv);
    _mtSay(`${tl ? `호기 ${tl} — ` : ''}${R.flights.length}개 비행을 읽었습니다(${R.flights.map(f => f.name).join(' · ')}) — 초과 ${nx} · 주의 ${e.length - nx}${nv ? ` · 🌀 진동 자료 ${nv}건` : ''} — ${skip.size ? `이미 저장한 ${skip.size}개는 그대로 두었습니다 — ` : ''}${!put.length && skip.size ? '' : at ? `💾 ${at}에 날짜별로 저장했습니다(📅 기록 조회 · 📉 엔진 추세)` : `⚠ 저장하지 못했습니다${sv.err ? '(' + sv.err + ')' : ''} — 💾 기록 저장을 누르세요`}${R.bad.length ? '\n못 읽음: ' + R.bad.join(' · ') : ''}`, !at && put.length > 0);
    return R.flights.length;
  }
  // 📁 폴더 통째로(하위 폴더까지) — 폴더(HUMS 내려받기 하나) · zip 마다 한 묶음으로 나눠 MT_DIR_STEP 묶음씩 차례로 읽고 저장한다
  //   (한 해치를 한꺼번에 메모리에 올리지 않게) · 비밀번호는 한 번 · 이미 저장한 비행은 한 번 묻고 모두에 같은 답 · 끝나면 마지막 묶음의 비행이 열려 있다
  const MT_DIR_STEP = 8;
  async function _mtLoadDir(files) {
    if (!MT_AC[_mt.ac]) { _mtSay('이 기종의 HUMS 형식은 아직 준비 중입니다 — KUH-1CG 흰수리를 고르세요.', true); return 0; }
    const U = humsUnits(files);
    if (!U.length) { _mtSay('고른 폴더(하위 폴더 포함)에서 HUMS 파일(MFLIT.HSD · zip)을 찾지 못했습니다.', true); return 0; }
    const lock = await mtPwAsk('저장'), batch = { lock, ow: {}, n: { f: 0, skip: 0, put: 0, fail: 0, bad: [], sv: null } }, n = batch.n;
    for (let i = 0; i < U.length; i += MT_DIR_STEP) {
      _mtSay(`📁 폴더를 읽는 중 — HUMS 묶음 ${Math.min(i + MT_DIR_STEP, U.length)}/${U.length} · 비행 ${n.f}개`);
      await _mtLoad(U.slice(i, i + MT_DIR_STEP).flat(), { ask: true, batch });
    }
    _mtRender();
    if (!n.f) { _mtSay(`📁 HUMS 묶음 ${U.length}개에서 비행을 찾지 못했습니다.${n.bad.length ? '\n' + n.bad.slice(0, 5).join('\n') : ''}`, true); return 0; }
    const tl = mtTl(), at = lock ? mtStoreWhere(n.sv || {}) : '';
    _mtSay(`📁 ${tl ? `호기 ${tl} — ` : ''}폴더에서 HUMS 묶음 ${U.length}개 · 비행 ${n.f}개를 읽었습니다` +
      (n.skip ? ` — 이미 저장한 ${n.skip}개는 그대로 두었습니다` : '') +
      (!lock ? ' — 🔒 기록 비밀번호를 넣지 않아 저장하지 않았습니다(보기만)' : n.put ? (n.fail ? ` — ⚠ ${n.fail}개를 저장하지 못했습니다` : ` — 💾 ${n.put}개를 ${at || '이 기기 보관함'}에 날짜별로 저장했습니다(📅 기록 조회 · 📉 엔진 추세)`) : '') +
      (n.bad.length ? `\n못 읽음 ${n.bad.length}: ` + n.bad.slice(0, 5).join(' · ') + (n.bad.length > 5 ? ' …' : '') : ''), !!(n.fail || (!lock && n.f)));
    return n.f;
  }
  // 비행들을 열어 둔 목록에 넣고(같은 비행은 새 것으로) 마지막 것을 고른다 — HUMS 열기 · 📅 기록 조회(80j)
  function _mtAdd(Fs) {
    Fs.forEach(F => { const i = _mt.F.findIndex(x => x.id === F.id); if (i >= 0) _mt.F[i] = F; else _mt.F.push(F); });
    _mt.F.sort((a, b) => a.H.pts[0].t - b.H.pts[0].t);
    // 넘치면 이번에 넣은 것이 아닌 오래된 비행부터 뺀다(KUH-1CG 저장소 — 📅 지난 날을 '이 날 모두 열기' 하면 새로 연 비행이 빠져 빈 화면이 되던 것)
    const keep = new Set(Fs.map(F => F.id));
    while (_mt.F.length > MT_FLIGHTS_MAX) { const k = _mt.F.findIndex(x => !keep.has(x.id)); _mt.F.splice(k >= 0 ? k : 0, 1); }
    _mt.cur = _mt.F.findIndex(x => x.id === Fs[Fs.length - 1].id); _mt.win = null; _mt.ct = null; _mt.hv = 0;
    if (_mt.tab === 'cf' || _mt.tab === 'ar') _mt.tab = 'ov';
    _mtRender();
  }
  // 기준을 바꾸면 다시 분석 — 저장한 비행의 요약도 새 값으로(기록 파일은 다시 💾 기록 저장할 때 바뀐다)
  function _mtReanalyze() {
    const ids = new Set(mtTrendAll().map(s => s.id));
    _mt.F.forEach(F => { F.A = mtAnalyze(F.H); F._ff = undefined; F.sum = mtSummary(F, F.A); });   // _ff(80f PERF 대비)는 A 로 셈한다
    const up = _mt.F.filter(F => ids.has(F.id)).map(F => F.sum); if (up.length) mtTrendPutAll(up);
  }

  // ── 그리기 틀 ──
  function _mtRender() {
    const w = _mtWin.el(), ok = !!MT_AC[_mt.ac], F = _mtF(), ids = new Set(mtTrendAll().map(s => s.id)), tl = mtTl(), mine = f => !tl || f.tail === tl,
      un = _mt.F.filter(f => mine(f) && !ids.has(f.id)).length, nMine = _mt.F.filter(mine).length;
    const acs = [...document.querySelectorAll('#gate-ac .gate-ac-btn')].map(b => [b.dataset.ac, (b.querySelector('b') || b).textContent.trim()]);
    w.innerHTML = `<div class="mt-top"><b class="mt-logo">🔧 MAINTENANCE</b>
      <span class="mt-ac">${(acs.length ? acs : [['aw189', 'KUH-1CG']]).map(([k, n]) => `<button type="button" class="mt-btn ${k === _mt.ac ? 'on' : ''} ${MT_AC[k] ? '' : 'no'}" data-mt="ac:${k}" title="${MT_AC[k] ? escHtml(MT_AC[k]) : '이 기종의 HUMS 형식은 준비 중'}">${escHtml(n)}</button>`).join('')}</span>
      <span class="mt-sp"></span>
      ${ok && nMine ? `<select data-mtsel="f" aria-label="비행 고르기">${_mt.F.map((f, i) => mine(f) ? `<option value="${i}" ${i === _mt.cur ? 'selected' : ''}>${ids.has(f.id) ? '✓ ' : ''}${escHtml(f.name)}</option>` : '').join('')}</select>` : ''}
      ${ok && F ? (ids.has(F.id) ? '<button type="button" class="mt-btn mt-done" data-mt="save" title="이 비행은 기록했습니다 — 누르면 다시 저장(덮어쓰기)">✓ 기록됨</button>'
          : '<button type="button" class="mt-btn mt-hot" data-mt="save" title="확인한 이 비행의 요약을 이 컴퓨터에 남기고 엔진 추세에 넣습니다">💾 기록 저장</button>') : ''}
      ${ok && un >= 2 ? `<button type="button" class="mt-btn" data-mt="saveall" title="열어 둔 비행 가운데 아직 기록하지 않은 ${un}개를 모두 저장">💾 모두 ${un}</button>` : ''}
      ${ok && F ? '<button type="button" class="mt-btn" data-mt="rp:print" title="이 비행을 A4 한 장 보고서로(🖨 인쇄 / PDF 저장)">🖨 보고서</button>' : ''}
      ${ok && (F || MT_NOF.has(_mt.tab)) ? '<button type="button" class="mt-btn" data-mt="snap" title="지금 탭을 그림(PNG)으로 저장 — 공유용">🖼 그림 저장</button>' : ''}
      ${ok ? '<button type="button" class="mt-btn" data-mt="open">📂 HUMS 열기</button><button type="button" class="mt-btn" data-mt="opendir" title="연도 · 날짜별로 모아 둔 HUMS 폴더를 골라 그 아래 하위 폴더의 HUMS 까지 모두 읽습니다">📁 폴더 열기</button>' : ''}
      <span class="mt-fs" role="group" aria-label="글씨 크기"><span class="mt-dim">글씨</span><span class="mt-fs-g"><button type="button" data-mt="fs:-" title="글씨 작게" aria-label="글씨 작게">−</button><button type="button" class="mt-fs-v" data-mt="fs:0" title="글씨 크기 — 누르면 100%">100%</button><button type="button" data-mt="fs:+" title="글씨 크게" aria-label="글씨 크게">＋</button></span></span>
      <button type="button" class="mt-btn mt-x" data-mt="x" title="닫고 시작 화면으로(Esc)">✕ 처음 화면</button></div>
    ${_mtTlHtml()}
    <div class="mt-tabs" role="tablist">${MT_TABS.map(([k, l]) => `<button type="button" role="tab" class="${k === _mt.tab ? 'on' : ''}" data-mt="tab:${k}" aria-selected="${k === _mt.tab}">${l}</button>`).join('')}</div>
    <div class="mt-body" id="mt-body"></div><div class="mt-msg ${_mt.err ? 'err' : ''}" id="mt-msg"></div>`;
    document.getElementById('mt-msg').textContent = _mt.msg;
    _mtFzSet();
    _mtBody();
  }
  function _mtBody() {
    const b = document.getElementById('mt-body'); if (!b) return;
    if (!MT_AC[_mt.ac]) {
      b.innerHTML = `<div class="mt-card"><h3>준비 중</h3>이 기종의 HUMS(비행 자료 기록) 형식은 아직 읽지 못합니다.
      지금은 <b>KUH-1CG 흰수리</b>의 HUMS(MFLIT.HSD)만 분석합니다 — 위에서 KUH-1CG 를 고르세요.
      <div class="mt-note">다른 기종의 자료 형식(파일 · 항목 설명서나 샘플)을 주시면 같은 분석을 붙일 수 있습니다.</div></div>`;
      return;
    }
    const F = _mtF();
    if (!F && !MT_NOF.has(_mt.tab)) { b.innerHTML = mtArDropHtml() + _mtDropHtml(); return; }   // 저장한 비행이 있으면 위에 📅(80j)
    if (_mt.cmp && MT_CMP.has(_mt.tab)) { _mtCmpBody(b, F); return; }
    b.innerHTML = (F && (!MT_NOF.has(_mt.tab) || _mt.tab === 'ev') ? _mtDayHtml(F) : '') + (MT_CMP.has(_mt.tab) ? _mtCmpBarHtml() : '') + MT_PAGE[_mt.tab].html(F);
    _mtDraw();
  }
  // ── (KUH-1CG 저장소) ⇆ 2분할 비교 — 추세 탭(📉 엔진 · 📊 진동)을 좌우로 나눠 두 호기를 나란히 ──
  //   탭 그리기는 _mt.trTail(호기)을 읽으므로 쪽마다 잠깐 바꿔 그린다(_mtWithTail) · 같은 id 가 둘이 되지 않게 쪽 머리(a~ · b~)를 붙이고
  //   그릴 때만 그 쪽 것을 떼어 그린다 · 세로 눈금은 두 쪽 값을 모아 같게(_mt.cmpY — 엔진 추세 · 진동 추세는 80l 이 스스로)
  const MT_CMP = new Set(['tr', 'vt']);
  function _mtCmpTails() { const T = new Set(mtFleet().list); mtTrendAll().forEach(x => { if (x.tail) T.add(x.tail); }); return [...T]; }
  function _mtWithTail(t, fn) { const a = _mt.trTail, bd = _mt.trBand; _mt.trTail = t; try { return fn(); } finally { _mt.trTail = a; if (t !== a) _mt.trBand = bd; } }
  function _mtCmpBarHtml() {
    if (!_mt.cmp) return '<div class="mt-cmpbar"><button type="button" class="mt-btn" data-mt="cmp:on" title="화면을 좌우로 나눠 두 호기의 추세를 나란히 봅니다">⇆ 2분할 — 두 호기 비교</button></div>';
    const T = _mtCmpTails(), opt = v => T.map(t => `<option ${t === v ? 'selected' : ''}>${escHtml(t)}</option>`).join('');
    return `<div class="mt-cmpbar"><b>⇆ 2분할 비교</b><label>◀ 왼쪽 <select data-mtcmp="a">${opt(_mt.cmpPair[0])}</select></label><label>오른쪽 ▶ <select data-mtcmp="b">${opt(_mt.cmpPair[1])}</select></label>
      <span class="mt-dim">두 쪽은 같은 세로 눈금 · 고른 센서 · 항목 · 체제 · 기간도 함께 바뀝니다</span><span class="mt-sp"></span><button type="button" class="mt-btn" data-mt="cmp:off">✕ 2분할 끝내기</button></div>`;
  }
  function _mtCmpBody(b, F) {
    const pg = MT_PAGE[_mt.tab], T = _mtCmpTails(), has = t => mtTrendAll().some(x => x.tail === t);
    const A = T.includes(_mt.trTail) ? _mt.trTail : mtTl();
    if (!T.includes(_mt.cmpTail) || _mt.cmpTail === A) _mt.cmpTail = T.find(t => t !== A && has(t)) || T.find(t => t !== A) || A;
    _mt.trTail = A; _mt.cmpPair = [A, _mt.cmpTail];
    const side = (k, t) => `<div class="mt-cmp-p" data-side="${k}"><div class="mt-cmp-h">${k === 'a' ? '◀' : '▶'} <b>${escHtml(t)}</b></div>${_mtWithTail(t, () => pg.html(F))}</div>`;
    b.innerHTML = _mtCmpBarHtml() + `<div class="mt-cmp">${side('a', A)}${side('b', _mt.cmpTail)}</div>`;
    ['a', 'b'].forEach(k => b.querySelectorAll(`.mt-cmp-p[data-side="${k}"] [id]`).forEach(e => { e.id = k + '~' + e.id; }));
    _mtDraw();
  }
  function _mtCmpDraw(pg, F) {
    const b = document.getElementById('mt-body'); if (!b) return;
    _mt.cmpY = {};
    if (_mt.tab === 'tr') {   // 엔진 추세 — 칸마다 두 호기 값의 범위를 모은다
      const L = mtLim();
      _mt.cmpPair.forEach(t => _mtWithTail(t, () => { const { rows } = _mtTrSel(), bd = _mt.trBand;
        MT_TR.forEach(([k, , , f]) => rows.forEach(r => f(r, bd, L).forEach(x => { if (Number.isFinite(x)) { const y = _mt.cmpY[k] || (_mt.cmpY[k] = [x, x]); y[0] = Math.min(y[0], x); y[1] = Math.max(y[1], x); } }))); }));
    }
    try {
      ['a', 'b'].forEach((k, i) => {
        const pre = k + '~', els = [...b.querySelectorAll(`.mt-cmp-p[data-side="${k}"] [id]`)].filter(e => e.id.startsWith(pre));
        els.forEach(e => { e.id = e.id.slice(pre.length); });
        try { _mtWithTail(_mt.cmpPair[i], () => pg.draw(F)); } finally { els.forEach(e => { e.id = pre + e.id; }); }
      });
    } finally { _mt.cmpY = null; }
  }
  // (KUH-1CG 저장소) 비행마다 보는 탭 위에 고른 비행의 날짜 — 엔진 추세 · 기록 조회처럼 여러 비행을 모아 보는 탭에는 두지 않는다
  function _mtDayHtml(F) {
    const P = F.H.pts, t0 = P[0].t, t1 = P[P.length - 1].t, hm = t => new Date(t + 9 * 3600e3).toISOString().slice(11, 16);
    const day = F.day || new Date(t0 + 9 * 3600e3).toISOString().slice(0, 10), wd = '일월화수목금토'[new Date(day + 'T00:00:00Z').getUTCDay()];
    const same = _mt.F.filter(f => f.day === F.day && f.tail === F.tail), k = same.indexOf(F) + 1, min = Math.round((t1 - t0) / 60000);
    return `<div class="mt-fday">📅 <b>${escHtml(day)} (${wd})</b><span>${hm(t0)} ~ ${hm(t1)} KST · ${min}분</span><span>${escHtml(F.tail || '')}</span>${F.H.session != null ? `<span>세션 #${escHtml(String(F.H.session))}</span>` : ''}${same.length > 1 ? `<span class="mt-dim">이 날 열어 둔 비행 ${k}/${same.length}</span>` : ''}</div>`;
  }
  function _mtDraw() {
    const pg = MT_PAGE[_mt.tab], F = _mtF(); if (!pg || !pg.draw || !_mtWin.isOpen()) return;
    if (_mt.cmp && MT_CMP.has(_mt.tab) && _mt.cmpPair && document.querySelector('#mt-body .mt-cmp')) _mtCmpDraw(pg, F); else pg.draw(F);   // ⇆ 2분할(KUH-1CG 저장소)
  }
  function _mtDropHtml() {
    return `<div class="mt-drop" data-mt="open"><b>📂 HUMS 자료를 여세요</b>
      HUMS 폴더를 묶은 <b style="display:inline;font-size:inherit">zip</b>, 또는 <b style="display:inline;font-size:inherit">MFLIT.HSD</b>(+ INDEX.INX · IDENT.HSD)를 여기에 끌어 놓거나 눌러 고릅니다.<br>
      여러 비행(zip 여러 개)을 함께 고르면 모두 읽고, 한 MFLIT 에 비행이 여럿이면 나눠 읽습니다.<br>
      연도 · 날짜별 폴더에 모아 두었다면 <b style="display:inline;font-size:inherit">📁 폴더 열기</b>(또는 폴더를 끌어 놓기)로 그 아래 하위 폴더의 HUMS 까지 한 번에 읽습니다.</div>
    ${_mtDirOk() ? '<div style="text-align:center;margin-top:8px"><button type="button" class="mt-btn" data-mt="opendir">📁 HUMS 폴더 열기(하위 폴더까지)</button></div>' : ''}
    <div class="mt-grid" style="margin-top:12px">
      <div class="mt-card"><h3>⚠ 한계 · 초과</h3>엔진마다 TQ(MGB 연속 · 5분 출력 · 70kt) · 한 엔진 출력 · 두 엔진 합 · TOT(T45) · NG · NP · NR 넘은 구간을 초과 · 주의로 표시합니다. TQ1 · TQ2 분할 그래프 · 시동 최고 TOT · 정지 전 식힘 · 고출력 사용 시간.</div>
      <div class="mt-card"><h3>🎯 비행 품질</h3>착륙 · 제자리 진입마다 접근 안정(강하율 · 경사 · 속도 · 토크 변화 · 접지) 점수, 제자리마다 위치 · 고도 · 토크 흔들림 점수 — 교관 평가용.</div>
      <div class="mt-card"><h3>⛽ 연료</h3>지상 · 제자리 · 상승 · 순항 · 체공(저속) · 강하 구간마다 시간 · 엔진별 연료 · 평균 pph · lb/NM.</div>
      <div class="mt-card"><h3>🌀 진동</h3>주로터(1R · 4R · 블레이드 트랙) · 꼬리로터(1T) · 꼬리 구동축 행어 · IGB · TGB · MGB 기어 · 엔진 — 진동 센서 24개의 이 비행 값과 저장 비행 추세, 평소보다 튄 이상 진동(HUMS 폴더 zip 을 열면 함께 읽는다).</div>
      <div class="mt-card"><h3>📉 엔진 추세</h3>비행마다 같은 토크 띠의 TOT · NG · 연료 흐름 · 두 엔진 TOT 차 · 시동 값을 쌓아 여러 비행에 걸친 변화를 봅니다.</div>
    </div>
    <div class="mt-note">자료는 이 기기 안에서만 읽고 어디로도 보내지 않습니다. 연 비행은 저절로 이 기기 보관함(골라 둔 기록 폴더에도)에 호기 · 날짜별로 저장되고
      📉 엔진 추세에 들어갑니다 — 다음에 들어와도 📅 기록 조회에서 날짜로 찾아 다시 엽니다. 🖼 그림 저장은 지금 탭을 PNG 로 남깁니다(공유용).
      한계 숫자와 출처는 ⚙ 기준 탭에 있습니다 — 비행 품질 기준은 교범 값이 아닌 기본값이라 바꿀 수 있습니다.</div>`;
  }

  // ── 누름 ──
  function _mtClick(k, b) {
    if (k === 'open') { _mtPick('hums'); return; }
    if (k === 'opendir') { _mtPick('dir'); return; }
    if (k === 'save') { mtRecSave([_mtF()]); return; }
    if (k === 'saveall') { const ids = new Set(mtTrendAll().map(s => s.id)), tl = mtTl(); mtRecSave(_mt.F.filter(f => (!tl || f.tail === tl) && !ids.has(f.id))); return; }
    if (k === 'tl+') { const i = _mtWin.el().querySelector('[data-mtin="tl"]'); mtTlAdd(i && i.value); return; }
    if (k === 'tl-') { mtTlDel(b); return; }
    if (k === 'tl~') { const i = _mtWin.el().querySelector('[data-mtin="tl"]'); mtTlRen(i && i.value, b); return; }
    if (k === 'snap') { mtSnap(); return; }
    if (k === 'cmp:on' || k === 'cmp:off') { _mt.cmp = k === 'cmp:on'; _mtBody(); return; }   // ⇆ 2분할 비교(KUH-1CG 저장소)
    if (k === 'share') { mtSnapShare(); return; }
    const [a, v] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
    const F = _mtF();
    if (a === 'tab') { _mt.tab = v; _mtRender(); }
    else if (a === 'ac') { _mt.ac = v; _mt.trTail = mtTl(); _mtRender(); }
    else if (a === 'tl') mtTlGo(v);
    else if (a === 'fs') mtFont(v === '+' ? 1 : v === '-' ? -1 : 0);
    else if (a === 'hr') mtHrClick(v);
    else if (a === 'ln') { if (_mt.lanes.has(v)) { if (_mt.lanes.size > 1) _mt.lanes.delete(v); } else _mt.lanes.add(v); _mtBody(); }
    else if (a === 'z') { if (v === 'all') { _mt.win = null; _mtDraw(); } else if (v === 'in') _mtZoom(0.5); else if (v === 'out') _mtZoom(2); else _mtPan(v === 'l' ? -0.25 : 0.25); }
    else if (a === 'ev' && F) { const e = F.A.ev[+v]; if (e) _mtGo(F, e.a, e.b, e.pkI); }
    else if (a === 'ap' && F) { const o = F.A.appr[+v]; if (o) _mtGo(F, o.s, o.e, o.s); }
    else if (a === 'hv' && F) { _mt.hv = +v; _mtBody(); }
    else if (a === 'hvgo' && F) { const o = F.A.hov[+v]; if (o) _mtGo(F, o.a, o.b, o.a); }
    else if (a === 'hsgo' && F) mtHsGo(F, +v);
    else if (a === 'dbf' && F) mtDbfGo(F, v === 'ct' ? _mtIdx(F.H.pts, _mt.ct ?? _mtWinT(F)[0]) : +v);   // 🎬 그 순간 강평에서 — 80g-maint-train.js
    else if (a === 'tn' && F) mtTnClick(F, v);
    else if (a === 'evp') mtEvClick(v, b);
    else if (a === 'rp') mtRpClick(F, v);   // 🗂 보고 · 자료 — 80i-maint-data.js
    else if (a === 'csv' && F) _mtCsv(F);
    else if (a === 'tr') {
      if (v === 'exp') _mtExport();
      else if (v === 'clr') {
        if (Date.now() - _mt.clr > 4000) { _mt.clr = Date.now(); b.textContent = '정말 지울까요? 한 번 더 누르면 지웁니다'; b.classList.add('mt-warn'); return; }
        mtTrendClear(); _mt.clr = 0; _mtSay('엔진 추세를 이 화면에서 모두 지웠습니다 — 컴퓨터의 기록 파일은 그대로입니다(🔄 다시 읽기 · 📂 불러오기로 되살린다).'); _mtBody();
      }
    }
    else if (a === 'trdel') mtRecDel(v, b);
    else if (a === 'vb') mtVibPick(v);
    else if (a === 'vt') mtVtClick(v);
    else if (a === 'hl' || a === 'an' || a === 'ra') mtXClick(a, v, b);   // 🏥 · 🔬 · 🌀 — 80m · 80n · 80o   // 📊 진동 추세 — 80l-maint-vtr.js
    else if (a === 'rec') mtRecClick(v);
    else if (a === 'ar') mtArClick(v, b);
    else if (a === 'cf' && v === 'reset') { lsDel(MT_KEY_CFG); _mtReanalyze(); _mtSay('기준을 기본값으로 되돌리고 다시 분석했습니다.'); _mtBody(); }
  }
  function _mtInit(w) {
    w.tabIndex = -1; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', '정비 — HUMS 데이터 분석');
    w.addEventListener('keydown', e => { if (!window.gateLocked && e.key === 'Enter') mtKey(e); });   // 새 호기 칸 Enter — 잠금 덮개가 없을 때(덮개가 있으면 00-gate 가 mtKey 를 부르고 여기까지 오지 않는다)
    w.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.mtsel === 'f') { _mt.cur = +t.value; _mt.win = null; _mt.ct = null; _mt.hv = 0; _mtBody(); }
      else if (t.dataset.mtsel === 'tail') { _mt.trTail = t.value; _mtBody(); }
      else if (t.dataset.mtsel === 'band') { _mt.trBand = +t.value; _mtBody(); }
      else if (t.dataset.mtsel === 'vb') mtVibPick(t.value);
      else if (t.dataset.mtvt) mtVtSet(t.dataset.mtvt, t.value, t);
      else if (t.dataset.mtx) mtXSet(t.dataset.mtx, t.value, t);   // 🏥 · 🔬 · 🌀 고르기 — 80m
      else if (t.dataset.mtcmp) { if (t.dataset.mtcmp === 'a') _mt.trTail = t.value; else _mt.cmpTail = t.value; _mtBody(); }   // ⇆ 2분할 호기   // 📊 진동 추세 — 80l-maint-vtr.js
      else if (t.dataset.mthr) mtHrSet(t.dataset.mthr, t.value);
      else if (t.dataset.mtrtb) mtRtbSet(t.dataset.mtrtb, t.value);   // 🎯 트랙 · 밸런스 도우미 — 80d-maint-vib.js
      else if (t.dataset.mtev) mtEvSet(t.dataset.mtev, t.value);      // 🎓 평가 채점표 · 조종사 — 80g-maint-train.js
      else if (t.dataset.mtrp) mtRpSet(t.dataset.mtrp, t.value);      // 🗂 기간 요약 기체 — 80i-maint-data.js
      else if (t.dataset.mtcf) {
        const v = t.value.trim(), def = mtLimRows().find(r => r[0] === t.dataset.mtcf);
        mtCfgSet(t.dataset.mtcf, v === '' || !Number.isFinite(+v) || (def && +v === def[2]) ? null : +v);
        _mtReanalyze(); _mtSay(`기준을 바꿔 다시 분석했습니다 — ${def ? def[1] : t.dataset.mtcf} ${v === '' ? '기본값' : v}`); _mtBody();
      }
      mtBkSoon();   // 설정(누계 · 기준 · 평가 · RTB)이 바뀌었으면 기록 폴더의 HUMS_설정.json 에도 — 80i-maint-data.js
    });
    w.addEventListener('dragover', e => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); w.classList.add('mt-dragging'); } });
    w.addEventListener('dragleave', e => { if (e.target === w || !w.contains(e.relatedTarget)) w.classList.remove('mt-dragging'); });
    w.addEventListener('drop', e => { e.preventDefault(); w.classList.remove('mt-dragging');
      const D = humsDropFiles(e.dataTransfer); if (D) { D.then(f => _mtLoadDir(f)).catch(_swallow); return; }   // 폴더를 끌어 놓으면 하위 폴더까지
      const f = e.dataTransfer ? Array.from(e.dataTransfer.files || []) : []; if (f.length) _mtLoad(f, { ask: true }); });
    // 시계열 캔버스 — 끌어 구간 확대 · 눌러(또는 마우스를 올려) 커서
    w.addEventListener('pointerdown', e => {
      if (e.target.id !== 'mt-ts' || !_mtF()) return;
      const c = e.target, [x] = canvasPx(c, e); try { c.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }
      _mt.drag = { x0: x, x1: x, id: e.pointerId };
    });
    w.addEventListener('pointermove', e => {
      if (e.target.id !== 'mt-ts' || !_mtF()) return;
      const [x] = canvasPx(e.target, e);
      if (_mt.drag && _mt.drag.id === e.pointerId) _mt.drag.x1 = x;
      else if (e.pointerType === 'mouse') _mt.ct = _mtTsT(e.target, x);
      else return;
      _mtSoon();
    });
    const up = e => {
      const D = _mt.drag; if (!D || D.id !== e.pointerId) return; _mt.drag = null;
      const c = document.getElementById('mt-ts'); if (!c) return;
      const d = c.width / Math.max(1, c.clientWidth);
      if (Math.abs(D.x1 - D.x0) > 8 * d) { const a = _mtTsT(c, Math.min(D.x0, D.x1)), b = _mtTsT(c, Math.max(D.x0, D.x1)); if (b - a >= 10e3) _mt.win = [a, b]; }
      else _mt.ct = _mtTsT(c, D.x0);
      _mtDraw();
    };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  }
  function _mtSoon() { if (_mt.raf) return; _mt.raf = requestAnimationFrame(() => { _mt.raf = 0; _mtDraw(); }); }
  window.addEventListener('resize', () => { if (_mtWin.isOpen()) _mtSoon(); });

  // ── 글씨 크기(− 100% ＋) — 탭 · 본문 · 알림 줄을 CSS zoom 으로 70~200%(10% 씩) · 이 기기에 기억(mtFont) ──
  //   위 막대(기종 · 비행 고르기 · 이 단추)는 그대로 둔다 · 그래프는 그만큼 화소를 늘려 그린다(canvasFit k — 흐려지지 않게)
  const MT_FZ = [0.7, 2];
  function mtFont(step) {
    const z = step ? clamp(Math.round(_mt.fz * 10 + step) / 10, MT_FZ[0], MT_FZ[1]) : 1;
    if (z === _mt.fz) return z;
    const b = document.getElementById('mt-body'), y = b && b.scrollHeight > b.clientHeight ? b.scrollTop / b.scrollHeight : 0;
    _mt.fz = z; if (z === 1) lsDel('mtFont'); else lsSet('mtFont', String(z));
    _mtFzSet(); _mtDraw();
    if (b) b.scrollTop = y * b.scrollHeight;   // 보던 자리 그대로(비율)
    return z;
  }
  function _mtFzSet() {
    const w = _mtWin.el(); if (!w) return;
    w.style.setProperty('--mt-z', String(_mt.fz));
    const q = k => w.querySelector(`.mt-fs [data-mt="fs:${k}"]`), v = q(0), lo = q('-'), hi = q('+');
    if (v) v.textContent = Math.round(_mt.fz * 100) + '%';
    if (lo) lo.disabled = _mt.fz <= MT_FZ[0];
    if (hi) hi.disabled = _mt.fz >= MT_FZ[1];
  }

  // ── 시간 창(시계열) ──
  function _mtSpan(F) { const P = F.H.pts; return [P[0].t, P[P.length - 1].t]; }
  function _mtWinT(F) {
    const [A, B] = _mtSpan(F), w = _mt.win;
    if (!w || w[0] < A - 1 || w[1] > B + 1 || w[1] - w[0] < 10e3) _mt.win = [A, B];
    return _mt.win;
  }
  function _mtSet(s, e, F) { const [A, B] = _mtSpan(F); if (s < A) { e += A - s; s = A; } if (e > B) { s -= e - B; e = B; } _mt.win = [Math.max(A, s), Math.min(B, e)]; }
  function _mtZoom(k) { const F = _mtF(); if (!F) return; const [a, b] = _mtWinT(F), c = _mt.ct != null && _mt.ct >= a && _mt.ct <= b ? _mt.ct : (a + b) / 2, h = Math.max(15e3, (b - a) * k / 2); _mtSet(c - h, c + h, F); _mtDraw(); }
  function _mtPan(f) { const F = _mtF(); if (!F) return; const [a, b] = _mtWinT(F), d = (b - a) * f; _mtSet(a + d, b + d, F); _mtDraw(); }
  function _mtGo(F, a, b, c) { const P = F.H.pts; _mt.tab = 'ts'; _mt.win = null; _mtSet(P[a].t - 30e3, P[b].t + 30e3, F); _mt.ct = P[c].t; _mtRender(); }
  function _mtIdx(P, t) { let lo = 0, hi = P.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (P[m].t < t) lo = m + 1; else hi = m; } return lo; }
  const _mtPadL = 50, _mtPadR = 8;
  function _mtTsT(c, x) { const F = _mtF(), [a, b] = _mtWinT(F), d = c.width / Math.max(1, c.clientWidth), L = _mtPadL * d, R = c.width - _mtPadR * d; return a + clamp((x - L) / (R - L), 0, 1) * (b - a); }

  // ── 시계열 채널 ── s: [값(항목 이름 또는 함수), 색, 이름] · lim(L): [[값, 색]] · eng: 엔진 값이 있어야
  const _mtSplit = p => (p.x.tq1 || 0) - (p.x.tq2 || 0);
  const MT_LANES = [
    { k: 'tq', l: 'TQ %', s: [['tq1', MT_C1, 'TQ1'], ['tq2', MT_C2, 'TQ2']], lim: L => [[L.tqCont, '#ffd23a'], [L.tq5, '#ff5a4f']], eng: 1 },
    { k: 'tgt', l: 'TOT °C', s: [['tgt1', MT_C1, 'TOT1'], ['tgt2', MT_C2, 'TOT2']], lim: L => [[L.tgt1, '#ff5a4f']], eng: 1 },
    { k: 'ng', l: 'NG %', s: [['ng1', MT_C1, 'NG1'], ['ng2', MT_C2, 'NG2']], lim: L => [[L.ng1, '#ffd23a']], eng: 1 },
    { k: 'np', l: 'NP %', s: [['np1', MT_C1, 'NP1'], ['np2', MT_C2, 'NP2']], lim: L => [[L.np1, '#ffd23a']], eng: 1 },
    { k: 'nr', l: 'NR %', s: [['nr', '#3cff6a', 'NR']], lim: L => [[L.nrLo, '#ffd23a'], [L.nrHi, '#ffd23a']] },
    { k: 'split', l: 'TQ 분할 %', s: [[_mtSplit, '#e6e6e6', 'TQ1−TQ2']], lim: L => [[L.split, '#ffd23a'], [-L.split, '#ffd23a'], [0, '#3a4654']], eng: 1 },
    { k: 'ff', l: '연료 흐름 pph', s: [['ff1', MT_C1, 'FF1'], ['ff2', MT_C2, 'FF2']], eng: 1 },
    { k: 'ias', l: 'IAS · GS kt', s: [['ias', '#e6e6e6', 'IAS'], [p => _mtKt(p), '#7d8b99', 'GS']] },
    { k: 'alt', l: '고도 ft(GPS)', s: [[p => _mtFt(p), '#4fc3f7', 'ALT']] },
    { k: 'vs', l: '승강률 fpm', s: [['vs', '#c58bff', 'VS']], lim: () => [[0, '#3a4654']] },
    { k: 'att', l: '피치 · 경사 °', s: [['pit', '#ffb000', '피치'], ['bnk', '#4fc3f7', '경사']], lim: () => [[0, '#3a4654']] },
    { k: 'coll', l: '컬렉티브 %', s: [['coll', '#e6e6e6', 'COLL']], eng: 1 },
    // has: 그 칸이 있는 자료에서만(28b-hums.js 가 2026-12 에 더 읽은 칸 — T1 · 오일 · 연료량 · 전파 고도)
    { k: 'oat', l: '엔진 입구 T1 °C', s: [['t11', MT_C1, 'T1 1'], ['t12', MT_C2, 'T1 2']], has: 't11' },
    { k: 'oilp', l: '오일 압력 psi', s: [['op1', MT_C1, 'OIL P1'], ['op2', MT_C2, 'OIL P2']], eng: 1, has: 'op1' },
    { k: 'oilt', l: '오일 온도 °C', s: [['ot1', MT_C1, 'OIL T1'], ['ot2', MT_C2, 'OIL T2']], eng: 1, has: 'ot1' },
    { k: 'fq', l: '연료량 lb', s: [['fq', '#3cff6a', 'FUEL']], has: 'fq' },
    { k: 'ralt', l: '전파 고도 ft', s: [['ralt', '#4fc3f7', 'RA']], has: 'ralt' },
  ];
  const _mtVal = (p, f) => typeof f === 'function' ? f(p) : p.x[f];
  function _mtLine(g, P, i0, i1, f, X, Y) {
    g.beginPath(); let col = -1, mn = 0, mx = 0, on = false;
    const dense = i1 - i0 > 2 * Math.abs(X(P[i1].t) - X(P[i0].t));
    for (let i = i0; i <= i1; i++) {
      const v = _mtVal(P[i], f); if (!Number.isFinite(v)) continue;
      const x = X(P[i].t), y = Y(v);
      if (!dense) { if (on) g.lineTo(x, y); else g.moveTo(x, y); on = true; continue; }
      const cx = Math.round(x);
      if (cx !== col) { if (col >= 0) { g.lineTo(col, mn); g.lineTo(col, mx); } col = cx; mn = mx = y; if (!on) { g.moveTo(cx, y); on = true; } }
      else { mn = Math.min(mn, y); mx = Math.max(mx, y); }
    }
    if (dense && col >= 0) { g.lineTo(col, mn); g.lineTo(col, mx); }
    g.stroke();
  }
  function _mtTsLanes(F) { return MT_LANES.filter(l => (!l.eng || F.A.eng) && (!l.has || F.H.pts.some(p => Number.isFinite(p.x[l.has])))); }
  function _mtTsHtml(F) {
    const lanes = _mtTsLanes(F), on = lanes.filter(l => _mt.lanes.has(l.k)).length || 1;
    const h = Math.max(320, Math.min(1100, on * 92 + 40));
    return `<div class="mt-tools">${lanes.map(l => `<button type="button" class="mt-btn ${_mt.lanes.has(l.k) ? 'on' : ''}" data-mt="ln:${l.k}">${l.l}</button>`).join('')}</div>
    <div class="mt-tools"><button type="button" class="mt-btn" data-mt="z:in">＋ 확대</button><button type="button" class="mt-btn" data-mt="z:out">− 축소</button>
      <button type="button" class="mt-btn" data-mt="z:l">◀</button><button type="button" class="mt-btn" data-mt="z:r">▶</button><button type="button" class="mt-btn" data-mt="z:all">전체</button>
      <button type="button" class="mt-btn" data-mt="dbf:ct" title="커서(없으면 보이는 구간 처음) 시각을 강평에서 — 3D · PFD 다시 보기">🎬 커서 시각 강평에서</button>
      <span class="mt-dim"><span class="mt-sw" style="background:${MT_C1}"></span>1번 엔진 <span class="mt-sw" style="background:${MT_C2}"></span>2번 엔진 ·
      <span class="mt-sw" style="background:rgba(255,58,42,.5)"></span>초과 <span class="mt-sw" style="background:rgba(255,210,58,.45)"></span>주의 · 점선 = 한계</span></div>
    <canvas id="mt-ts" style="height:${h}px" aria-label="HUMS 시계열"></canvas>
    <div class="mt-read" id="mt-read"></div>
    <div class="mt-note">끌어서 구간 확대 · 눌러(마우스는 올려) 커서 · ←/→ 옮기기 · +/− 확대 · 위 띠 = 비행 구간(⛽ 연료 탭과 같은 색) · 고도는 GPS 고도(해면 위)입니다.</div>`;
  }
  function _mtTsDraw(F) {
    const c = document.getElementById('mt-ts'); if (!c || !F) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), P = F.H.pts, A = F.A, L = A.L, [t0, t1] = _mtWinT(F);
    const pl = _mtPadL * d, pr = W - _mtPadR * d, top = 14 * d, bot = H - 18 * d, X = t => pl + (t - t0) / (t1 - t0) * (pr - pl);
    const i0 = Math.max(0, _mtIdx(P, t0) - 1), i1 = Math.min(P.length - 1, _mtIdx(P, t1));
    const lanes = _mtTsLanes(F).filter(l => _mt.lanes.has(l.k)), lh = (bot - top) / Math.max(1, lanes.length);
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    // 비행 구간 띠
    const col = {}; MT_PH.forEach(([k, , cc]) => { col[k] = cc; });
    for (let i = i0; i < i1; i++) { const k = A.fuel.ph[i]; if (!k) continue; g.fillStyle = col[k]; g.fillRect(X(P[i].t), 2 * d, Math.max(1, X(P[i + 1].t) - X(P[i].t) + 0.5), 8 * d); }
    // 사건
    A.ev.forEach(e => { const a = P[e.a].t, b = P[e.b].t + 1000; if (b < t0 || a > t1) return;
      g.fillStyle = e.lv === 'exc' ? 'rgba(255,58,42,0.16)' : 'rgba(255,210,58,0.11)'; g.fillRect(X(a), top, Math.max(2 * d, X(b) - X(a)), bot - top);
      g.fillStyle = e.lv === 'exc' ? '#ff3a2a' : '#ffd23a'; g.fillRect(X(a), top - 3 * d, Math.max(2 * d, X(b) - X(a)), 3 * d); });
    g.font = `${11 * d}px sans-serif`; g.textBaseline = 'top';
    const step = Math.max(1, Math.floor((i1 - i0) / 1500));
    lanes.forEach((ln, li) => {
      const y0 = top + li * lh, y1 = y0 + lh - 4 * d, lim = ln.lim ? ln.lim(L) : [];
      let mn = Infinity, mx = -Infinity;
      for (let i = i0; i <= i1; i += step) ln.s.forEach(([f]) => { const v = _mtVal(P[i], f); if (Number.isFinite(v)) { mn = Math.min(mn, v); mx = Math.max(mx, v); } });
      lim.forEach(([v]) => { mn = Math.min(mn, v); mx = Math.max(mx, v); });
      if (!Number.isFinite(mn)) { mn = 0; mx = 1; }
      if (mx - mn < 1e-6) { mx += 1; mn -= 1; }
      const pad = (mx - mn) * 0.06; mn -= pad; mx += pad;
      const Y = v => y1 - (v - mn) / (mx - mn) * (y1 - y0 - 12 * d);
      g.strokeStyle = '#1d2a36'; g.lineWidth = d; g.beginPath(); g.moveTo(pl, y1 + 2 * d); g.lineTo(pr, y1 + 2 * d); g.stroke();
      g.setLineDash([5 * d, 4 * d]); lim.forEach(([v, cc]) => { g.strokeStyle = cc; g.beginPath(); g.moveTo(pl, Y(v)); g.lineTo(pr, Y(v)); g.stroke(); }); g.setLineDash([]);
      g.lineWidth = 1.4 * d; ln.s.forEach(([f, cc]) => { g.strokeStyle = cc; _mtLine(g, P, i0, i1, f, X, Y); });
      g.fillStyle = '#ffd9a8'; g.textAlign = 'left'; g.fillText(ln.l, pl + 4 * d, y0 + 1 * d);
      g.fillStyle = '#8fa6b6'; g.textAlign = 'right';
      const lab = v => Math.abs(mx - mn) >= 20 ? Math.round(v) : v.toFixed(1);
      g.fillText(lab(mx - pad), pl - 4 * d, y0 + 10 * d); g.fillText(lab(mn + pad), pl - 4 * d, y1 - 10 * d);
    });
    // 시간 눈금
    const span = (t1 - t0) / 1000, steps = [10, 30, 60, 120, 300, 600, 900, 1800, 3600], st = (steps.find(s => span / s <= 8) || 3600) * 1000;
    g.fillStyle = '#8fa6b6'; g.textAlign = 'center'; g.strokeStyle = 'rgba(143,166,182,0.15)'; g.lineWidth = d;
    for (let t = Math.ceil(t0 / st) * st; t <= t1; t += st) { const x = X(t); g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke(); g.fillText(_mtHms(F, t).slice(0, st >= 60e3 ? 5 : 8), x, bot + 3 * d); }
    // 끌어 고르는 구간 · 커서
    if (_mt.drag) { g.fillStyle = 'rgba(255,177,90,0.18)'; g.fillRect(Math.min(_mt.drag.x0, _mt.drag.x1), top, Math.abs(_mt.drag.x1 - _mt.drag.x0), bot - top); }
    const rd = document.getElementById('mt-read');
    if (_mt.ct != null && _mt.ct >= t0 && _mt.ct <= t1) {
      const x = X(_mt.ct); g.strokeStyle = '#ffffff'; g.setLineDash([3 * d, 3 * d]); g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke(); g.setLineDash([]);
      if (rd) rd.textContent = _mtReadTxt(F, _mtIdx(P, _mt.ct));
    } else if (rd) rd.textContent = `${_mtHms(F, t0)} ~ ${_mtHms(F, t1)} (${_mtMs((t1 - t0) / 1000)}) — 눌러 커서를 놓으면 그 시각 값이 여기에 나옵니다`;
  }
  function _mtReadTxt(F, i) {
    const p = F.H.pts[i], x = p.x, f = (v, k = 0) => _mtR(v, k), ph = (MT_PH.find(r => r[0] === F.A.fuel.ph[i]) || [, '엔진 정지'])[1];
    const ev = F.A.ev.filter(e => e.a <= i && e.b >= i).map(e => e.name);
    return `${_mtHms(F, p.t)} · ${ph}` + (F.A.eng ? ` · TQ ${f(x.tq1)}/${f(x.tq2)}% · TOT ${f(x.tgt1)}/${f(x.tgt2)}°C · NG ${f(x.ng1, 1)}/${f(x.ng2, 1)}% · NP ${f(x.np1)}/${f(x.np2)}% · FF ${f(x.ff1)}/${f(x.ff2)}pph` : '') +
      ` · NR ${f(x.nr, 1)}% · IAS ${f(x.ias)}kt · GS ${f(_mtKt(p))}kt · ALT ${f(_mtFt(p))}ft · VS ${f(x.vs)}fpm · 피치 ${f(x.pit, 1)}° · 경사 ${f(x.bnk, 1)}°` +
      (Number.isFinite(x.coll) ? ` · COLL ${f(x.coll)}%` : '') + (ev.length ? ` · ⚠ ${ev.join(' / ')}` : '');
  }

  // ── 항적(지도 없이 — 북쪽 위) ──
  function _mtTrkDraw(F, id = 'mt-trk') {
    const c = document.getElementById(id); if (!c || !F) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), P = F.H.pts, A = F.A, pad = 18 * d;
    let la0 = Infinity, la1 = -Infinity, lo0 = Infinity, lo1 = -Infinity; P.forEach(p => { la0 = Math.min(la0, p.lat); la1 = Math.max(la1, p.lat); lo0 = Math.min(lo0, p.lon); lo1 = Math.max(lo1, p.lon); });
    const lat = (la0 + la1) / 2, lon = (lo0 + lo1) / 2, [hN, hE] = llNEm(la0, lo0, la1, lo1), k = Math.min((W - 2 * pad) / Math.max(50, hE), (H - 2 * pad) / Math.max(50, hN));
    const xy = p => { const [n, e] = llNEm(lat, lon, p.lat, p.lon); return [W / 2 + e * k, H / 2 - n * k]; };
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    const col = {}; MT_PH.forEach(([kk, , cc]) => { col[kk] = cc; });
    g.lineWidth = 2 * d; g.lineJoin = 'round';
    let cur = null; g.beginPath();
    for (let i = 1; i < P.length; i++) {
      const cc = col[A.fuel.ph[i]] || '#3a4654';
      if (cc !== cur) { if (cur) g.stroke(); g.strokeStyle = cc; g.beginPath(); const [x, y] = xy(P[i - 1]); g.moveTo(x, y); cur = cc; }
      const [x, y] = xy(P[i]); g.lineTo(x, y);
    }
    if (cur) g.stroke();
    const mark = (i, cc, sh) => { const [x, y] = xy(P[i]); g.fillStyle = cc; g.strokeStyle = '#000'; g.lineWidth = d; g.beginPath();
      if (sh === 'x') { g.strokeStyle = cc; g.lineWidth = 2 * d; g.moveTo(x - 5 * d, y - 5 * d); g.lineTo(x + 5 * d, y + 5 * d); g.moveTo(x + 5 * d, y - 5 * d); g.lineTo(x - 5 * d, y + 5 * d); g.stroke(); return; }
      g.arc(x, y, (sh === 'big' ? 6 : 4) * d, 0, 7); g.fill(); g.stroke(); };
    F.H.hov.forEach(([a]) => mark(a, '#ffb000'));
    F.H.legs.forEach(([a, b]) => { mark(a, '#3cff6a', 'big'); if (b < P.length - 1) mark(b, '#ff7a59', 'big'); });
    A.ev.filter(e => e.lv === 'exc').forEach(e => mark(e.pkI, '#ff3a2a', 'x'));
    if (_mt.ct != null) mark(_mtIdx(P, _mt.ct), '#ffffff', 'big');
    // 축척 · 북
    const nm = [0.5, 1, 2, 5, 10, 20, 50].find(v => v * NM2M * k > W / 6) || 50, L = nm * NM2M * k;
    g.strokeStyle = '#cfe0ee'; g.lineWidth = 2 * d; g.beginPath(); g.moveTo(pad, H - pad); g.lineTo(pad + L, H - pad); g.stroke();
    g.fillStyle = '#cfe0ee'; g.font = `${11 * d}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(`${nm} NM`, pad, H - pad - 3 * d);
    g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('N ↑', W - 8 * d, 6 * d);
  }

  // ── 쪽마다: html(F) · draw(F) ──
  const MT_PAGE = {
    ar: { html: () => mtArHtml() },                               // 📅 기록 조회 — 80j-maint-store.js(이 기기에 날짜별로 저장한 비행)
    ov: { html: _mtOvHtml, draw: F => _mtTrkDraw(F) },
    ts: { html: _mtTsHtml, draw: _mtTsDraw },
    ex: { html: _mtExHtml, draw: _mtSpDraw },
    q: { html: _mtQHtml, draw: _mtHvDraw },
    fu: { html: _mtFuHtml },
    tr: { html: _mtTrHtml, draw: _mtTrDraw },
    vb: { html: F => mtVibHtml(F), draw: F => mtVibDraw(F) },
    vt: { html: () => mtVtHtml(), draw: () => mtVtDraw() },       // 📊 진동 추세 — 80l-maint-vtr.js(KUH-1CG 저장소 · 비행 없이 쌓인 진동 요약으로)   // 🌀 진동 — 80d-maint-vib.js(뒤에 읽힌다 — 부를 때 찾는다)
    hl: { html: () => mtHlHtml(), draw: () => mtHlDraw() },       // 🏥 기체 건강 — 80m-maint-health.js(분석 강화 ①~④)
    an: { html: () => mtAnHtml(), draw: () => mtAnDraw() },       // 🔬 계통 분석 — 80n-maint-ana.js(⑤~⑫ · ⑲ · ⑳)
    ra: { html: () => mtRaHtml(), draw: () => mtRaDraw() },       // 🌀 로터 · 구동계 — 80o-maint-rotor.js(⑬~⑱)
    hr: { html: F => mtHrHtml(F) },                               // ⏱ 비행시간 관리 — 80e-maint-hours.js
    hs: { html: F => mtHsHtml(F) },                               // 🩺 HUMS 상태 — 80h-maint-report.js
    ep: { html: F => mtEngHtml(F), draw: F => mtEngDraw(F) },     // 🔥 엔진 성능 — 80f-maint-eng.js
    tn: { html: F => mtTnHtml(F), draw: F => mtTnDraw(F) },       // 🛟 훈련 · 해상 — 80g-maint-train.js
    ev: { html: F => mtEvHtml(F), draw: F => mtEvDraw(F) },       // 🎓 평가 · 조종사 — 80g-maint-train.js(비행 없이도 조종사별 기록)
    rp: { html: F => mtRpHtml(F), draw: () => mtRpDraw() },       // 🗂 보고 · 자료 — 80i-maint-data.js(비행 없이도 기간 요약 · 백업)
    cf: { html: _mtCfHtml },
  };
  function _mtOvHtml(F) {
    const H = F.H, P = H.pts, A = F.A, air = H.air.filter(Boolean).length, nx = A.ev.filter(e => e.lv === 'exc').length, nc = A.ev.length - nx;
    const mx = f => P.reduce((m, p, i) => H.air[i] ? Math.max(m, f(p)) : m, 0);
    const avg = a => a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : null, ap = avg(A.appr.map(a => a.score)), hv = avg(A.hov.map(h => h.score));
    const top = A.ev.slice().sort((a, b) => (a.lv === b.lv ? a.t - b.t : a.lv === 'exc' ? -1 : 1)).slice(0, 10);
    const eRow = (l, f, u, lim) => `<tr><td>${l}</td>${[1, 2].map(n => { const v = f(n), bad = lim && lim(v); return `<td class="n ${bad ? 'mt-exc' : ''}">${v}${u}</td>`; }).join('')}</tr>`;
    const M = A.mx, L = A.L;
    return `<div class="mt-grid">
    <div class="mt-card"><h3>기록</h3><div class="mt-kv">
      <span>비행</span><b>${escHtml(F.name)}</b><span>파일</span><div>${escHtml(F.file)}</div>
      <span>기록</span><div>${_mtHms(F, P[0].t)} ~ ${_mtHms(F, P[P.length - 1].t)} (${_mtMs((P[P.length - 1].t - P[0].t) / 1000)})</div>
      <span>공중</span><div>${_mtMs(air)} · 이착륙 ${H.legs.length}번 · 제자리 ${H.hov.length}번</div>
      <span>최대</span><div>고도 ${Math.round(mx(_mtFt))}ft · IAS ${Math.round(mx(p => p.x.ias || 0))}kt · 경사 ${Math.round(mx(p => Math.abs(p.x.bnk || 0)))}°</div>
      ${H.hasClock ? '' : '<span>시각</span><div class="mt-cau">시작 기록이 없어 날짜는 파일 날짜입니다</div>'}
      <span>자료</span><div>${mtQualBadge(F)}</div></div></div>
    <div class="mt-card"><h3>판정</h3><div class="mt-kv">
      <span>초과</span><div class="mt-big ${nx ? 'mt-exc' : 'mt-ok'}">${nx}</div>
      <span>주의</span><div class="mt-big ${nc ? 'mt-cau' : 'mt-ok'}">${nc}</div>
      <span>접근 점수</span><div>${_mtScHtml(ap)} <span class="mt-dim">평균 · ${A.appr.length}번</span></div>
      <span>제자리 점수</span><div>${_mtScHtml(hv)} <span class="mt-dim">평균 · ${A.hov.length}번</span></div>
      <span>연료</span><div>${_mtR(A.fuel.tot.f1 + A.fuel.tot.f2)} lb <span class="mt-dim">(1번 ${_mtR(A.fuel.tot.f1)} · 2번 ${_mtR(A.fuel.tot.f2)})</span></div></div></div>
    ${A.eng ? `<div class="mt-card"><h3>엔진 최대 · 사용</h3><table><tr><th></th><th class="n">1번</th><th class="n">2번</th></tr>
      ${eRow('TQ', n => _mtR(M[n].tq), '%', v => +v > L.tqCont)}${eRow('TOT', n => _mtR(M[n].tgt), '°C', v => +v > L.tgt1)}
      ${eRow('NG', n => _mtR(M[n].ng, 1), '%', v => +v > L.ng1)}${eRow('NP', n => _mtR(M[n].np), '%', v => +v > L.np1)}${eRow('연료 흐름', n => _mtR(M[n].ff), ' pph')}
      ${eRow(`TQ ${L.use1}% 넘은 시간`, n => _mtMs(A.use[n].s1), '')}${eRow(`TQ ${L.use2}% 넘은 시간`, n => _mtMs(A.use[n].s2), '')}${eRow('엔진 운전(NG 60% 이상)', n => _mtMs(A.use[n].run), '')}
      </table></div>` : ''}
    <div class="mt-card wide"><h3>항적 <span class="mt-dim" style="font-weight:400">— 색은 비행 구간 · ● 녹 이륙 · 주황 착륙 · 노랑 제자리 · ✕ 초과</span></h3>
      <canvas id="mt-trk" style="height:300px" aria-label="항적"></canvas>
      <div class="mt-note">${MT_PH.map(([, n, cc]) => `<span class="mt-chip"><span class="mt-sw" style="background:${cc}"></span>${n}</span>`).join('')}</div></div>
    <div class="mt-card wide"><h3>주요 사건 ${A.ev.length > 10 ? `<span class="mt-dim" style="font-weight:400">— 10건(모두는 ⚠ 한계 · 초과)</span>` : ''}</h3>
      ${top.length ? _mtEvTable(F, top) : '<div class="mt-ok">한계를 넘은 구간이 없습니다.</div>'}</div>
  </div>`;
  }
  function _mtEvTable(F, list) {
    return `<div class="mt-scroll"><table><tr><th>수준</th><th>시각</th><th>내용</th><th class="n">지속</th><th class="n">최고</th><th>출처</th><th></th></tr>${list.map(e => {
      const i = F.A.ev.indexOf(e);
      return `<tr data-mt="ev:${i}" title="시계열에서 보기"><td>${_mtLvHtml(e.lv)}</td><td class="n">${_mtHms(F, F.H.pts[e.a].t)}</td><td>${escHtml(e.name)}</td>
      <td class="n">${_mtMs(e.dur)}</td><td class="n">${_mtR(e.pk, e.unit === '°C' ? 0 : 1)}${e.unit}</td><td class="mt-dim">${MT_SRC[e.src] || e.src}</td><td>${mtDbfBtn(e.a)}</td></tr>`;
    }).join('')}</table></div>`;
  }
  function _mtExHtml(F) {
    const A = F.A, L = A.L, S = A.split;
    const lim = mtLimRows().filter(r => r[0] !== 'h' && !MT_LIM_Q.has(r[0]));
    return `<div class="mt-grid">
    <div class="mt-card wide"><h3>사건 ${A.ev.length}건 <button type="button" class="mt-btn" data-mt="csv:1" style="float:right;padding:2px 8px;font-size:12px">⬇ CSV</button></h3>
      ${A.ev.length ? _mtEvTable(F, A.ev) : '<div class="mt-ok">한계를 넘은 구간이 없습니다.</div>'}
      <div class="mt-note">줄을 누르면 📈 시계열에서 그 구간을 엽니다 · 🎬 는 그 순간을 강평(3D · PFD 다시 보기)에서 엽니다. 초과 = 한계를 넘음 · 주의 = 시간 제한 출력 사용 · 시동 · 식힘 · 분할처럼 살펴볼 것.</div></div>
    ${A.eng ? `<div class="mt-card"><h3>TQ 분할(두 엔진 · 공중)</h3><div class="mt-kv">
      <span>평균 1번 − 2번</span><div>${_mtR(S.m, 1)}% <span class="mt-dim">σ ${_mtR(S.sd, 1)}</span></div>
      <span>가장 큰 차</span><div class="${Math.abs(S.max) > L.split ? 'mt-cau' : ''}">${_mtR(S.max, 1)}%</div>
      <span>${L.split}% 넘은 비율</span><div>${_mtR(S.over * 100, 1)}%</div>
      <span>${L.splitOei}% 넘음(FADEC)</span><div class="${S.oei ? 'mt-exc' : ''}">${S.oei}초</div>
      <span>토크 10% 당</span><div>${_mtR(S.slope, 2)}% <span class="mt-dim">(출력이 오를수록 벌어지나)</span></div>
      <span>TOT 차(1 − 2)</span><div>${_mtR(S.dTgt)}°C <span class="mt-dim">· NG 차 ${_mtR(S.dNg, 2)}%</span></div></div>
      <canvas id="mt-sp" style="height:260px;margin-top:8px" aria-label="TQ1 · TQ2 분포"></canvas>
      <div class="mt-note">점 = 1초(두 엔진 · 공중) · 대각선 = 같은 토크 · 노란 점선 ±${L.split}% · 빨간 점선 ±${L.splitOei}%(FADEC 한 엔진 TOT 확장)</div></div>
    <div class="mt-card"><h3>시동 · 정지</h3><div class="mt-scroll"><table class="mt-nw"><tr><th>엔진</th><th>시각</th><th class="n">NG 60% 까지</th><th class="n">최고 TOT</th><th></th></tr>
      ${A.starts.map(s => `<tr><td>${s.n}번 시동</td><td class="n">${_mtHms(F, F.H.pts[s.a].t)}</td><td class="n">${s.ok ? _mtR(s.t60) + '초' : '—'}</td>
        <td class="n">${_mtR(s.pk)}°C</td><td>${_mtLvHtml(!s.ok || s.pk > L.tgtSt ? (s.pk > L.tgtHsp ? 'exc' : 'cau') : 'ok')}</td></tr>`).join('')}
      ${A.shuts.map(s => `<tr><td>${s.n}번 정지</td><td class="n">${_mtHms(F, F.H.pts[s.i].t)}</td><td class="n" colspan="2">식힘 ${_mtR(s.cool)}초</td><td>${_mtLvHtml(s.ok ? 'ok' : 'cau')}</td></tr>`).join('')}
      </table></div><div class="mt-note">시동 = NG 15% → 60%(120초 안) · 최고 TOT 는 그 사이 · 주의 ${L.tgtSt}°C · 고온 시동 ${L.tgtHsp}°C. 정지 전 식힘 = 땅에서 NG 90% 아래로 돈 시간(${L.cool}초 기준).</div></div>` : ''}
    <div class="mt-card wide"><h3>적용한 한계 <span class="mt-dim" style="font-weight:400">— 바꾸려면 ⚙ 기준</span></h3><div class="mt-scroll"><table>
      <tr><th>항목</th><th class="n">값</th><th>출처</th></tr>${lim.map(r => `<tr><td>${r[1]}</td><td class="n">${L[r[0]]} ${r[3]}</td><td class="mt-dim">${r[4]}</td></tr>`).join('')}</table></div>
      <div class="mt-note">TQ 5분 출력: ${L.tqCont}% 를 넘어 ${L.tq5}% 까지는 ${L.tq5kt}kt 아래에서 ${L.tq5s / 60}분까지(주의) · 그보다 길거나 ${L.tq5kt}kt 이상이면 초과. 한 엔진: ${L.oeiCont}% 위 ${L.oei25}% 까지 ${L.oei25s}초.
        온도 · 고도에 따른 한계(MTA · TOT 표)는 여기서 보지 않습니다 — 외기(T1) · 기압(P0)으로 맞춘 엔진 마진은 🔥 엔진 성능 탭.</div></div>
  </div>`;
  }
  function _mtSpDraw(F) {
    const c = document.getElementById('mt-sp'); if (!c || !F || !F.A.eng) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), P = F.H.pts, L = F.A.L, I = F.A.split.idx, pad = 30 * d;
    let mx = 60; I.forEach(i => { mx = Math.max(mx, P[i].x.tq1 || 0, P[i].x.tq2 || 0); }); mx = Math.ceil(mx / 10) * 10 + 5;
    const sz = Math.min(W - 2 * pad, H - 2 * pad), ox = (W - sz) / 2, oy = H - pad, X = v => ox + v / mx * sz, Y = v => oy - v / mx * sz;
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#2a3a4a'; g.lineWidth = d; g.strokeRect(ox, oy - sz, sz, sz);
    g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
    for (let v = 0; v <= mx; v += 20) { g.fillText(v, X(v), oy + 3 * d); }
    g.textAlign = 'right'; g.textBaseline = 'middle'; for (let v = 0; v <= mx; v += 20) g.fillText(v, ox - 4 * d, Y(v));
    g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('TQ1 % →', ox + sz / 2, H - 1); g.save(); g.translate(10 * d, oy - sz / 2); g.rotate(-Math.PI / 2); g.fillText('TQ2 % →', 0, 0); g.restore();
    const ln = (o, cc, dash) => { g.strokeStyle = cc; g.setLineDash(dash ? [5 * d, 4 * d] : []); g.beginPath(); g.moveTo(X(Math.max(0, o)), Y(Math.max(0, -o))); g.lineTo(X(Math.min(mx, mx + o)), Y(Math.min(mx, mx - o))); g.stroke(); };
    ln(0, '#5a6a7a'); ln(L.split, '#ffd23a', 1); ln(-L.split, '#ffd23a', 1); ln(L.splitOei, '#ff5a4f', 1); ln(-L.splitOei, '#ff5a4f', 1); g.setLineDash([]);
    const st = Math.max(1, Math.floor(I.length / 4000));
    for (let k = 0; k < I.length; k += st) { const x = P[I[k]].x, o = Math.abs(x.tq1 - x.tq2); g.fillStyle = o > L.split ? 'rgba(255,210,58,0.8)' : 'rgba(79,195,247,0.45)'; g.fillRect(X(x.tq1) - d, Y(x.tq2) - d, 2.2 * d, 2.2 * d); }
  }
  function _mtQHtml(F) {
    const A = F.A, L = A.L, kind = { ldg: '착륙', hov: '제자리 진입' };
    const pen = o => Object.entries(o.pen).filter(([, v]) => v >= 0.5).map(([k, v]) => `<span class="mt-chip">${{ rod: '강하율', bank: '경사', ias: '속도', tq: '토크', tdRod: '접지 강하', tdKt: '접지 속도', pos: '위치', alt: '고도', att: '자세' }[k]} −${Math.round(v)}</span>`).join('') || '<span class="mt-dim">감점 없음</span>';
    const hv = A.hov[_mt.hv] || A.hov[0];
    return `<div class="mt-grid">
    <div class="mt-card wide"><h3>접근 ${A.appr.length}번</h3>${A.appr.length ? `<div class="mt-scroll"><table>
      <tr><th>#</th><th>종류</th><th>시작</th><th class="n">시간</th><th class="n">시작 높이</th><th class="n">시작 IAS</th><th class="n">최대 강하율</th><th class="n">최대 경사</th><th class="n">속도 다시 늘어남</th><th class="n">급한 토크</th><th class="n">접지</th><th class="n">점수</th><th>감점</th><th></th></tr>
      ${A.appr.map((o, k) => `<tr data-mt="ap:${k}" title="시계열에서 보기"><td>${k + 1}</td><td>${kind[o.kind]}</td><td class="n">${_mtHms(F, F.H.pts[o.s].t)}</td><td class="n">${_mtMs(o.dur)}</td>
        <td class="n">${_mtR(o.gateFt)}ft</td><td class="n">${_mtR(o.ias0)}kt</td><td class="n ${o.maxRod > L.rod ? 'mt-cau' : ''}">${_mtR(o.maxRod)}fpm${o.rodBad ? ` (${o.rodBad}초)` : ''}</td>
        <td class="n ${o.maxBank > L.bank ? 'mt-cau' : ''}">${_mtR(o.maxBank)}°</td><td class="n ${o.iasUp > L.iasUp ? 'mt-cau' : ''}">${_mtR(o.iasUp)}kt</td><td class="n">${o.dTqBad}초</td>
        <td class="n">${o.kind === 'ldg' ? `<span class="${o.tdRod > L.tdRod || o.tdKt > L.tdKt ? 'mt-cau' : ''}">${_mtR(o.tdRod)}fpm · ${_mtR(o.tdKt)}kt</span>` : '—'}</td><td class="n">${_mtScHtml(o.score)}</td><td>${pen(o)}</td><td>${mtDbfBtn(o.s)}</td></tr>`).join('')}</table></div>`
        : '<div class="mt-dim">앞으로 날다가 내려앉거나 제자리에 들어간 접근이 없습니다.</div>'}
      <div class="mt-note">접근 = 도착 높이(착륙 · 제자리) 위 ${L.gate}ft 아래이고 70kt 아래로 들어온 때부터 도착까지. 100점에서 — 강하율 ${L.rod}fpm 넘은 시간 · 넘은 양, 경사 ${L.bank}° 넘음, 속도가 ${L.iasUp}kt 넘게 다시 늘어남,
        토크가 1초에 ${L.dTq}% 넘게 바뀜, 접지(마지막 3초) 강하율 ${L.tdRod}fpm · 대지속도 ${L.tdKt}kt 넘음을 뺍니다. 기준은 교범 값이 아닌 기본값입니다(⚙ 기준).</div></div>
    <div class="mt-card wide"><h3>제자리 ${A.hov.length}번</h3>${A.hov.length ? `<div class="mt-scroll"><table>
      <tr><th>#</th><th>시작</th><th class="n">시간</th><th class="n">평균 고도</th><th class="n">위치 흔들림 95%</th><th class="n">가장 멀리</th><th class="n">흐름</th><th class="n">고도 σ</th><th class="n">토크(σ)</th><th class="n">피치 · 경사 σ</th><th class="n">점수</th><th>감점</th><th></th></tr>
      ${A.hov.map((o, k) => `<tr data-mt="hv:${k}" class="${o === hv ? 'sel' : ''}" title="아래 그림에서 보기"><td>${k + 1}</td><td class="n">${_mtHms(F, F.H.pts[o.a].t)}</td><td class="n">${_mtMs(o.dur)}</td><td class="n">${_mtR(o.alt)}ft</td>
        <td class="n ${o.r95 > L.hovR ? 'mt-cau' : ''}">${_mtR(o.r95, 1)}m</td><td class="n">${_mtR(o.rMax, 1)}m</td><td class="n">${_mtR(o.drift, 1)}kt</td><td class="n ${o.altSd > L.hovAlt ? 'mt-cau' : ''}">${_mtR(o.altSd, 1)}ft</td>
        <td class="n ${o.tqSd > L.hovTq ? 'mt-cau' : ''}">${_mtR(o.tq)}% (${_mtR(o.tqSd, 1)})</td><td class="n">${_mtR(o.pitSd, 1)}° · ${_mtR(o.bnkSd, 1)}°</td><td class="n">${_mtScHtml(o.score)}</td><td>${pen(o)}</td>
        <td class="mt-acts"><button type="button" class="mt-btn mt-mini" data-mt="hvgo:${k}" title="시계열에서 보기">📈</button>${mtDbfBtn(o.a)}</td></tr>`).join('')}</table></div>
      <canvas id="mt-hv" style="height:280px;margin-top:8px" aria-label="제자리 위치 흔들림"></canvas>` : '<div class="mt-dim">30초 넘는 제자리가 없습니다.</div>'}
      <div class="mt-note">제자리 = 공중 · 대지 10kt 아래 30초 넘게(앞 5초 · 뒤 3초는 뺀다). 위치는 GPS(땅 기준)라 움직이는 배 · 떠내려가는 사람 위나 천천히 옮겨 간 제자리는 앞뒤 10초 동안 옮겨 간 길에서 벗어난 만큼을 흔들림으로 봅니다 — 흐른 속도는 '흐름' 칸(점수에 넣지 않음).
        100점에서 위치 95% ${L.hovR}m · 고도 σ ${L.hovAlt}ft · 토크 σ ${L.hovTq}% · 경사 σ 2° 넘은 만큼 뺍니다.</div></div>
  </div>`;
  }
  function _mtHvDraw(F) {
    const c = document.getElementById('mt-hv'); if (!c || !F) return;
    const hv = F.A.hov[_mt.hv] || F.A.hov[0]; if (!hv) return;
    const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
    const { W, H, d } = fit, g = c.getContext('2d'), L = F.A.L, R = Math.max(3, hv.rMax * 1.15, L.hovR * 1.2), k = (Math.min(W, H) / 2 - 16 * d) / R, cx = W / 2, cy = H / 2;
    g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#1d2a36'; g.lineWidth = d; g.beginPath(); g.moveTo(cx - R * k, cy); g.lineTo(cx + R * k, cy); g.moveTo(cx, cy - R * k); g.lineTo(cx, cy + R * k); g.stroke();
    const ring = (r, cc, dash, lab) => { g.strokeStyle = cc; g.setLineDash(dash ? [5 * d, 4 * d] : []); g.beginPath(); g.arc(cx, cy, r * k, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = cc; g.font = `${10 * d}px sans-serif`; g.textAlign = 'left'; g.fillText(lab, cx + r * k * 0.72 + 3 * d, cy - r * k * 0.72); };
    ring(L.hovR, '#ffd23a', 1, `기준 ${L.hovR}m`); ring(hv.r95, MT_C1, 0, `95% ${hv.r95.toFixed(1)}m`);
    g.fillStyle = 'rgba(255,255,255,0.7)'; hv.ne.forEach(([n, e]) => g.fillRect(cx + e * k - d, cy - n * k - d, 2.2 * d, 2.2 * d));
    g.strokeStyle = 'rgba(255,177,90,0.5)'; g.beginPath(); hv.ne.forEach(([n, e], i) => (i ? g.lineTo : g.moveTo).call(g, cx + e * k, cy - n * k)); g.stroke();
    g.fillStyle = '#cfe0ee'; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText(`제자리 ${F.A.hov.indexOf(hv) + 1} · ${_mtHms(F, F.H.pts[hv.a].t)} · 북 ↑ · 반지름 ${R.toFixed(0)}m · 옮겨 간 길(흐름 ${hv.drift.toFixed(1)}kt)을 뺀 흔들림`, W - 6 * d, 6 * d);
  }
  function _mtFuHtml(F) {
    const A = F.A, Fu = A.fuel, T = Fu.tot, tf = T.f1 + T.f2, rows = MT_PH.filter(([k]) => Fu.F[k].s > 0);
    const bar = f => `<div class="mt-bar">${rows.map(([k, , cc]) => `<i style="width:${(f(Fu.F[k]) / Math.max(1e-9, rows.reduce((s, [kk]) => s + f(Fu.F[kk]), 0)) * 100).toFixed(2)}%;background:${cc}" title="${k}"></i>`).join('')}</div>`;
    return `<div class="mt-grid">
    <div class="mt-card wide"><h3>합계 — ${_mtR(tf, 1)} lb · ${_mtMs(T.s)} · 평균 ${_mtR(T.s ? tf / T.s * 3600 : NaN)} pph <span class="mt-dim" style="font-weight:400">(1번 ${_mtR(T.f1, 1)} · 2번 ${_mtR(T.f2, 1)} lb)</span></h3>
      <div class="mt-dim">시간</div>${bar(f => f.s)}<div class="mt-dim">연료</div>${bar(f => f.f1 + f.f2)}
      <div>${rows.map(([, n, cc]) => `<span class="mt-chip"><span class="mt-sw" style="background:${cc}"></span>${n}</span>`).join('')}</div></div>
    <div class="mt-card wide"><h3>구간별</h3><div class="mt-scroll"><table>
      <tr><th>구간</th><th class="n">시간</th><th class="n">연료 1번</th><th class="n">2번</th><th class="n">합</th><th class="n">pph 1번</th><th class="n">2번</th><th class="n">합</th><th class="n">평균 토크</th><th class="n">평균 IAS</th><th class="n">거리</th><th class="n">lb/NM</th></tr>
      ${rows.map(([k, n, cc]) => { const f = Fu.F[k], s = f.f1 + f.f2, h = f.s / 3600;
          return `<tr><td><span class="mt-sw" style="background:${cc}"></span>${n}</td><td class="n">${_mtMs(f.s)} <span class="mt-dim">${_mtR(f.s / T.s * 100)}%</span></td>
          <td class="n">${_mtR(f.f1, 1)}</td><td class="n">${_mtR(f.f2, 1)}</td><td class="n"><b>${_mtR(s, 1)}</b></td><td class="n">${_mtR(f.f1 / h)}</td><td class="n">${_mtR(f.f2 / h)}</td><td class="n">${_mtR(s / h)}</td>
          <td class="n">${_mtR(f.tq / f.s)}%</td><td class="n">${_mtR(f.ias / f.s)}kt</td><td class="n">${_mtR(f.nm, 1)}NM</td><td class="n">${k === 'crz' || k === 'loi' ? _mtR(f.nm > 0.5 ? s / f.nm : NaN, 1) : '—'}</td></tr>`; }).join('')}
      </table></div>
      <div class="mt-note">연료 = HUMS 연료 흐름(FF1 · FF2 pph)을 시간으로 쌓은 값입니다(탱크 연료량이 아님). 구간: 땅 = 엔진이 돌고 땅 · 제자리 = 공중 대지 10kt 아래 · 상승 · 강하 = 승강률 ±300fpm 넘음 ·
        순항 = IAS 80kt 이상 수평 · 체공 · 저속 = IAS 80kt 아래 수평(수색 · 저속 비행). lb/NM 은 대지 거리 기준(바람이 들어간다).</div></div>
    ${Fu.legs.length ? `<div class="mt-card"><h3>이륙 → 착륙마다</h3><table><tr><th>#</th><th>이륙</th><th class="n">시간</th><th class="n">연료</th><th class="n">평균</th></tr>
      ${Fu.legs.map((l, k) => `<tr><td>${k + 1}</td><td class="n">${_mtHms(F, F.H.pts[l.a].t)}</td><td class="n">${_mtMs(l.s)}</td><td class="n">${_mtR(l.f, 1)} lb</td><td class="n">${_mtR(l.s ? l.f / l.s * 3600 : NaN)} pph</td></tr>`).join('')}</table></div>` : ''}
    ${A.eng ? mtFfHtml(F) : ''}
  </div>`;
  }
  // ── 엔진 추세 ──
  function _mtTrSel() {
    const all = mtTrendAll(), tl = mtTl(), tails = [...new Set(all.map(s => s.tail).concat(tl ? [tl] : []))], F = _mtF();
    if (!tails.includes(_mt.trTail)) _mt.trTail = tl || (F && tails.includes(F.tail) ? F.tail : tails[tails.length - 1] || '');
    const rows = all.filter(s => s.tail === _mt.trTail), bands = [...new Set(rows.flatMap(r => (r.eng[0] ? Object.keys(r.eng[0].b) : []).map(Number)))].sort((a, b) => a - b);
    if (bands.length && !bands.includes(_mt.trBand)) _mt.trBand = bands.reduce((m, b) => rows.filter(r => r.eng[0] && r.eng[0].b[b]).length > rows.filter(r => r.eng[0] && r.eng[0].b[m]).length ? b : m, bands[0]);
    return { all, tails, rows, bands };
  }
  // [열쇠, 이름, 단위, (요약, 토크 띠, 한계) → 값 배열, 한계(📈 예측 — 80f-maint-eng.js mtPredTxt) L => [값, +1 커지면 나쁨 · −1 작아지면 나쁨]]
  const MT_TR = [
    ['tgtm', 'TOT 마진 — OAT 보정 · 기준 토크', '°C', (r, b, L) => mtPerfTr(r, 0, L), () => [0, -1]],
    ['ngm', 'NG 마진 — OAT 보정 · 기준 토크', '%', (r, b, L) => mtPerfTr(r, 1, L), () => [0, -1]],
    ['tgt', 'TOT(같은 토크 띠)', '°C', (r, b) => [r.eng[0]?.b[b]?.tgt, r.eng[1]?.b[b]?.tgt], L => [L.tgt1, 1]],
    ['dtgt', 'TOT 차 1번 − 2번(같은 토크 띠)', '°C', (r, b) => [r.dTgt?.[b]]],
    ['ng', 'NG(같은 토크 띠)', '%', (r, b) => [r.eng[0]?.b[b]?.ng, r.eng[1]?.b[b]?.ng], L => [L.ng1, 1]],
    ['ff', '연료 흐름(같은 토크 띠)', 'pph', (r, b) => [r.eng[0]?.b[b]?.ff, r.eng[1]?.b[b]?.ff]],
    ['ffr', '연료 흐름 — PERF 모델 대비', '%', r => r.ffr || [null, null]],
    ['oilp', '오일 압력(공중 가운데값)', 'psi', r => (r.oil ? r.oil.map(o => o && o.p) : [null, null])],
    ['oat', '외기(T1 · 앞으로 날 때 가운데값)', '°C', r => [r.pm?.oat]],
    ['stpk', '시동 최고 TOT', '°C', r => [r.eng[0]?.st?.pk, r.eng[1]?.st?.pk], L => [L.tgtSt, 1]],
    ['st60', '시동 — NG 60% 까지', '초', r => [r.eng[0]?.st?.t60, r.eng[1]?.st?.t60]],
    ['stlo', '시동 — 점화(TOT 100°C 오름)까지', '초', r => [r.eng[0]?.st?.lo, r.eng[1]?.st?.lo]],
    ['cool', '정지 전 식힘', '초', r => [r.eng[0]?.cool, r.eng[1]?.cool], L => [L.cool, -1]],
  ];
  function _mtTrHtml() {
    const { tails, rows, bands } = _mtTrSel(), b = _mt.trBand, day = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10), L = mtLim(), T = rows.map(r => r.t0);
    const stat = (v, u, lim) => { const s = mtTrendStat(v); return s.n < 2 ? '<span class="mt-dim">비행 2번부터</span>' :
      `마지막 ${_mtR(s.last, 1)}${u} · 앞 평균 ${_mtR(s.m, 1)} ± ${_mtR(s.sd, 1)} · 비행 10번마다 ${s.slope >= 0 ? '+' : ''}${_mtR(s.slope, 1)}${u}${s.flag ? ' · <b class="mt-exc">⚠ 2σ 밖</b>' : ''}${lim ? mtPredTxt(v, T, lim[0], lim[1], u) : ''}`; };
    return `${mtRecBar()}<div class="mt-tools">
      <label>기체 <select data-mtsel="tail">${tails.length ? tails.map(t => `<option ${t === _mt.trTail ? 'selected' : ''}>${escHtml(t)}</option>`).join('') : '<option>—</option>'}</select></label>
      <label>토크 띠 <select data-mtsel="band">${(bands.length ? bands : [b]).map(k => `<option value="${k}" ${k === b ? 'selected' : ''}>${k}~${k + 10}%</option>`).join('')}</select></label>
      <span class="mt-sp"></span>
      <button type="button" class="mt-btn" data-mt="tr:exp" title="저장한 비행 요약을 모두 파일 하나로(다른 기기로 옮길 때)">⬇ 모두 내보내기</button><button type="button" class="mt-btn" data-mt="tr:clr" title="이 화면의 추세만 지운다 — 컴퓨터의 기록 파일은 그대로">🗑 화면에서 지우기</button></div>
    ${rows.length ? `<div class="mt-grid">${MT_TR.map(([k, n, u, f, lf]) => { const v = rows.map(r => f(r, b, L)), lim = lf && lf(L);
          return `<div class="mt-card"><h3>${n}</h3><canvas id="mt-tr-${k}" style="height:170px"></canvas><div class="mt-note">${v[0].length > 1 ? `<span style="color:${MT_C1}">1번</span> ${stat(v.map(x => x[0]), u, lim)}<br><span style="color:${MT_C2}">2번</span> ${stat(v.map(x => x[1]), u, lim)}` : stat(v.map(x => x[0]), u, lim)}</div></div>`; }).join('')}
      ${mtStartQHtml(rows)}
      <div class="mt-card wide"><h3>저장된 비행 ${rows.length}개 — ${escHtml(_mt.trTail)}</h3><div class="mt-scroll"><table>
        <tr><th>날짜</th><th>세션</th><th class="n">공중</th><th class="n">초과 · 주의</th><th class="n">연료</th><th class="n">TOT 1 · 2(${b}%)</th><th class="n">TOT 차</th><th class="n">외기</th><th class="n">TOT 마진 1 · 2</th><th class="n">분할</th><th class="n">접근 · 제자리</th><th></th></tr>
        ${rows.slice().reverse().map(r => `<tr><td class="n">${day(r.t0)}</td><td>#${r.ses ?? ''}</td><td class="n">${_mtMs(r.airS)}</td><td class="n"><span class="${r.exc ? 'mt-exc' : ''}">${r.exc}</span> · <span class="${r.cau ? 'mt-cau' : ''}">${r.cau}</span></td>
          <td class="n">${_mtR(r.fuel)} lb</td><td class="n">${_mtR(r.eng[0]?.b[b]?.tgt)} · ${_mtR(r.eng[1]?.b[b]?.tgt)}</td><td class="n">${_mtR(r.dTgt?.[b])}</td><td class="n">${_mtR(r.pm?.oat, 1)}</td><td class="n">${mtPerfTr(r, 0, L).map(v => _mtR(v)).join(' · ')}</td><td class="n">${_mtR(r.split.m, 1)} ± ${_mtR(r.split.sd, 1)}</td>
          <td class="n">${r.appr ?? '—'} · ${r.hov ?? '—'}</td><td><button type="button" class="mt-btn" data-mt="trdel:${escHtml(r.id)}" style="padding:1px 6px;font-size:11px" title="이 비행 기록 지우기(두 번 누름 · 기록 폴더가 열려 있으면 그 파일도)">🗑</button></td></tr>`).join('')}
      </table></div></div></div>` : `<div class="mt-card">아직 기록한 비행이 없습니다 — HUMS 를 열면 비행마다 이 기기에 저절로 저장되고 여기 추세에 들어갑니다(📅 기록 조회에서 날짜별로 다시 엽니다).
      다른 기기에서 저장한 기록 파일은 📂 기록 파일 불러오기로 읽습니다.</div>`}
    <div class="mt-note">같은 토크 띠 = 두 엔진이 돌고 공중에서 로터 토크가 3초 동안 3% 안으로 고른 1초들의 가운데값 — 이 TOT · NG 는 외기에 따라 오르내립니다.
      외기(T1) · 기압(P0)으로 표준 대기 해면에 맞춘 'TOT · NG 마진(OAT 보정)'과 두 엔진이 함께 겪는 몫을 지운 'TOT 차(1번 − 2번)'가 엔진만의 변화(성능 저하 · 센서)를 가장 잘 보여 줍니다
      (마진은 🔥 엔진 성능 · ⚙ 기준 토크 — 예전에 저장한 비행에는 없습니다). ⚠ 2σ 밖 = 마지막 비행 값이 앞 비행들(4번 이상)의 평균 ± 2σ 밖.
      📈 예측 = 마지막 20번 비행에 맞춘 직선(점선)으로 ⚙ 한계까지 남은 비행 수(5번부터) — 날씨 · 임무에 따라 흔들리니 정비 판단은 교범 · 정비 기록으로 합니다.</div>`;
  }
  function _mtTrDraw() {
    const { rows } = _mtTrSel(), b = _mt.trBand, L = mtLim(), T = rows.map(r => r.t0); if (!rows.length) return;
    MT_TR.forEach(([k, , , f, lf]) => {
      const c = document.getElementById('mt-tr-' + k); if (!c) return;
      const fit = canvasFit(c, { k: _mt.fz }); if (!fit) return;
      const { W, H, d } = fit, g = c.getContext('2d'), V = rows.map(r => f(r, b, L)), S = V[0] ? V[0].length : 1, pl = 40 * d, pr = W - 8 * d, pt = 8 * d, pb = H - 16 * d, lim = lf && lf(L);
      let mn = Infinity, mx = -Infinity; V.forEach(v => v.forEach(x => { if (Number.isFinite(x)) { mn = Math.min(mn, x); mx = Math.max(mx, x); } }));
      g.fillStyle = '#0a1016'; g.fillRect(0, 0, W, H);
      if (!Number.isFinite(mn)) { g.fillStyle = '#8fa6b6'; g.font = `${11 * d}px sans-serif`; g.fillText('이 띠의 값이 없습니다', pl, H / 2); return; }
      const cy = _mt.cmpY && _mt.cmpY[k]; if (cy) { mn = Math.min(mn, cy[0]); mx = Math.max(mx, cy[1]); }   // ⇆ 2분할 — 두 호기 같은 눈금(KUH-1CG 저장소)
      if (mx - mn < 1) { mx += 1; mn -= 1; } const pad = (mx - mn) * 0.12; mn -= pad; mx += pad;
      const X = i => rows.length < 2 ? (pl + pr) / 2 : pl + i / (rows.length - 1) * (pr - pl), Y = v => pb - (v - mn) / (mx - mn) * (pb - pt);
      g.fillStyle = '#8fa6b6'; g.font = `${10 * d}px sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle';
      g.fillText(_mtR(mx - pad, 1), pl - 4 * d, Y(mx - pad)); g.fillText(_mtR(mn + pad, 1), pl - 4 * d, Y(mn + pad));
      g.textAlign = 'center'; g.textBaseline = 'top';
      const every = Math.max(1, Math.ceil(rows.length / 6)); rows.forEach((r, i) => { if (i % every === 0 || i === rows.length - 1) g.fillText(new Date(r.t0 + 9 * 3600e3).toISOString().slice(5, 10), X(i), pb + 3 * d); });
      for (let s = 0; s < S; s++) {
        const cc = S > 1 ? [MT_C1, MT_C2][s] : '#e6e6e6', st = mtTrendStat(V.map(v => v[s]));
        g.strokeStyle = cc; g.lineWidth = 1.5 * d; g.beginPath(); let on = false;
        V.forEach((v, i) => { const y = v[s]; if (!Number.isFinite(y)) { on = false; return; } if (on) g.lineTo(X(i), Y(y)); else g.moveTo(X(i), Y(y)); on = true; }); g.stroke();
        g.fillStyle = cc; V.forEach((v, i) => { if (Number.isFinite(v[s])) { g.beginPath(); g.arc(X(i), Y(v[s]), 2.5 * d, 0, 7); g.fill(); } });
        if (st.flag) { let i = V.length - 1; while (i >= 0 && !Number.isFinite(V[i][s])) i--; if (i >= 0) { g.strokeStyle = '#ff3a2a'; g.lineWidth = 2 * d; g.beginPath(); g.arc(X(i), Y(V[i][s]), 6 * d, 0, 7); g.stroke(); } }
        if (s === 0) mtMxMarks(g, T, X, pt, pb, d, _mt.trTail);   // 🔧 정비 기록(80m)
        const pr0 = lim && mtTrendPred(V.map(v => v[s]), T, lim[0], lim[1]);   // 📈 예측에 쓴 직선
        if (pr0 && pr0.ok) { g.strokeStyle = cc; g.globalAlpha = 0.7; g.setLineDash([5 * d, 4 * d]); g.lineWidth = d; g.beginPath(); g.moveTo(X(pr0.i0), Y(pr0.a + pr0.b * pr0.i0)); g.lineTo(X(pr0.i1), Y(pr0.a + pr0.b * pr0.i1)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      }
    });
  }
  function _mtExport() {
    const list = mtTrendAll(); if (!list.length) { _mtSay('내보낼 엔진 추세 기록이 없습니다.', true); return; }
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    appDownload(`HUMS-엔진추세-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}.json`, JSON.stringify({ kind: 'mt-trend', v: 1, list }, null, 1), 'application/json');
    _mtSay(`엔진 추세 ${list.length}개 비행 요약을 내보냈습니다(위치 · 원자료 없음).`);
  }
  function _mtCsv(F) {
    mtCsvDl(`${F.name.replace(/[^\w가-힣-]+/g, '_')}_사건.csv`, [['수준', '시각', '내용', '엔진', '지속(초)', '최고', '단위', '출처']]   // mtCsvDl — 80i-maint-data.js
      .concat(F.A.ev.map(e => [{ exc: '초과', cau: '주의' }[e.lv], _mtHms(F, F.H.pts[e.a].t), e.name, e.n || '', Math.round(e.dur), _mtR(e.pk, 1), e.unit, MT_SRC[e.src] || e.src])));
    _mtSay(`사건 ${F.A.ev.length}건을 CSV 로 내보냈습니다.`);
  }
  function _mtCfHtml() {
    const L = mtLim(), c = mtCfg();
    return `<div class="mt-card"><h3>기준 — 한계 · 점수 <button type="button" class="mt-btn" data-mt="cf:reset" style="float:right;padding:2px 8px;font-size:12px">기본값으로</button></h3>
    <div class="mt-scroll"><table><tr><th>항목</th><th class="n">값</th><th>단위</th><th>기본값 · 출처</th></tr>
    ${mtLimRows().map(r => r[0] === 'h' ? `<tr><th colspan="4" style="color:#ffd9a8;padding-top:10px">${r[1]}</th></tr>`
        : `<tr><td>${r[1]}</td><td class="n"><input type="number" step="any" data-mtcf="${r[0]}" value="${L[r[0]]}" class="${r[0] in c ? 'mt-chg' : ''}" aria-label="${escHtml(r[1])}"></td><td>${r[3]}</td><td class="mt-dim">${r[2]} · ${r[4]}</td></tr>`).join('')}
    </table></div>
    <div class="mt-note">바꾼 값은 이 기기에만 남고(주황 테두리), 바꾸면 열어 둔 비행을 모두 다시 분석합니다. 엔진 한계 기본값은 앱 안의 한 곳(교범 FLM MGB 표 · FADEC · PIP EXCEEDANCE)에서 가져옵니다 —
      NG · NP 한계는 교범에 수치가 없어 시뮬레이터 값이고, 비행 품질 기준은 교관 평가를 위한 기본값입니다. 부대 기준에 맞춰 고쳐 쓰세요.</div></div>`;
  }
  Object.assign(self, { MT_FLEET_KEY, mtFleet, mtTl, mtTlGo, mtTlAdd, mtTlDel, mtTlRen, MT_TABS, MT_C1, MT_C2, MT_NOF, _mt, _mtWin, mtShow, mtClose, mtKey, _mtSay, _mtF, _mtHms, _mtMs, _mtR, _mtLvHtml, _mtScHtml, _mtPick, _mtLoad, _mtLoadDir, _mtAdd, MT_FLIGHTS_MAX, _mtReanalyze, _mtRender, _mtBody, _mtClick, mtFont, _mtGo, _mtIdx, _mtWithTail, MT_LANES, _mtTsLanes, MT_PAGE, MT_TR });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
