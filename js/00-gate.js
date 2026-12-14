// ─────────────────────────────────────────────────────────────
// 00-gate.js — 시작 잠금(비밀번호)
//
// 앱을 열면 먼저 비밀번호를 묻는다(두 판 모두 — 판마다 비밀번호가 다르다). 맞으면 그 탭에서는 다시 묻지 않는다
// (sessionStorage — 새로고침해도 그대로, 앱을 새로 열면 다시 묻는다).
// 잠겨 있는 동안에는 화면을 덮고, 키보드·조이스틱이 뒤의 앱에 닿지 않게 한다.
//
// 비밀번호 글자는 코드에 두지 않고 SHA-256 값만 둔다. 다만 이것은 화면 앞에서 막는
// 잠금일 뿐 보안 장치가 아니다 — 정적 사이트라 파일을 직접 받아 보면 앱 코드는 보인다.
//
// 다른 앱 파일보다 먼저(덮개 바로 뒤에서) 불러야 한다 — 그래야 키보드를 먼저 붙잡는다.
// (앱에는 이와 다른 '화면 잠금'(#lock-overlay · 07-sim.js)이 따로 있다 — 이름을 gate 로 가른다)
// ─────────────────────────────────────────────────────────────
(function () {
  // 판마다 비밀번호가 다르다(js/00-edition.js — 이 파일보다 먼저 읽힌다): shinesong(full) · Flightsimulator(proc)
  //   판마다 둘 — 영문 자판으로 친 것 · 한글 자판으로 친 것(같은 글쇠를 누르면 한글이 된다) 어느 쪽이든 맞다
  const LOCK_HASH_FULL = ['8b3923f7aa11169b84db0436811860d348a5bd64000e93dfe6070ef72fd269d6', '3c81ff2f410a57b600e3ba0d2989c565f3e85f8046c5e89d1a3fc239d764a858'];
  const LOCK_HASH_PROC = ['fe5f103afb59882d3b0f38d61152a835729626559128e397cff9d09bfc25d92e', '2b174d5d1bdb8354315ab2eba7850a2a3ae7b8922e4dcc2f40c7a00bfaed1a30'];
  const LOCK_HASH = (typeof APP_EDITION !== 'undefined' && APP_EDITION === 'proc') ? LOCK_HASH_PROC : LOCK_HASH_FULL;
  const LOCK_KEY  = 'vfrUnlocked';

  // SHA-256(UTF-8) → 16진 문자열. 보안 맥락(https)이 아니어도 돌도록 직접 셈한다.
  function sha256Hex(str) {
    const bytes = new TextEncoder().encode(str);
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const len = bytes.length, total = ((len + 9 + 63) >> 6) << 6;
    const m = new Uint8Array(total);
    m.set(bytes); m[len] = 0x80;
    const bits = len * 8;
    m[total - 4] = bits >>> 24; m[total - 3] = bits >>> 16; m[total - 2] = bits >>> 8; m[total - 1] = bits;
    const w = new Uint32Array(64), ror = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < total; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  const el = id => document.getElementById(id);
  function setUnlocked() {
    window.gateLocked = false;
    document.body.classList.add('gate-open');
    try { sessionStorage.setItem(LOCK_KEY, '1'); } catch (e) { /* 저장소를 못 쓰면 이번만 연다 */ }
  }

  // ── 기종을 바꾸며 다시 불렀을 때의 넘겨주기(아래 pick) ── 주소의 h 가 이 브라우저 localStorage 의 표(2분 안)와 맞을 때만
  //   잠금을 풀고 고른 화면(start)으로 — 주소만으로는 비밀번호를 건너뛰지 못한다. 쓴 표와 주소의 표시(h · start · ac)는 바로 지운다
  try {
    const u = new URL(location.href), h = u.searchParams.get('h');
    if (h) {
      let raw = null; raw = lsJson('vfrHandoff', null);
      if (raw && raw.n === h && Date.now() - raw.t < 120000) {
        sessionStorage.setItem(LOCK_KEY, '1');
        const st = u.searchParams.get('start');
        if (st && /^(pc|cockpit|simple|sim)$/.test(st)) { sessionStorage.setItem('vfrStartMode', st); window.vfrStartMode = st; }
        sessionStorage.removeItem('vfrChooseAgain');
        if (typeof AC_TYPE !== 'undefined') setAircraftType(AC_TYPE, false);   // 고른 기종을 다음에도
      }
      lsDel('vfrHandoff');
      ['h', 'start', 'ac', 'choose'].forEach(q => u.searchParams.delete(q));
      history.replaceState(history.state, '', u.toString());
    }
  } catch (e) { /* 넘겨주기 없이 연다 */ }
  let ok = false, again = false;
  try { ok = sessionStorage.getItem(LOCK_KEY) === '1'; } catch (e) { ok = false; }
  // '⌂ 처음 화면' 단추(09-cdu.js goStartScreen)로 다시 불렀으면 — 비밀번호는 묻지 않고 화면 · 기종 고르기부터
  // (표시는 화면을 고를 때 지운다 — 고르기 전에 한 번 더 새로 불러도(서비스 워커 갱신 등) 처음 화면이 그대로 뜨게)
  // 표시는 sessionStorage 와 주소(?choose=1 — 09-cdu.js goStartScreen) 둘 중 하나만 있어도 된다(새로 고침 직전에 적은 sessionStorage 는
  // 브라우저가 미처 적지 못해 사라질 수 있다). 주소의 표시는 잠금이 이미 풀린(ok) 탭에서만 듣는다 — 비밀번호를 건너뛰게 하지 않는다
  const urlAgain = /[?&]choose=1(?:&|$)/.test(location.search);
  try { again = ok && (sessionStorage.getItem('vfrChooseAgain') === '1' || urlAgain); if (again) sessionStorage.setItem('vfrChooseAgain', '1'); } catch (e) { again = false; }
  window.gateLocked = !ok || again;
  // 맞나 — 글자 그대로(빈칸 · 대소문자도 정확히) · 다만 한글은 완성형(NFC)으로 맞춘다(맥 등은 같은 글자를 자모로 풀어 보낸다)
  window.lockCheck = pw => {
    let s = String(pw == null ? '' : pw);
    try { s = s.normalize('NFC'); } catch (e) { /* 그만 */ }
    return LOCK_HASH.includes(sha256Hex(s));
  };
  window.vfrSha256 = str => sha256Hex(String(str));
  window.lockHashes = () => LOCK_HASH.slice();          // 이 판의 비밀번호 해시(사본) — 검사가 평문 없이 판마다 다른지 본다   // 다른 접근 코드(공항 ALL 등)도 평문 없이 해시로 견준다
  if (ok && !again) { document.body.classList.add('gate-open'); return; }

  // 잠겨 있는 동안 키보드는 비밀번호 칸에만 — 뒤의 앱(단축키·트림 등)에 닿지 않게 붙잡는다
  const guard = e => {
    if (!window.gateLocked) return;
    const mw = el('mt-wrap');
    if (mw && mw.style.display === 'flex') {   // 🔧 MAINTENANCE(80b-maint-ui.js)가 떠 있으면 — 글쇠는 그 프로그램만 받는다(뒤의 시뮬 · 처음 화면 단추에는 닿지 않게)
      if (typeof mtKey === 'function') mtKey(e);
      e.stopImmediatePropagation(); return;
    }
    const pw = el('gate-pw');
    if (pw && (e.target === pw || e.target === el('gate-ok'))) return;
    if (e.target && e.target.classList && (e.target.classList.contains('gate-mode-btn') || e.target.classList.contains('gate-ac-btn') || e.target.classList.contains('gate-role-btn') || e.target.id === 'gate-maint')) return;   // 화면 고르기 · 쓰는 사람 · 🔧 MAINTENANCE 버튼(Enter·Tab)
    if (e.target && e.target.classList && e.target.classList.contains('gate-card')) {   // 기종 카드 — Enter · 빈칸(고르기) · Tab 만 카드에 · 다른 글쇠는 비밀번호 칸으로(뒤의 앱에는 닿지 않게)
      e.stopImmediatePropagation();
      if (e.type === 'keydown' && !['Enter', ' ', 'Tab', 'Shift'].includes(e.key) && pw) pw.focus();
      return;
    }
    const fw = el('fb-wrap');
    if (fw && fw.style.display === 'flex') {   // 💡 건의사항 창(73-feedback.js)이 떠 있으면 — 잠긴 채 그 창에 의견을 적는다(창 밖 글쇠는 막고 Esc 는 창을 닫는다)
      if (!fw.contains(e.target)) { e.stopImmediatePropagation(); if (e.type === 'keydown' && e.key === 'Escape' && typeof fbClose === 'function') fbClose(); }
      return;
    }
    e.stopImmediatePropagation();
    if (pw && e.type === 'keydown') pw.focus();
  };
  ['keydown', 'keyup', 'keypress'].forEach(k => window.addEventListener(k, guard, true));

  const form = el('gate-box'), pw = el('gate-pw'), msg = el('gate-msg');
  if (!form || !pw) { setUnlocked(); return; }      // 덮개가 없으면 막을 것도 없다
  // 기종(00-aircraft.js) — 지금 기종에 불을 켜 두고, 다른 기종을 고른 채 화면을 고르면 적어 두고 다시 불러온다(아래 pick)
  //   비밀번호 화면 아래 기종 카드(#gate-fleet)와 화면 고르기의 기종 단추(#gate-ac)가 같은 값을 쓴다 — 어느 쪽을 눌러도 둘 다 켜진다
  let ac = (typeof AC_TYPE !== 'undefined') ? AC_TYPE : null;
  if (ac === 'kuhm') ac = 'aw189';   // 예전 LOFT(흰수리 + 전탐석) — 이제 흰수리 창 위 탭 Vendor
  const acMark = () => form.querySelectorAll('.gate-ac-btn, .gate-card').forEach(b => {
    const on = b.dataset.ac === ac;
    b.classList.toggle('on', on);
    if (b.classList.contains('gate-card')) b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const acPick = b => b.addEventListener('click', () => { ac = b.dataset.ac; acMark(); });
  const acBtns = form.querySelectorAll('#gate-ac .gate-ac-btn');
  acBtns.forEach(acPick);
  // 기종 카드 — #gate-ac 단추마다 하나(이름은 그 단추에서 · 옆모습 그림 · 짧은 설명은 00-gate-art.js GATE_ART). 그림이 없는 기종은 이름만
  //   (escHtml(00-ui.js)은 아직 읽히지 않았다 — 글은 textContent 로만 넣는다 · 그림은 저장소 안의 고정 SVG 조각)
  const fleet = el('gate-fleet');
  if (fleet && acBtns.length) {
    const art = (typeof GATE_ART !== 'undefined') ? GATE_ART : {};
    const head = document.createElement('div'); head.className = 'gate-fleet-head';
    const one = acBtns.length === 1;   // KUH-1CG 저장소 — 흰수리 하나뿐
    const h1 = document.createElement('b'); h1.textContent = one ? 'HUMS 분석 · Cockpit Mode' : '지원 기종 ' + acBtns.length;
    const h2 = document.createElement('span'); h2.textContent = one ? '흰수리 정비 관리 — HUMS 자료 분석' : '미리 눌러 두면 들어간 뒤 그 기종이 골라져 있습니다';
    head.append(h1, h2);
    const row = document.createElement('div'); row.className = 'gate-fleet-row';
    acBtns.forEach(src => {
      const k = src.dataset.ac, a = art[k] || {};
      const c = document.createElement('button'); c.type = 'button'; c.className = 'gate-card'; c.dataset.ac = k;
      const tag = document.createElement('i'); tag.className = 'gate-card-tag'; tag.textContent = '선택'; tag.setAttribute('aria-hidden', 'true');
      c.appendChild(tag);
      if (a.svg && a.vb) c.insertAdjacentHTML('beforeend', '<svg viewBox="' + a.vb + '" preserveAspectRatio="xMidYMax meet" fill="currentColor" aria-hidden="true">' + a.svg + '</svg>');
      const nm = document.createElement('b'); nm.textContent = ((src.querySelector('b') || src).textContent || '').trim();
      const sub = document.createElement('span'); sub.textContent = a.sub || ((src.querySelector('span') || {}).textContent || '');
      c.append(nm, sub);
      acPick(c);
      row.appendChild(c);
    });
    fleet.append(head, row);
  }
  acMark();
  // 비밀번호가 맞으면 화면을 고른다(PC 모드 · Cockpit Mode · Simple · SIM) — 고른 뒤에 연다.
  // 고른 화면은 그 탭에 적어 두고(vfrStartMode), 앱이 뜬 뒤 그 화면으로 바로 들어간다(14-simmode.js).
  // 관리 20 — 쓰는 사람: 조종 훈련(기본) · 교관(들어가면 🎬 시나리오 창 — 30-scenario.js) · 정비(🔧 MAINTENANCE 를 맨 앞에) — 고른 것은 기억한다(gateRole)
  //   지난번 고른 화면(gateLastMode)에는 '지난번' 표시 · Enter 가 그 단추로
  const ROLE_HINT = { pilot: '기종과 화면을 고르면 바로 비행합니다', instr: '들어가면 🎬 시나리오 창(🚨 비상절차 · 세트로 시작)이 열립니다', maint: '🔧 MAINTENANCE — HUMS 자료 분석(비행과 따로) · 비행 화면은 아래에' };
  let role = 'pilot';
  const roleSet = r => {
    role = ROLE_HINT[r] ? r : 'pilot';
    const box = el('gate-mode'); if (!box) return;
    Object.keys(ROLE_HINT).forEach(k => box.classList.toggle('role-' + k, k === role));
    form.querySelectorAll('.gate-role-btn').forEach(b => { const on = b.dataset.role === role; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    const h = el('gate-role-hint'); if (h) h.textContent = ROLE_HINT[role];
  };
  const chooseMode = () => {
    form.classList.add('choose');
    roleSet(lsGet('gateRole', 'pilot'));
    form.querySelectorAll('.gate-role-btn').forEach(b => b.addEventListener('click', () => { roleSet(b.dataset.role); lsSet('gateRole', role); }));
    const last = lsGet('gateLastMode', null);
    form.querySelectorAll('.gate-mode-btn').forEach(b => b.classList.toggle('last', b.dataset.mode === last));
    // 기종은 위(ac · acMark)에서 — 비밀번호 화면의 카드로 미리 고른 기종이 켜져 있다
    // (다른 기종을 고른 채 화면을 고르면 잠금은 풀린 채 · 고른 화면도 sessionStorage 에 있어 다시 묻지 않는다)
    acMark();
    const pick = mode => {
      // 화면을 새로 고르면 지난번 TEAM WORK 방(teamAuto — 70-team.js)으로 저절로 들어가지 않는다(방은 🧰 도구 → 👥 TEAM WORK 에서)
      try { sessionStorage.removeItem('teamAuto'); } catch (e) { /* 그만 */ }
      try { sessionStorage.setItem('vfrStartMode', mode); sessionStorage.removeItem('vfrChooseAgain'); sessionStorage.setItem('vfrRole', role); } catch (e) { /* 이번만 */ }
      lsSet('gateLastMode', mode);
      // 주소의 처음 화면 표시(?choose=1)도 거둔다 — 그대로 두면 다음 새로고침에 또 처음 화면이 뜬다
      try { if (/[?&]choose=1(?:&|$)/.test(location.search)) { const u = new URL(location.href); u.searchParams.delete('choose'); history.replaceState(history.state, '', u.toString()); } } catch (e) { /* 그만 */ }
      window.vfrStartMode = mode;
      if (mode !== 'pc' && typeof bootCover === 'function') bootCover(true);   // 고른 화면으로 넘어가는 동안 PC 화면이 비치지 않게(14b-simgnd.js 가 걷는다)
      setUnlocked();
      if (ac && typeof AC_TYPE !== 'undefined' && ac !== AC_TYPE) {
        // 다시 불러온 페이지에 고른 화면 · 잠금 풀림을 확실히 넘긴다(위 넘겨주기 — 표는 이 브라우저 localStorage 에만)
        const n = Math.random().toString(36).slice(2, 12);
        lsSetJson('vfrHandoff', { n, t: Date.now() });
        setAircraftType(ac, true, { h: n, start: mode });
      }
    };
    form.querySelectorAll('.gate-mode-btn').forEach(b => b.addEventListener('click', () => pick(b.dataset.mode)));
    const first = (role === 'maint' && el('gate-maint')) || form.querySelector('.gate-mode-btn.last') || el('gate-mode-cockpit') || el('gate-mode-pc');
    try { if (first) first.focus(); } catch (e) { /* 누르면 된다 */ }   // 기본 — 정비면 🔧 MAINTENANCE · 아니면 지난번 화면 · 처음이면 Cockpit Mode(Enter)
  };
  // 처음 화면 단추로 다시 왔으면 비밀번호는 묻지 않는다(이미 넣었다) — 곧바로 화면 · 기종 고르기
  if (again) {
    form.addEventListener('submit', e => e.preventDefault());
    if (el('gate-mode')) chooseMode(); else setUnlocked();
    return;
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (form.classList.contains('choose')) return;
    if (window.lockCheck(pw.value)) {
      pw.value = '';
      if (el('gate-mode')) chooseMode(); else setUnlocked();
      return;
    }
    if (msg) msg.textContent = '비밀번호가 맞지 않습니다';
    form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    pw.value = ''; pw.focus();
  });
  try { pw.focus(); } catch (e) { /* 포커스를 못 잡아도 누르면 된다 */ }
})();
