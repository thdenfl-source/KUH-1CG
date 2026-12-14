'use strict';
// ══════════════════════════════════════════════════════
// 관리 — 앱을 오래 · 안전하게 쓰기 위한 것들
//   ⑥ 고지        — 훈련용 · 비공식 · 상표 · 자료 출처(📚 항공 자료 · 고지 창 아래)
//   ⑦ AIRAC       — 지금 주기(28일) · 다음 발효일 · 자료 확인일이 지난 주기면 주기마다 한 번 알린다
//   ⑧ 자료 출처    — js/data/aip-meta.js 의 표(출처 · 개정판 · 확인일)를 보인다
//   ⑨ NOTAM 신선도 — 켜 두면 30분마다 조용히 다시 받고, 오래됐거나 기기에 남은 자료면 NOTAM 단추에 표시
//   ⑲ 훈련 · 평가 기록부 — 비행마다 교육생 · 교관 · 과목 · 판정 · 강평 요약을 남기고 CSV · 인쇄(PDF)로 낸다
//   ⑳ 전체 백업    — ⚙ 설정의 내보내기에 기록부까지 들어간다 · 백업한 지 오래면 알림 · 아이폰/아이패드 '홈 화면에 추가' 안내
// ══════════════════════════════════════════════════════
const _admDay = 864e5;
const _admYmd = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

// ── ⑦ AIRAC — 2401 이 2024-01-25 발효, 그 뒤 28일마다 ──
const AIRAC_REF = Date.UTC(2024, 0, 25), AIRAC_MS = 28 * _admDay;
function airacAt(t = Date.now()) {
  const n = Math.floor((t - AIRAC_REF) / AIRAC_MS), eff = AIRAC_REF + n * AIRAC_MS;
  const y = new Date(eff).getUTCFullYear(), n0 = Math.ceil((Date.UTC(y, 0, 1) - AIRAC_REF) / AIRAC_MS);
  return { id: String(y % 100).padStart(2, '0') + String(n - n0 + 1).padStart(2, '0'), n, eff, next: eff + AIRAC_MS };
}
// 자료마다 — 확인일이 지금 주기 발효일보다 앞이면 몇 주기 지났는지
function aipMetaStatus(t = Date.now()) {
  const cur = airacAt(t), list = typeof AIP_META !== 'undefined' && Array.isArray(AIP_META) ? AIP_META : [];
  return list.map(m => {
    const c = m.checked ? Date.parse(m.checked + 'T00:00:00Z') : NaN;
    const behind = Number.isFinite(c) ? Math.max(0, cur.n - airacAt(c).n) : null;
    return Object.assign({}, m, { behind });
  });
}
// 주기마다 한 번 — 확인일이 없거나 지난 주기 것이 있으면 알린다(force — 검사 · 창에서 바로)
function adminAiracCheck(force) {
  const cur = airacAt(), st = aipMetaStatus();
  const old = st.filter(m => m.behind == null || m.behind > 0);
  if (!old.length) return { cur, old: 0 };
  if (!force) {
    if (lsJson('airacSeen', '') === cur.id) return { cur, old: old.length, shown: false };
    lsSetJson('airacSeen', cur.id);
  }
  uiToast(`AIRAC ${cur.id} 발효(${_admYmd(cur.eff)}) — 항공 자료 ${old.length}가지가 이번 주기에 확인되지 않았습니다(🧰 → 📚 항공 자료)`, 'warn', 6000);
  return { cur, old: old.length, shown: true };
}

// ── ⑨ NOTAM 신선도 — 켜 둔 동안 30분마다 다시 받는다(조용히) · 단추에 상태 ──
const NOTAM_AUTO_MS = 30 * 60 * 1000;
function notamFreshness() {
  const s = typeof _notamState !== 'undefined' && _notamState ? _notamState : null;
  let gen = s && isFinite(s.gen) ? s.gen : NaN, fromCache = !!(s && s.fromCache);
  if (!isFinite(gen)) { try { const c = _notamCacheGet(); gen = c ? Date.parse(c.generated || '') : NaN; } catch (e) { _swallow(e); } }
  const age = isFinite(gen) ? Date.now() - gen : NaN;
  const staleMs = typeof NOTAM_STALE_MS !== 'undefined' ? NOTAM_STALE_MS : 6 * 3600e3;
  return { gen, age, fromCache, stale: isFinite(age) && age > staleMs, active: typeof _notamActive !== 'undefined' && _notamActive, file: !!(s && s.file) };
}
function _notamBtnMark() {
  const b = document.getElementById('notam-btn'); if (!b) return;
  const f = notamFreshness(), bad = f.active && !f.file && (f.stale || f.fromCache);
  b.classList.toggle('stale', bad);
  b.title = bad ? `NOTAM 자료가 ${f.fromCache ? '기기에 남은 것' : '오래된 것'}입니다${isFinite(f.age) ? ' — ' + _notamDur(f.age) + ' 전 수집' : ''}` : '국내 유효 NOTAM 지도에 표시/끄기';
}
setInterval(() => {
  try {
    const f = notamFreshness();
    if (f.active && !f.file && typeof _notamSrc !== 'undefined' && _notamSrc === 'relay') loadNotamRelay(true);
    _notamBtnMark();
  } catch (e) { _swallow(e); }
}, NOTAM_AUTO_MS);

// ── 📚 항공 자료 · 고지 창 ──
const ADMIN_NOTICE = [
  '이 앱은 <b>훈련 · 연습용 비공식 시뮬레이터</b>입니다. 실제 비행 계획 · 항법 · 운항 판단에 쓰지 마십시오 — 비행 전에는 최신 AIP · NOTAM(AIM Korea) · 기상 자료를 확인하십시오.',
  '항공 자료(AIP)는 손으로 옮긴 것이라 틀리거나 지난 것일 수 있습니다. 위 표의 확인일을 보십시오.',
  '조종석 · 계기 그림과 절차는 교범을 참고해 다시 그린 훈련용 재현입니다. 원 교범 · 제작사 자료가 우선합니다.',
  'Garmin · Airbus Helicopters · KAI · Bell · Robinson · CASA 등 제품 · 회사 이름과 상표는 각 소유자의 것이며, 이 앱은 그들과 관계가 없습니다.',
  '지도: © OpenStreetMap 기여자(ODbL) · 위성 사진 Esri World Imagery · 지형 Tilezen/AWS Terrain Tiles · 기상 레이더 RainViewer.',
  '라이브러리: Leaflet · MapLibre GL · leaflet-velocity · pdf.js · JSZip · qrcode · jsQR — 각 라이선스는 vendor/licenses 에 있습니다.',
];
function _admRender() {
  const w = document.getElementById('adm-wrap'); if (!w) return;
  const cur = airacAt(), st = aipMetaStatus(), nf = notamFreshness();
  const tag = m => m.behind == null ? '<span class="adm-warn">기록 없음</span>' : m.behind ? `<span class="adm-warn">${m.behind}주기 지남</span>` : '<span class="adm-ok">이번 주기</span>';
  const ntm = !isFinite(nf.gen) ? '<span class="adm-warn">아직 받은 적 없음</span>'
    : `${new Date(nf.gen).toISOString().slice(0, 16).replace('T', ' ')}Z 수집 · ${_notamDur(nf.age)} 전 ` +
      (nf.stale ? '<span class="adm-warn">오래됨 — 수집이 멈췄을 수 있습니다</span>' : '<span class="adm-ok">정상</span>') + (nf.fromCache ? ' <span class="adm-warn">(기기에 남은 자료)</span>' : '');
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>📚 항공 자료 · 고지</b><button class="sim-btn" data-adm="x">✕</button></div>
    <div class="set-row"><span>지금 AIRAC</span><div><b>${cur.id}</b> · ${_admYmd(cur.eff)} 발효 · 다음 ${airacAt(cur.next).id} ${_admYmd(cur.next)}</div></div>
    <div class="set-row"><span>NOTAM 수집</span><div>${ntm}</div></div>
    <table class="adm-t"><tr><th>자료</th><th>출처</th><th>개정판</th><th>확인일</th></tr>${st.map(m =>
      `<tr><td>${escHtml(m.name)}<small>${escHtml(m.file)}</small></td><td>${escHtml(m.src)}</td><td>${escHtml(m.amdt || '—')}</td><td>${escHtml(m.checked || '—')} ${tag(m)}</td></tr>`).join('')}</table>
    <div class="set-note">자료를 AIP 와 맞춰 보면 js/data/aip-meta.js 의 개정판 · 확인일을 고칩니다. 확인일이 지난 주기 것이면 AIRAC 이 바뀔 때마다 한 번 알립니다.</div>
    <div class="adm-h">고지</div><ul class="adm-n">${ADMIN_NOTICE.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
}
const _admWin = appModal('adm-wrap', { attr: 'adm', onOpen: () => _admRender() });
function toggleAdminInfo() { _admWin.toggle(); }

// ── ⑲ 훈련 · 평가 기록부 — localStorage 'trainLog'(요약만 · 최대 500건) ──
const TLOG_KEY = 'trainLog', TLOG_MAX = 500;
const TLOG_RES = { S: '만족', U: '불만족', '': '미정' };
function tlogList() { const a = lsJson(TLOG_KEY, []); return Array.isArray(a) ? a : []; }
function _tlogSave(a) { const ok = lsSetJson(TLOG_KEY, a.slice(0, TLOG_MAX)); if (!ok) uiToast('기록부 저장 실패 — 저장 공간을 확인하십시오', 'err'); return ok; }
// 이번 비행(강평 기록 — 실시간이든 불러온 비행이든)을 요약해 한 건으로 만든다
function tlogFromFlight(form = {}) {
  const F = typeof fdr !== 'undefined' ? fdr : { rows: [], ev: [] };
  const s = F.rows.length ? fdrSummary() : null;
  let G = null; try { G = fdrGrade(); } catch (e) { _swallow(e); }
  const ev = (F.ev || []).filter(e => e && (e.kind === 'err' || e.kind === 'warn' || /좋음|거침|손상|성공|실패|우수|만족|미흡|늦음/.test(e.txt)))
    .slice(0, 40).map(e => ({ t: Math.round(e.t || 0), txt: String(e.txt).slice(0, 140), kind: e.kind || '' }));
  let ac = ''; try { ac = acInfo().name; } catch (e) { _swallow(e); }
  const r = (v, d = 0) => Number.isFinite(v) ? +v.toFixed(d) : null;
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(),
    trainee: String(form.trainee || '').trim().slice(0, 40), instructor: String(form.instructor || '').trim().slice(0, 40),
    subject: String(form.subject || '').trim().slice(0, 80), result: TLOG_RES[form.result] !== undefined ? form.result : '',
    remarks: String(form.remarks || '').trim().slice(0, 600), ac,
    flight: (typeof _dbf !== 'undefined' && _dbf.loaded) || '',
    dur: s ? r(s.dur) : 0, air: s ? r(s.airS) : 0, landings: s ? s.landings : 0, hard: s ? s.hardLdg : 0,
    exceed: s ? s.exceed : 0, tqOver: s ? s.tqOverS : 0, vne: s ? s.vneS : 0, drops: s ? s.drops : 0, rbOk: s ? s.rbOk : 0, rbBad: s ? s.rbBad : 0,
    score: G ? r(G.score) : null, grade: G ? G.grade : '', ev,
  };
}
function tlogAdd(form) {
  const rec = tlogFromFlight(form);
  if (!rec.trainee) { uiToast('교육생 이름을 적어 주십시오', 'warn'); return null; }
  const a = tlogList(); a.unshift(rec); _tlogSave(a);
  lsSetJson('tlogLast', { trainee: rec.trainee, instructor: rec.instructor });
  _admPersist();
  uiToast(`기록부에 올렸습니다 — ${rec.trainee}${rec.subject ? ' · ' + rec.subject : ''} · ${TLOG_RES[rec.result]}`);
  return rec;
}
function tlogDelete(id) { _tlogSave(tlogList().filter(r => r.id !== id)); }
function tlogFilter(q) { q = String(q || '').trim().toLowerCase(); const a = tlogList(); return q ? a.filter(r => [r.trainee, r.instructor, r.subject, r.ac].some(x => String(x || '').toLowerCase().includes(q))) : a; }
const _tlogHms = s => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h}:${String(m).padStart(2, '0')}`; };
const _tlogDt = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${_admYmd(t)} ${p(d.getHours())}:${p(d.getMinutes())}`; };
// CSV — 엑셀에서 한글이 깨지지 않게 BOM · 쉼표 · 따옴표를 감싼다
function tlogCsv(list = tlogList()) {
  const q = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const H = ['일시', '교육생', '교관', '과목·임무', '기종', '판정', '점수', '등급', '기록(h:mm)', '비행(h:mm)', '착륙', '거친 착륙', '한계 넘음', '토크 최대 넘음(초)', 'VNE 넘음(초)', 'AFCS 풀림', '리드백 정확', '리드백 틀림', '저장 비행', '비고', '사건'];
  const L = [H.join(',')];
  list.forEach(r => L.push([_tlogDt(r.at), r.trainee, r.instructor, r.subject, r.ac, TLOG_RES[r.result] || '미정', r.score ?? '', r.grade, _tlogHms(r.dur), _tlogHms(r.air), r.landings, r.hard, r.exceed,
    r.tqOver, r.vne, r.drops, r.rbOk, r.rbBad, r.flight, r.remarks, (r.ev || []).map(e => `${_tlogHms(e.t)} ${e.txt}`).join(' / ')].map(q).join(',')));
  return '﻿' + L.join('\r\n');
}
function tlogExportCsv(q) {
  const list = tlogFilter(q); if (!list.length) { uiToast('기록이 없습니다'); return ''; }
  const t = tlogCsv(list); appDownload(`trainlog-${_admYmd(Date.now())}.csv`, t, 'text/csv'); return t;
}
// 평가 기록부 한 장 — 새 탭에 열어 인쇄 → PDF 로 저장(교육생별로 거르면 그 사람 것만)
function tlogReport(q) {
  const list = tlogFilter(q); if (!list.length) { uiToast('기록이 없습니다'); return null; }
  const names = [...new Set(list.map(r => r.trainee))], nS = list.filter(r => r.result === 'S').length, nU = list.filter(r => r.result === 'U').length;
  const air = list.reduce((s, r) => s + (r.air || 0), 0);
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>훈련 · 평가 기록부</title><style>
    body{font:12px -apple-system,'Segoe UI','Malgun Gothic',Arial,sans-serif;color:#111;margin:16px} h1{font-size:19px;margin:0 0 4px} .sub{color:#555;margin-bottom:8px}
    table{border-collapse:collapse;width:100%;margin:6px 0 10px} th,td{border:1px solid #bbb;padding:3px 6px;text-align:left;vertical-align:top} th{background:#eef2f5}
    .U{color:#c00;font-weight:bold} .S{color:#070} small{color:#666} @media print{.noprint{display:none}}</style></head><body>
    <div class="noprint" style="text-align:right"><button onclick="print()">🖨 인쇄 / PDF 저장</button></div>
    <h1>훈련 · 평가 기록부</h1><div class="sub">${escHtml(names.length === 1 ? '교육생 ' + names[0] : `교육생 ${names.length}명`)} · ${list.length}건 · 만족 ${nS} · 불만족 ${nU} · 비행 ${_tlogHms(air)} · 작성 ${_tlogDt(Date.now())}</div>
    <table><tr><th>일시</th><th>교육생</th><th>교관</th><th>과목 · 임무</th><th>기종</th><th>판정</th><th>점수</th><th>비행</th><th>착륙(거친)</th><th>한계</th><th>비고 · 사건</th></tr>
    ${list.map(r => `<tr><td>${_tlogDt(r.at)}</td><td>${escHtml(r.trainee)}</td><td>${escHtml(r.instructor)}</td><td>${escHtml(r.subject)}</td><td>${escHtml(r.ac)}</td>` +
      `<td class="${r.result}">${TLOG_RES[r.result] || '미정'}</td><td>${r.score ?? '—'}${r.grade ? ' ' + escHtml(r.grade) : ''}</td><td>${_tlogHms(r.air)}</td><td>${r.landings} (${r.hard})</td><td>${r.exceed}</td>` +
      `<td>${escHtml(r.remarks)}${(r.ev || []).length ? '<br><small>' + r.ev.slice(0, 8).map(e => escHtml(`${_tlogHms(e.t)} ${e.txt}`)).join('<br>') + '</small>' : ''}</td></tr>`).join('')}</table>
    <p style="color:#555;margin-top:14px">평가관 ______________________ (서명) &nbsp; 교육생 ______________________ (서명)</p></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  try { uiOpenExternal(url); } catch (e) { _swallow(e); }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return html;
}
const _tlog = { q: '' };
function _tlogRender() {
  const w = document.getElementById('tlog-wrap'); if (!w) return;
  const last = lsJson('tlogLast', {}) || {}, list = tlogFilter(_tlog.q);
  const F = typeof fdr !== 'undefined' ? fdr : { rows: [] };
  const fl = F.rows.length ? `${(typeof _dbf !== 'undefined' && _dbf.loaded) ? '저장한 비행 "' + escHtml(_dbf.loaded) + '"' : '이번 비행'} · ${_tlogHms(F.rows[F.rows.length - 1].t - F.rows[0].t)}` : '<span class="adm-warn">기록된 비행이 없습니다 — 판정 · 비고만 남습니다</span>';
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>📒 훈련 · 평가 기록부</b><button class="sim-btn" data-tl="x">✕</button></div>
    <div class="set-row"><span>교육생</span><div><input type="text" data-tlv="trainee" value="${escHtml(last.trainee || '')}" placeholder="이름"></div></div>
    <div class="set-row"><span>교관 · 평가관</span><div><input type="text" data-tlv="instructor" value="${escHtml(last.instructor || '')}" placeholder="이름"></div></div>
    <div class="set-row"><span>과목 · 임무</span><div><input type="text" data-tlv="subject" placeholder="예: 비상절차 — 오토로테이션"></div></div>
    <div class="set-row"><span>판정</span><div>${['S', 'U', ''].map(k => `<label class="tl-res"><input type="radio" name="tl-res" value="${k}" ${k === '' ? 'checked' : ''}> ${TLOG_RES[k]}</label>`).join('')}</div></div>
    <div class="set-row"><span>비고</span><div><textarea data-tlv="remarks" rows="2" placeholder="강평 요점 · 다음 과제"></textarea></div></div>
    <div class="set-row"><span>강평 기록</span><div>${fl}</div></div>
    <div class="set-row"><span></span><div><button class="sim-btn on" data-tl="add">＋ 기록부에 올리기</button></div></div>
    <div class="adm-h">기록 ${list.length}건 <input type="search" data-tlv="q" value="${escHtml(_tlog.q)}" placeholder="이름 · 과목으로 거르기">
      <button class="sim-btn" data-tl="csv">CSV</button><button class="sim-btn" data-tl="pdf">🖨 기록부(PDF)</button></div>
    <div class="tl-list">${list.slice(0, 100).map(r => `<div class="tl-item"><div><b>${escHtml(r.trainee)}</b> · ${escHtml(r.subject || '과목 없음')} <span class="tl-${r.result || 'N'}">${TLOG_RES[r.result] || '미정'}</span>` +
      `<small>${_tlogDt(r.at)} · ${escHtml(r.ac)} · 비행 ${_tlogHms(r.air)}${r.score != null ? ' · 점수 ' + r.score : ''}${r.instructor ? ' · 교관 ' + escHtml(r.instructor) : ''}</small></div><button class="sim-btn" data-tl="del:${r.id}">✕</button></div>`).join('') || '<div class="set-note">아직 기록이 없습니다.</div>'}</div>
    <div class="set-note">기록부는 이 기기에 남습니다 — ⚙ 설정 → 전체 백업 내보내기에 함께 들어갑니다.</div></div>`;
}
function _tlogForm(w) {
  const v = k => { const e = w.querySelector(`[data-tlv="${k}"]`); return e ? e.value : ''; };
  const r = w.querySelector('input[name="tl-res"]:checked');
  return { trainee: v('trainee'), instructor: v('instructor'), subject: v('subject'), remarks: v('remarks'), result: r ? r.value : '' };
}
const _tlogWin = appModal('tlog-wrap', {
  attr: 'tl',
  onClick(v, b, e, w) {
    const [k, id] = v.split(':');
    if (k === 'add') { if (tlogAdd(_tlogForm(w))) _tlogRender(); }
    else if (k === 'csv') tlogExportCsv(_tlog.q);
    else if (k === 'pdf') tlogReport(_tlog.q);
    else if (k === 'del') Promise.resolve(uiConfirm('이 기록을 지울까요?')).then(ok => { if (ok) { tlogDelete(id); _tlogRender(); } });
  },
  init(w) {
    w.addEventListener('input', e => {
      if (e.target.dataset.tlv !== 'q') return;
      _tlog.q = e.target.value;
      const pos = e.target.selectionStart; _tlogRender();
      const s = w.querySelector('[data-tlv="q"]'); if (s) { s.focus(); try { s.setSelectionRange(pos, pos); } catch (er) { _swallow(er); } }
    });
  },
  onOpen: () => _tlogRender(),
});
function toggleTrainLog() { _tlogWin.toggle(); }

// ── ⑳ 전체 백업 · 저장 보존 · 홈 화면 안내 ──
const BACKUP_KEY = 'backupLastAt', BACKUP_REMIND_DAYS = 14;
async function _admPersist() {
  try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch (e) { _swallow(e); }
}
// 홈 화면 앱(PWA)으로 열렸나 — 아이폰/아이패드 Safari 는 홈 화면에 넣지 않은 사이트의 저장 자료를 오래 안 쓰면 지울 수 있다
function adminStandalone() {
  try { return navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || (window.matchMedia && matchMedia('(display-mode: fullscreen)').matches); } catch (e) { return false; }
}
function adminIsIos() { try { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (e) { return false; } }
// 관리 8 — 기록부 말고도 백업할 기록 — HUMS 저장 비행 · 평가 · 강평 저장 비행(백업할 때 개수를 적어 두고 늘어난 만큼 센다)
const BACKUP_CNT_KEY = 'backupCnt';
// (KUH-1CG 저장소 — HUMS 비행 수는 IndexedDB 누적 추세에서 센다 · 정비 파일을 읽기 전에는 예전 키)
const BACKUP_KINDS = [['hums', 'HUMS 비행', () => (self.mtTrendAll ? mtTrendAll() : lsJson('mtTrend', []) || []).length], ['eval', '평가', () => Object.keys(lsJson('mtEval', {}) || {}).length], ['fdr', '저장 비행', () => fdrSavedList().length]];
function _admCounts() { const c = {}; for (const [k, , f] of BACKUP_KINDS) { try { c[k] = +f() || 0; } catch (e) { c[k] = 0; } } return c; }
async function backupStatus() {
  const last = +(lsJson(BACKUP_KEY, 0) || 0);
  let persisted = null; try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); } catch (e) { _swallow(e); }
  const nLog = tlogList().length, newLog = tlogList().filter(r => r.at > last).length;
  const now = _admCounts(), then = last ? (lsJson(BACKUP_CNT_KEY, {}) || {}) : {};
  const more = BACKUP_KINDS.map(([k, name]) => [name, Math.max(0, now[k] - (+then[k] || 0))]).filter(([, n]) => n > 0);
  const newer = newLog + more.reduce((s, [, n]) => s + n, 0);
  const what = [newLog ? `기록부 ${newLog}건` : '', ...more.map(([name, n]) => `${name} ${n}건`)].filter(Boolean).join(' · ');
  return { last, days: last ? Math.floor((Date.now() - last) / _admDay) : null, persisted, standalone: adminStandalone(), ios: adminIsIos(), nLog, newLog, newer, what, now };
}
// 내보내기를 감싼다 — 백업 시각 · 그때의 기록 개수를 적는다(33-train4.js settingsExport)
appHook('settingsExport', () => { lsSetJson(BACKUP_KEY, Date.now()); lsSetJson(BACKUP_CNT_KEY, _admCounts()); _admPersist(); });
// 백업 알림 — 백업 뒤 새 기록(기록부 · HUMS 비행 · 평가 · 저장 비행)이 있는데 백업한 지 14일이 넘었으면(하루 한 번)
async function adminBackupRemind(force) {
  const b = await backupStatus();
  if (!b.newer || (b.days != null && b.days < BACKUP_REMIND_DAYS && !force)) return { b, shown: false };
  if (!force && lsJson('backupNag', '') === _admYmd(Date.now())) return { b, shown: false };
  lsSetJson('backupNag', _admYmd(Date.now()));
  uiToast(`${b.last ? `백업한 지 ${b.days}일` : '아직 백업한 적이 없습니다'} — 백업 뒤 새 기록: ${b.what} · ⚙ 설정 → 전체 백업 내보내기`, 'warn', 6000);
  return { b, shown: true };
}
// 홈 화면 안내 — 아이폰/아이패드 Safari 에서 홈 화면 앱이 아니면 한 번(닫으면 다시 안 띄운다)
function adminInstallHint(force) {
  if (!force && (adminStandalone() || !adminIsIos() || lsJson('installHintSeen', false))) return false;
  let b = document.getElementById('inst-hint'); if (b) b.remove();
  b = document.createElement('div'); b.id = 'inst-hint';
  b.innerHTML = '📲 <b>홈 화면에 추가</b>하면 기록 · 설정이 지워지지 않고 오프라인에서도 열립니다 — Safari 아래 <b>공유</b>(□↑) → <b>홈 화면에 추가</b>' +
    '<button class="sim-btn" data-ih="x">알겠습니다</button>';
  b.addEventListener('click', e => { if (e.target.closest('[data-ih]')) { lsSetJson('installHintSeen', true); b.remove(); } });
  document.body.appendChild(b);
  return true;
}
// ⚙ 설정 연결 · 자료 탭 — '기록 · 자료' 줄 · 백업 상태 안내(33-train4.js SET_ROWS — 안내 글 앞에 · '전체 백업' 줄은 그 표에)
setRowAdd({ id: 'adm', t: '기록 · 자료', cat: 'data', b: [['tlog', '📒 훈련 기록부'], ['aip', '📚 항공 자료 · 고지']], close: 1, do: k => k === 'tlog' ? toggleTrainLog() : toggleAdminInfo() }, 'dataNote');
setRowAdd({ id: 'backupSt', note: 1, cat: 'data', t: () => { backupStatus().then(_admBackupSt, _swallow); return '백업 상태 확인 중…'; } }, 'dataNote');
function _admBackupSt(b) {
  const st = document.querySelector('#set-wrap [data-sid="backupSt"]'); if (!st) return;
  st.innerHTML = `전체 백업: ${b.last ? `${_admYmd(b.last)} (${b.days}일 전)` : '<b class="adm-warn">한 적 없음</b>'} · 기록부 ${b.nLog}건${b.newer ? ` · 백업 뒤 새 기록 ${escHtml(b.what)}` : ''} · ` +
    `저장 보존 ${b.persisted ? '<span class="adm-ok">보장됨</span>' : '<span class="adm-warn">보장 안 됨</span>'}` +
    (b.ios && !b.standalone ? ' · <b class="adm-warn">홈 화면에 추가하면 기록이 지워지지 않습니다</b>' : '');
}
// 🧰 메뉴에 넣는다(33-train4.js TOOLS — 메뉴는 처음 열 때 만든다) — 진단 기록 앞에
try {
  if (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS) && !TOOLS.some(t => t[1] === 'toggleTrainLog')) {
    const i = Math.max(0, TOOLS.findIndex(t => t[1] === 'toggleDiag'));
    TOOLS.splice(i, 0, ['📒 훈련 기록부', 'toggleTrainLog'], ['📚 항공 자료 · 고지', 'toggleAdminInfo']);
  }
} catch (e) { _swallow(e); }
try { appRegister({ toggleTrainLog, toggleAdminInfo }); } catch (e) { _swallow(e); }

// 시작하고 조금 뒤 — 주기 알림 · 백업 알림 · 홈 화면 안내(검사 브라우저에서는 띄우지 않는다 — 검사는 함수를 바로 부른다)
setTimeout(() => {
  if (navigator.webdriver) return;
  try { adminAiracCheck(false); } catch (e) { _swallow(e); }
  setTimeout(() => { try { adminBackupRemind(false); } catch (e) { _swallow(e); } }, 7000);
  try { adminInstallHint(false); } catch (e) { _swallow(e); }
}, 9000);
