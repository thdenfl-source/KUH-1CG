'use strict';
// ══════════════════════════════════════════════════════
// ⑱ 설정을 다른 기기로(QR)
//   (⑰ 새 기능 도움말 카드는 ❓ 도움말 창의 🆕 새 기능 탭으로 옮겼다 — 31-help.js helpCard · 단순화 1)
//   ⑱ 설정(⚙ 연결 · 자료 탭) — 가벼운 설정(조종 장치 · 단위 · 창 배치 · 화면 · 음성 · 임무)을 QR 몇 장으로 —
//      다른 기기에서 'QR 읽기'로 차례로 찍으면 들여온다. 카메라가 없으면 코드를 복사해 붙여 넣는다.
//      (시나리오 · 저장 비행 · 비행계획 · 차트처럼 큰 것은 빼고 — 그것은 '내보내기' 파일로)
// ══════════════════════════════════════════════════════
// ── ⑱ 설정 QR ──
const SQR_SKIP = /^(fdrSaved|scnList|fpl|savedCharts|chartCalib|navStby|tiles|_)/;
const SQR_CHUNK = 900;
function sqrPayload() {
  const all = settingsCollect();
  const o = {};
  for (const [k, v] of Object.entries(all)) if (!SQR_SKIP.test(k) && typeof v === 'string' && v.length <= 4000) o[k] = v;
  return o;
}
const _sqrB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const _sqrUnB64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function _sqrZip(text, inflate) {
  if (typeof CompressionStream === 'undefined') return null;
  const S0 = inflate ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw');
  const data = inflate ? text : new TextEncoder().encode(text);
  const out = new Response(new Blob([data]).stream().pipeThrough(S0));
  return inflate ? await out.text() : new Uint8Array(await out.arrayBuffer());
}
// QR 로 가지 않는 것 — 큰 자료(4,000자 넘는 항목) · 시나리오 · 저장 비행 · 비행계획 · 차트(이름만 보인다)
function sqrLeftOut() {
  const all = settingsCollect();
  return Object.keys(all).filter(k => SQR_SKIP.test(k) || typeof all[k] !== 'string' || all[k].length > 4000);
}
// 설정 → 'SSET|i|n|id|z|조각' 줄들(z: 1 = 줄임 · 0 = 그대로)
async function sqrEncode(o = sqrPayload()) {
  const json = JSON.stringify(o), z = await _sqrZip(json).catch(() => null);
  const body = z ? _sqrB64(z) : _sqrB64(new TextEncoder().encode(json)), id = Math.random().toString(36).slice(2, 6);
  const n = Math.max(1, Math.ceil(body.length / SQR_CHUNK)), parts = [];
  for (let i = 0; i < n; i++) parts.push(`SSET|${i + 1}|${n}|${id}|${z ? 1 : 0}|${body.slice(i * SQR_CHUNK, (i + 1) * SQR_CHUNK)}`);
  return { parts, keys: Object.keys(o).length, bytes: json.length };
}
// 받은 줄들 모으기 — 다 모이면 들여온다
const sqrIn = { id: null, n: 0, got: {} };
async function sqrFeed(line) {
  const m = /^SSET\|(\d+)\|(\d+)\|(\w+)\|([01])\|(.+)$/.exec(String(line || '').trim()); if (!m) return { ok: false, why: '설정 QR 이 아닙니다' };
  const [, i, n, id, z, body] = m;
  if (sqrIn.id !== id) { sqrIn.id = id; sqrIn.n = +n; sqrIn.got = {}; sqrIn.z = z; }
  sqrIn.got[i] = body;
  const have = Object.keys(sqrIn.got).length;
  if (have < sqrIn.n) return { ok: true, have, n: sqrIn.n, done: false };
  const all = Array.from({ length: sqrIn.n }, (_, k) => sqrIn.got[k + 1]).join('');
  const u = _sqrUnB64(all), json = sqrIn.z === '1' ? await _sqrZip(u, true) : new TextDecoder().decode(u);
  sqrIn.id = null;
  settingsImport(json);
  return { ok: true, have, n: +n, done: true, keys: Object.keys(JSON.parse(json)).length };
}
let _sqrPage = 0, _sqrParts = [];
const _sqrWin = appModal('sqr-wrap', {
  attr: 'sqr',
  async onClick(k, b, e, w) {
    if (k === 'prev' || k === 'next') { _sqrPage = clamp(_sqrPage + (k === 'next' ? 1 : -1), 0, _sqrParts.length - 1); _sqrDraw(); }
    else if (k === 'copy') { try { await navigator.clipboard.writeText(_sqrParts.join('\n')); uiToast('설정 코드를 복사했습니다 — 다른 기기의 붙여 넣기 칸에', 'ok', 2500); } catch (er) { _swallow(er); } }
    else if (k === 'scan') sqrScan();
    else if (k === 'backup') { try { settingsExport(); } catch (er) { _swallow(er); uiToast('전체 백업은 ⚙ 설정 → 전체 백업 내보내기에서', 'warn', 3000); } }   // 빠지는 것까지 한 파일로(33-train4.js · 61-admin 이 백업 시각을 적는다)
    else if (k === 'paste') { const t = w.querySelector('textarea').value; let last = null; for (const l of t.split(/\s*\n\s*/)) if (l) last = await sqrFeed(l); _sqrStatus(last); }
  },
  onClose: () => { try { qrScanStop(); } catch (er) { _swallow(er); } },
});
async function sqrShow() {
  const r = await sqrEncode(); _sqrParts = r.parts; _sqrPage = 0;
  const w = _sqrWin.el();
  _sqrWin.open(); w.dataset.mode = 'out';
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>📲 설정을 다른 기기로</b><button class="sim-btn" data-sqr="x">✕</button></div>
    <div class="sqr-qr"></div><div class="sqr-pg"><button class="sim-btn" data-sqr="prev">◀</button><span></span><button class="sim-btn" data-sqr="next">▶</button></div>
    <div class="set-note">설정 ${r.keys}가지(${(r.bytes / 1024).toFixed(1)}KB) — 다른 기기에서 ⚙ 설정 → 연결 · 자료 → <b>QR 읽기</b>로 차례로 찍습니다. 카메라가 없으면 <button class="sim-btn" data-sqr="copy">코드 복사</button> 해 붙여 넣기 칸에.</div>
    ${(() => { const o = sqrPayload(); return `<div class="set-note">옮기는 것 — ${settingsSummary(o)}${['npx138', 's92ConState', 'panlowcon'].some(k => k in o) ? ' (무전 채널 · 콘솔 스위치 자리 포함)' : ''}</div>`; })()}
    <div class="set-note">시나리오 · 저장 비행 · 비행계획 · 차트는 크기 때문에 빠집니다 — 그것은 '내보내기' 파일로 옮기세요.${(() => { const L = sqrLeftOut(); return L.length ? ` 이번에 빠지는 것 ${L.length}가지: ${L.slice(0, 8).map(k => k.replace(/[<>&"]/g, '')).join(' · ')}${L.length > 8 ? ' …' : ''}` : ''; })()} <button class="sim-btn" data-sqr="backup">💾 전체 백업 파일로</button></div></div>`;
  _sqrDraw();
  return r;
}
async function _sqrDraw() {
  const w = document.getElementById('sqr-wrap'); if (!w) return;
  const q = w.querySelector('.sqr-qr'), pg = w.querySelector('.sqr-pg span');
  if (pg) pg.textContent = `${_sqrPage + 1} / ${_sqrParts.length}`;
  try { if (q) q.innerHTML = await qrSvg(_sqrParts[_sqrPage]); } catch (e) { if (q) q.textContent = 'QR 을 만들지 못했습니다 — 코드 복사를 쓰세요'; _swallow(e); }
}
function _sqrStatus(r) {
  const s = document.querySelector('#sqr-wrap .sqr-st'); if (!s || !r) return;
  s.textContent = !r.ok ? r.why : r.done ? `✓ 다 받았습니다 — 설정 ${r.keys}가지를 들여왔습니다(다시 열면 반영)` : `${r.have} / ${r.n} 장 받음 — 다음 장을 찍으세요`;
}
function sqrRead() {
  const w = _sqrWin.el();
  _sqrWin.open(); w.dataset.mode = 'in';
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>📲 다른 기기의 설정 받기</b><button class="sim-btn" data-sqr="x">✕</button></div>
    <div class="sqr-cam"></div><div class="set-row"><span></span><div><button class="sim-btn on" data-sqr="scan">📷 QR 읽기</button></div></div>
    <div class="set-row"><span>코드 붙여 넣기</span><div><textarea rows="3" placeholder="SSET|1|… 줄들"></textarea><button class="sim-btn" data-sqr="paste">들여오기</button></div></div>
    <div class="set-note sqr-st">QR 을 한 장씩 차례로 찍으세요(장 수는 아무 차례로도 된다).</div></div>`;
}
async function sqrScan() {
  const w = document.getElementById('sqr-wrap'), host = w && w.querySelector('.sqr-cam'); if (!host) return;
  try {
    for (;;) { const txt = await qrScan(host, /^SSET\|/); const r = await sqrFeed(txt); _sqrStatus(r); if (!r.ok || r.done) break; }
  } catch (e) { _sqrStatus({ ok: false, why: '카메라를 쓸 수 없습니다 — 코드 붙여 넣기를 쓰세요' }); _swallow(e); }
}
// ⚙ 설정 연결 · 자료 탭의 한 줄(33-train4.js SET_ROWS — 안내 글 앞에 · 단순화 2 — 예전에는 다시 그릴 때마다 DOM 에 끼웠다)
setRowAdd({ id: 'sqr', t: '모든 설정 — 다른 기기로(QR)', cat: 'data', b: [['show', '📤 QR 만들기'], ['read', '📷 QR 읽기 · 붙여 넣기']], do: k => k === 'show' ? sqrShow() : sqrRead() }, 'dataNote');
try { appRegister({ sqrShow, sqrRead }); } catch (e) { _swallow(e); }
