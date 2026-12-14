'use strict';
// ══════════════════════════════════════════════════════
// 40-crew.js — 함께 나는 사람들
//   ① 가상 부조종사(PM · Pilot Monitoring) — 표준 콜아웃 · 편차 경고 · 체크리스트 읽기와 응답(CRM)
//   (예전 ② 협동 구조 자산(함정 · 고속단정 AI)은 없앴다 · ③ 두 대 협동 비행 — 다른 기기와 같은 하늘을 나는 일은
//    👥 TEAM WORK 🌐 같은 하늘(70-team.js ⑥) 하나로 모았다)
// ══════════════════════════════════════════════════════
const _cN = (f, d = 0) => { try { const v = f(); return Number.isFinite(v) ? v : d; } catch (e) { return d; } };
function _cNote(txt, kind = '') { try { fdrNote(txt, kind); } catch (e) { _swallow(e); } }
function _cToast(txt, kind = '', ms = 3500) { uiToast(txt, kind, ms); }
function _cSay(txt) { try { speak(txt); } catch (e) { _swallow(e); } }
// 한국어로 읽기(체크리스트 항목) — 한국어 목소리가 있으면 그것으로
function _cSayKo(txt) { return appSpeak(txt, { lang: 'ko-KR', rate: 1.05 }); }

// ── ① 가상 부조종사(PM) ──
//   콜아웃(한 번씩): 이륙 뒤 'Positive climb'(승강 +300fpm · 전파고도 20ft 위) · 'Airspeed alive'(30kt) · 'V Y'(기종 Vy)
//   편차(비행 중 · 10초에 한 번): 'Bank angle'(30° 넘음) · 'Sink rate'(전파고도 1,000ft 아래에서 −1,000fpm 보다 빠름)
//     'Torque'(연속 한계 넘음) · 'Rotor low / high'(NR 95% 아래 · 105% 위) · 'Speed'(VNE −5kt 넘음)
//   경고 뒤 5초가 지나도 그대로면 한 번 더 부르고 강평에 '반응 없음'으로 남긴다(CRM 평가)
//   체크리스트: CDU 체크리스트(정상 · 특수 · 비상)를 PM 이 한 항목씩 읽고(한국어) 조종사가 '확인'(단추 · 음성)으로 답한다.
//     콘솔로 확인할 수 있는 항목(32-callout.js clAutoState)이 아직 맞지 않으면 PM 이 "확인 필요 — 지금 …" 하고 한 번 막는다
const pm = Object.assign({ on: false, voice: true }, (() => { try { return lsJson('pmCfg', null) || {}; } catch (e) { return {}; } })(),
  { air: null, phase: '', once: {}, devT: {}, dev: {}, log: [], cl: null, rec: null });
function _pmSave() { lsSetJson('pmCfg', { on: pm.on, voice: pm.voice }); }
function _pmAir() { try { return typeof sndOnGround === 'function' ? !sndOnGround() : S.alt > 5; } catch (e) { return true; } }
function _pmRa() { return _cN(() => radarAltFt(), S.alt || 0); }
function _pmVy() { try { if (typeof perfVy === 'function') { const v = perfVy(); if (v > 30) return v; } } catch (e) { _swallow(e); } try { return acB206() ? 60 : 80; } catch (e) { return 70; } }
function _pmVne() { return _cN(() => simVne(), 160); }
function _pmNr() { return _cN(() => engParams().nr, 100); }
function pmCall(key, txt, kind = '') {
  pm.log.unshift({ t: Date.now(), txt, kind }); if (pm.log.length > 30) pm.log.pop();
  _cSay(txt); _cNote(`PM — ${txt}`, kind);
  try { const el = document.getElementById('pm-last'); if (el) el.textContent = txt; } catch (e) { _swallow(e); }
  _pmRender();
}
function pmStep(dt) {
  if (!pm.on || !S.running) return;
  const air = _pmAir(), ra = _pmRa(), vs = S.vs || 0, spd = S.spd || 0, now = performance.now();
  if (pm.air === null) pm.air = air;
  if (air && !pm.air) { pm.phase = 'TO'; pm.once = {}; }                  // 떴다
  if (!air && pm.air) { pm.phase = ''; pm.dev = {}; }                     // 내려앉았다
  pm.air = air;
  const once = (k, cond, txt) => { if (cond && !pm.once[k]) { pm.once[k] = true; pmCall(k, txt); } };
  if (pm.phase === 'TO') {
    once('pos', vs > 300 && ra > 20, 'Positive climb');
    once('alive', spd >= 30, 'Airspeed alive');
    once('vy', spd >= _pmVy() - 1, 'V Y');
    if (pm.once.vy && ra > 500) pm.phase = 'CRZ';
  }
  if (!air) return;
  let tq = 0; try { tq = tqShown(); } catch (e) { tq = 0; }
  const nr = _pmNr();
  const dev = {
    bank: [Math.abs(S.bnk || 0) > 30, 'Bank angle'],
    sink: [ra < 1000 && vs < -1000, 'Sink rate'],
    tq: [tq > _cN(() => tqLimitCont(), 100) + 0.5, 'Torque'],
    nrLo: [nr < 95 && nr > 10, 'Rotor low'],
    nrHi: [nr > 105, 'Rotor high'],
    vne: [spd > _pmVne() - 5, 'Speed'],
  };
  for (const [k, [bad, txt]] of Object.entries(dev)) {
    const d = pm.dev[k];
    if (!bad) { if (d) delete pm.dev[k]; continue; }
    if (!d) { if (now - (pm.devT[k] || -1e9) > 10000) { pm.devT[k] = now; pm.dev[k] = { t: now, again: false }; pmCall(k, txt, 'warn'); } continue; }
    if (!d.again && now - d.t > 5000) { d.again = true; pmCall(k, `${txt}, ${txt}`, 'err'); _cNote(`PM 경고에 반응 없음(5초) — ${txt}`, 'err'); }
  }
}
// 체크리스트 — 항목이 있는 것을 모두 모은다(정상 · 특수 · 비상)
function pmChecklists() {
  const out = [];
  try {
    const walk = (n, path) => { if (!n) return; if (Array.isArray(n.items) && n.items.length) out.push({ name: path.concat(n.name).join(' › '), items: n.items.slice() }); (n.children || []).forEach(c => walk(c, n.name && n.name !== 'CHECK LIST' ? path.concat(n.name) : path)); };
    if (typeof cduChecklistRoot === 'function') walk(cduChecklistRoot(), []);
  } catch (e) { _swallow(e); }
  return out;
}
function _pmChallenge(item) { const m = String(item).match(/^(.+?)\s*[–-]\s*(.+)$/); return m ? { ch: m[1].trim(), resp: m[2].trim() } : { ch: String(item), resp: '' }; }
function pmClStart(i) {
  const L = pmChecklists(), c = L[i]; if (!c) return false;
  pm.cl = { name: c.name, items: c.items, i: 0, t0: Date.now(), blocked: -1, miss: [] };
  _cNote(`PM 체크리스트 시작 — ${c.name}`);
  _pmClRead(); _pmRender(); return true;
}
function _pmClRead() {
  const c = pm.cl; if (!c) return;
  const it = c.items[c.i]; if (it === undefined) return pmClEnd();
  if (/^›/.test(it)) { c.i++; return _pmClRead(); }                       // '› 계속 시현 시' 같은 조건 줄은 읽기만 건너뛴다
  const { ch } = _pmChallenge(it);
  _cSayKo(ch);
  _pmListen();
}
// 조종사의 답 — ok(확인) · 콘솔로 볼 수 있는 항목이 아직 다르면 한 번 막는다
function pmClAnswer() {
  const c = pm.cl; if (!c) return false;
  const it = c.items[c.i];
  let st = null; try { st = clAutoState(it); } catch (e) { st = null; }
  if (st && !st.ok && c.blocked !== c.i) { c.blocked = c.i; _cSayKo(`확인 필요, 지금 ${st.now}`); _cToast(`PM — 확인 필요: ${it} (지금 ${st.now})`, 'warn'); c.miss.push(it); _pmRender(); _pmListen(); return false; }
  c.i++; _pmRender();
  if (c.i >= c.items.length) { pmClEnd(); return true; }
  setTimeout(_pmClRead, 300); return true;
}
function pmClEnd(stop) {
  const c = pm.cl; if (!c) return;
  _pmListenStop(); pm.cl = null;
  const sec = Math.round((Date.now() - c.t0) / 1000);
  if (stop) { _cNote(`PM 체크리스트 멈춤 — ${c.name}`); }
  else { _cSayKo(`${c.name.split(' › ').pop()} 체크리스트 완료`); _cNote(`PM 체크리스트 완료 — ${c.name} · ${sec}초${c.miss.length ? ` · 다시 확인 ${c.miss.length}` : ''}`, c.miss.length ? 'warn' : ''); }
  pm.lastCl = { name: c.name, sec, miss: c.miss.slice(), done: !stop };
  _pmRender();
}
// 음성으로 답하기(되는 브라우저) — '확인 · 체크 · 완료 · 셋 · 온 · 오프' 또는 그 항목의 값
function _pmListen() {
  _pmListenStop();
  if (!appCanListen() || !pm.voice || !pm.cl) return;
  const want = (_pmChallenge(pm.cl.items[pm.cl.i] || '').resp || '').toLowerCase().split(/[\s/,()]+/).filter(w => w.length > 1);
  const onResult = e => { const heard = Array.from(e.results).map(x => x[0].transcript).join(' ').toLowerCase(); if (/확인|체크|완료|셋|세트|온|오프|check|set|on|off|confirmed/.test(heard) || want.some(w => heard.includes(w))) pmClAnswer(); };
  setTimeout(() => { pm.rec = appListen({ lang: 'ko-KR', onResult }); }, 1200);   // PM 이 읽는 동안은 듣지 않는다
}
function _pmListenStop() { try { if (pm.rec) pm.rec.abort(); } catch (e) { _swallow(e); } pm.rec = null; }
let _pmLast = 0;
setInterval(() => { const now = performance.now(), dt = Math.min(1, (now - (_pmLast || now)) / 1000); _pmLast = now; try { pmStep(dt); } catch (e) { _swallow(e); } }, 500);
const _pmWin = appModal('pm-wrap', {
  cls: 'diag-like crew-wrap', attr: 'pm',
  onClick(val) {
    const [k, v] = val.split(':');
    if (k === 'on') { pm.on = v === '1'; pm.air = null; pm.once = {}; pm.dev = {}; _pmSave(); _cToast(pm.on ? '👨‍✈️ 가상 부조종사가 함께 탑니다 — 콜아웃 · 편차 경고' : '가상 부조종사 내림'); }
    else if (k === 'voice') { pm.voice = v === '1'; _pmSave(); }
    else if (k === 'cl') pmClStart(+v);
    else if (k === 'ok') pmClAnswer();
    else if (k === 'stop') pmClEnd(true);
    else if (k === 'again' && pm.cl) _pmClRead();
    _pmRender();
  },
  onOpen: () => _pmRender(),
});
function toggleCrewPm() { _pmWin.toggle(); }
function _pmRender() {
  const w = document.getElementById('pm-wrap'); if (!w || w.style.display !== 'flex') return;
  const row = (a, b) => `<div class="set-row"><span>${a}</span><div>${b}</div></div>`;
  const tg = (k, val) => `<button class="sim-btn ${val ? 'on' : ''}" data-pm="${k}:1">켬</button><button class="sim-btn ${!val ? 'on' : ''}" data-pm="${k}:0">끔</button>`;
  const c = pm.cl;
  let clHtml;
  if (c) {
    const it = c.items[c.i] || '', p = _pmChallenge(it);
    clHtml = `<div class="pm-cl"><div class="pm-cl-h">${escHtml(c.name)} — ${c.i + 1}/${c.items.length}</div>
      <div class="pm-cl-it"><b>${escHtml(p.ch)}</b>${p.resp ? ` — <i>${escHtml(p.resp)}</i>` : ''}</div>
      <div><button class="sim-btn on pm-big" data-pm="ok">✓ 확인</button><button class="sim-btn" data-pm="again">↻ 다시 읽기</button><button class="sim-btn" data-pm="stop">멈춤</button></div>
      <div class="pm-cl-n">${c.items.map((x, i) => `<span class="${i < c.i ? 'ok' : i === c.i ? 'cur' : ''}">${i < c.i ? '✓' : '·'} ${escHtml(_pmChallenge(x).ch)}</span>`).join('')}</div></div>`;
  } else {
    const L = pmChecklists();
    clHtml = (L.length ? L.map((x, i) => `<button class="sim-btn" data-pm="cl:${i}">${escHtml(x.name)}</button>`).join('') : '<span class="tp-none">체크리스트를 찾지 못했습니다</span>') +
      (pm.lastCl ? `<div class="pm-cl-n">마지막: ${escHtml(pm.lastCl.name)} · ${pm.lastCl.done ? '완료' : '멈춤'} · ${pm.lastCl.sec}초${pm.lastCl.miss.length ? ` · 다시 확인 ${pm.lastCl.miss.length}` : ''}</div>` : '');
  }
  w.innerHTML = `<div class="set-box diag-box"><div class="set-bar"><b>👨‍✈️ 가상 부조종사(PM)</b><button class="sim-btn" data-pm="x">✕</button></div>
    ${row('함께 타기', tg('on', pm.on))}
    ${row('음성으로 답하기', tg('voice', pm.voice) + (appCanListen() ? '' : ' <span class="tp-none">(이 브라우저는 받아쓰기가 없어 단추로)</span>'))}
    ${row('최근 콜아웃', pm.log.length ? pm.log.slice(0, 6).map(x => `<span class="${x.kind}">${escHtml(x.txt)}</span>`).join(' · ') : '<span class="tp-none">아직 없음</span>')}
    <div class="set-row"><span>체크리스트</span><div class="pm-cls">${clHtml}</div></div>
    <div class="set-note">콜아웃: Positive climb · Airspeed alive · V Y / 편차: Bank angle(30°) · Sink rate(1,000ft 아래 −1,000fpm) · Torque · Rotor low/high · Speed(VNE). 5초 안에 고치지 않으면 다시 부르고 강평에 '반응 없음'으로 남습니다.</div></div>`;
}

try { appRegister({ toggleCrewPm }); } catch (e) { _swallow(e); }
