'use strict';
// ══════════════════════════════════════════════════════
// 74-relay.js — 🛰 인터넷 중계 상태 · 중계 점검 · 예비 중계(28)
//   TEAM WORK(🌐 같은 하늘) · 📻 무전 · 📱 기기 분리 · 💡 건의사항은 공개 MQTT 중계(00-link.js RTC_MQTT_URLS)로 다른 기기와 이어진다.
//   · 상태 표시 — [data-rtcst] 자리(TEAM WORK · 기기 분리 창 위 막대)에 '🛰 hivemq.com · 45ms'(초록) · '잇는 중'(노랑) · '안 됨'(빨강)
//     — 1초마다 고친다(frameOn) · 누르면 이 창
//   · 중계 점검 — 중계마다 이어 보고(CONNECT → CONNACK) 걸린 시간을 잰다(00-link.js rtcRelayProbe) — 어느 중계가 막혔는지 한눈에
//   · 예비 중계 — 직접 띄운 MQTT 웹소켓 중계(wss://…)를 넣으면 공개 중계보다 먼저 잇는다(같은 방의 모든 기기에 같은 것을 ·
//     기기 분리 QR 은 함께 싣는다) · 띄우는 법은 docs/OPERATIONS.md '6-2'
// ══════════════════════════════════════════════════════
const RELAY_KIND = { team: 'TEAM WORK · 📻 무전', devscr: '📱 기기 분리', fb: '💡 건의사항', link: '중계' };
const relay = { probe: [], busy: false, msg: '' };

// 지금 상태 한 줄 — 건의사항(중계 셋 모두에 잇는다)은 다른 것이 없을 때만 본다
function rtcStSum() {
  const all = rtcRelayStat(), main = all.filter(s => s.kind !== 'fb'), S = main.length ? main : all;
  if (!S.length) return { lvl: 'off', txt: '🛰 중계 쉼', tip: '인터넷 중계를 쓰는 기능이 없습니다' };
  const ok = S.filter(s => s.ready);
  if (!ok.length) {
    const t0 = Math.min(...[...RTC_LINKS].map(L => L.t0 || Date.now()));
    return Date.now() - t0 > 12000 ? { lvl: 'bad', txt: '🛰 중계 안 됨', tip: '어느 중계에도 잇지 못했습니다 — 눌러 점검' } : { lvl: 'wait', txt: '🛰 잇는 중…', tip: '중계에 잇는 중' };
  }
  const a = ok[0], rtt = Number.isFinite(a.rtt) ? ` · ${a.rtt}ms` : '';
  const lvl = ok.length < S.length || (Number.isFinite(a.rtt) && a.rtt > 800) ? 'wait' : 'ok';
  return { lvl, txt: `🛰 ${a.host}${a.custom ? '(예비)' : ''}${rtt}`, tip: `${ok.length}/${S.length} 이어짐 — 눌러 점검 · 예비 중계` };
}
function rtcStHtml() {
  const s = rtcStSum();
  return `<span class="rtc-st" data-rtcst data-lvl="${s.lvl}" data-act="relayOpen" title="${escHtml(s.tip)}">${escHtml(s.txt)}</span>`;
}
function _relayTick() {
  const els = document.querySelectorAll('[data-rtcst]'), w = document.getElementById('relay-wrap'), open = !!(w && w.style.display === 'flex');
  if (!els.length && !open) return;
  const s = rtcStSum();
  els.forEach(e => { domSet(e, 'text', s.txt); if (e.dataset.lvl !== s.lvl) e.dataset.lvl = s.lvl; if (e.title !== s.tip) e.title = s.tip; });
  if (open) { const n = w.querySelector('[data-rlv="now"]'); if (n) domSet(n, 'html', _relayNowHtml()); }
}
frameOn('relaySt', _relayTick, 1);

// ── 창 ──
function _relayNowHtml() {
  const S = rtcRelayStat();
  if (!S.length) return '<div class="tp-none">지금 인터넷 중계를 쓰는 기능이 없습니다(TEAM WORK · 기기 분리를 켜면 여기 보입니다).</div>';
  return S.map(s => `<div class="rl-row ${s.ready ? 'ok' : 'wait'}"><b>${escHtml(RELAY_KIND[s.kind] || s.kind)}</b> ${s.ready ? '●' : '○'} ${escHtml(s.host || '—')}${s.custom ? ' <i>예비</i>' : ''}` +
    `<span>${s.ready ? `잇기 ${s.conMs != null ? s.conMs + 'ms' : '—'} · 왕복 ${s.rtt != null ? s.rtt + 'ms' : '재는 중'} · ${Math.max(0, Math.round((Date.now() - s.since) / 1000))}초째` : '잇는 중…'}</span></div>`).join('');
}
function _relayProbeHtml() {
  if (relay.busy && !relay.probe.length) return '<div class="tp-none">점검 중…</div>';
  if (!relay.probe.length) return '<div class="tp-none">🔎 중계 점검을 누르면 중계마다 이어 보고 걸린 시간을 잽니다.</div>';
  return relay.probe.map(p => `<div class="rl-row ${p.ok ? 'ok' : p.ok === false ? 'bad' : 'wait'}"><b>${escHtml(rtcRelayHost(p.url))}${p.url === rtcRelayGet() ? ' <i>예비</i>' : ''}</b>` +
    `<span>${p.ok ? `✓ ${p.ms}ms` : p.ok === false ? `✗ ${escHtml(p.err || '안 됨')}` : '…'}</span></div>`).join('');
}
function _relayRender() {
  const w = document.getElementById('relay-wrap'); if (!w) return;
  const cur = rtcRelayGet(), saved = lsGet(RTC_RELAY_KEY) || '';
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>🛰 인터넷 중계</b><button type="button" class="sim-btn" data-rl="x">✕</button></div>
    <div class="set-row"><span>지금 이어진 것</span><div class="as-list" data-rlv="now">${_relayNowHtml()}</div></div>
    <div class="set-row"><span>중계 점검</span><div class="as-list"><button type="button" class="sim-btn" data-rl="probe"${relay.busy ? ' disabled' : ''}>🔎 중계 점검</button><div data-rlv="probe">${_relayProbeHtml()}</div></div></div>
    <div class="set-row"><span>예비 중계</span><div class="as-list"><input type="text" data-rlv="url" spellcheck="false" autocomplete="off" placeholder="wss://relay.example.org:8884/mqtt" value="${escHtml(saved)}">
      <div class="rl-btns"><button type="button" class="sim-btn on" data-rl="save">💾 저장</button><button type="button" class="sim-btn" data-rl="test">🔎 이 주소 점검</button><button type="button" class="sim-btn" data-rl="clear">지우기</button></div>
      <div class="rl-msg" data-rlv="msg">${escHtml(relay.msg)}</div></div></div>
    <div class="tp-none">공개 중계(${RTC_MQTT_URLS.map(rtcRelayHost).join(' · ')})가 막히거나 느리면 직접 띄운 MQTT 웹소켓 중계를 넣으십시오 — 공개 중계보다 먼저 잇습니다.
      서로 들으려면 <b>같은 방의 모든 기기에 같은 예비 중계</b>를 넣어야 합니다(📱 기기 분리 QR 은 이 PC 의 예비 중계를 함께 싣습니다).
      https 로 연 앱에서는 wss:// 만 됩니다(ws:// 는 이 기기 안 localhost 만).${cur && !saved ? ' 지금은 QR 로 받은 예비 중계를 씁니다.' : ''}</div></div>`;
}
const _relayWin = appModal('relay-wrap', {
  cls: 'diag-like crew-wrap', attr: 'rl',
  onClick: (k, b, e, w) => _relayClick(k, w),
  init(w) { w.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-rlv="url"]')) { e.preventDefault(); _relayClick('save', w); } }); },
  onOpen() { relay.msg = ''; _relayRender(); },
});
function relayOpen(force) { return _relayWin.toggle(force); }
function _relayMsg(w, t) { relay.msg = t; const m = w.querySelector('[data-rlv="msg"]'); if (m) m.textContent = t; }
async function _relayClick(k, w) {
  const inp = w.querySelector('[data-rlv="url"]'), v = inp ? inp.value.trim() : '';
  if (k === 'probe') { await relayProbeAll(); return; }
  if (k === 'clear') { lsDel(RTC_RELAY_KEY); rtcRelayMem(''); relay.msg = '예비 중계를 지웠습니다 — 공개 중계만 씁니다(지금 이어진 것은 다음에 다시 이을 때부터).'; _relayRender(); return; }
  if (!v) { _relayMsg(w, '주소를 넣으십시오(예: wss://relay.example.org:8884/mqtt)'); return; }
  if (!rtcRelayOk(v)) { _relayMsg(w, /^ws:\/\//i.test(v) ? 'https 로 연 앱에서는 wss:// 만 됩니다(ws:// 는 이 기기 안 localhost 만).' : '주소 모양이 맞지 않습니다 — wss://주소:포트/경로'); return; }
  if (k === 'test') { _relayMsg(w, '점검 중…'); const r = await rtcRelayProbe(v); _relayMsg(w, r.ok ? `✓ ${rtcRelayHost(v)} — ${r.ms}ms 에 이어졌습니다` : `✗ ${rtcRelayHost(v)} — ${r.err}`); return; }
  if (k === 'save') {
    lsSet(RTC_RELAY_KEY, v);
    relay.msg = `💾 예비 중계 ${rtcRelayHost(v)} — 다음에 이을 때부터 먼저 씁니다. 같은 방의 다른 기기에도 넣으십시오.`;
    _relayRender();
  }
}
// 중계 셋(+ 예비) 모두 점검 — 차례로가 아니라 한꺼번에(가장 느린 것만큼만 기다린다)
async function relayProbeAll() {
  if (relay.busy) return relay.probe;
  relay.busy = true; relay.probe = rtcMqttUrls().map(url => ({ url, ok: null }));
  const draw = () => { const w = document.getElementById('relay-wrap'); const p = w && w.querySelector('[data-rlv="probe"]'); if (p) p.innerHTML = _relayProbeHtml(); const b = w && w.querySelector('[data-rl="probe"]'); if (b) b.disabled = relay.busy; };
  draw();
  await Promise.all(relay.probe.map((p, i) => rtcRelayProbe(p.url).then(r => { relay.probe[i] = r; draw(); })));
  relay.busy = false; draw();
  return relay.probe;
}
appRegister({ relayOpen });
