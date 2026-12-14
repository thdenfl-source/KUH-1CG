'use strict';
// ══════════════════════════════════════════════════════
// 70-team.js — 👥 TEAM WORK: 이 앱을 쓰는 사람들(조종사 · 전탐사 · 관제사 · 모니터)이 한 방에서 위치 · 화면 · 음성을 나눈다
//   (예전 '✈ 두 대 협동 비행'(40-crew.js ③ · QR 코드 방)은 ⑥ 🌐 같은 하늘로 모았다 — 단순화 4 · 그 입구는 teamSkyOpen)
//   ① 방 — 🧰 도구 메뉴 → 👥 TEAM WORK 에서 연다(시작 화면에서는 고르지 않는다 — 창은 📱 기기 분리로 기기마다 나눠 본다).
//      방 목록은 이 앱을 연 누구에게나 보이고,
//      방을 만들 때 비밀번호는 걸어도 · 안 걸어도 된다. 비밀번호 방은 비밀번호가 있어야 들어간다.
//      · 목록은 공개 인터넷 중계(MQTT — 33-train4.js 와 같은 중계)에 '남겨 두는 글'(retained)로 둔다
//      · 방 안의 글은 모두 방 열쇠로 암호화(AES-GCM · rtcEnc)한다. 비밀번호 방의 열쇠는 비밀번호에서 만든다(PBKDF2) —
//        비밀번호 글자는 어디에도 두지 않고, 목록에는 열쇠의 확인 값(SHA-256 앞 16자리)만 둔다
//      · 같은 브라우저의 다른 창(탭)끼리는 BroadcastChannel 로도 바로 닿는다
//   ② 임무 — 조종사: 제 기체를 날고 자리 · 자세 · 주변(교통 · 선박 · 함정 · 요구조자)을 보낸다
//             전탐사: VENDOR 창만 — 조종사 기체를 그대로 따라 본다(제 비행은 멈춘다)
//             관제사: ATC 창만 — 조종사 기체가 표적으로 보이고 지시를 보내면 조종사 화면에 뜬다(WILCO · UNABLE 로 답한다)
//             모니터: 칵핏(1인칭) · VENDOR · ATC 를 한 화면에 셋으로(⊞) 또는 하나씩 본다 — 보기만 한다
//   ③ VENDOR 함께 — 전탐사의 VENDOR 와 조종사(기체)의 VENDOR 는 같이 움직인다: 마지막에 만진 쪽이 이끌고 다른 쪽이 따른다
//   ④ 인터콤 — 🎙 단추 · 헤드셋/마이크로 서로 말한다. 무전기처럼 한쪽씩이 아니라 기내 통화처럼 양쪽이 함께(WebRTC · 기기끼리 바로)
//   ⑤ 📍 좌표 전송 — 전탐사가 비행계획 좌표 넣기(06-nav.js LATITUDE · LONGITUDE ENTRY)와 같은 방법으로 넣어 보내면
//      조종사 화면에 '좌표가 전송되었습니다.'와 [비행계획에 추가] 단추가 뜬다 — 누르면 비행계획 맨 끝에 RDR1 · RDR2 … 로 들어간다
//   ⑥ 🌐 같은 하늘 — 방 하나 = 한 팀(항공기 한 대). 방을 만들 때 항공기 콜사인을 정하고 '같은 하늘'을 켜면
//      같은 하늘을 켠 여러 방(팀)의 기체가 서로 교통으로 보인다(3D 모형 · 지도(콜사인 · 수색 항로 점선) · TCAS · ATC 표적) · 📻 공용 글 · 방을 넘는 관제 지시
//   ⑦ 📻 무전 음성 — 같은 하늘 방들끼리 무전기 주파수로 PTT 교신(72-radio.js — 같은 주파수 = 같은 통로)
// ══════════════════════════════════════════════════════
const TEAM_T = 'shinesong/teamwork/v1';
// KUH-1CG 저장소 — 전탐사(Vendor) · 관제사(ATC) 자리는 없다(탑재장비 · ATC 창을 뺐다)
const TEAM_ROLES = { pilot: ['조종사', '✈'], mon: ['모니터', '🖥'] };
const TEAM_ROLE_TIP = {
  pilot: '제 기체를 납니다 — 자리 · 자세 · 주변 표적을 보냅니다',
  radar: 'VENDOR 창만 — 조종사 기체를 따라 보며 EO/IR · 레이더 · 탐조등을 다룹니다 · 📍 좌표 전송',
  atc: 'ATC 창만 — 조종사 기체에 관제 지시를 보냅니다',
  mon: '칵핏 · VENDOR · ATC 를 함께 봅니다(보기만)',
};
const TEAM_ST_MS = 200, TEAM_HB_MS = 2000, TEAM_GONE_MS = 15000, TEAM_ANN_MS = 10000, TEAM_DELAY = 300, TEAM_V_STALE = 5000;
const TEAM_ROOM_LIVE = 45000, TEAM_ROOM_PURGE = 600000, TEAM_KDF_N = 150000;
const team = {
  id: Math.random().toString(36).slice(2, 10),
  nm: lsGet('teamName', null) || '',
  role: (() => { try { const r = lsGet('teamRole', null); return TEAM_ROLES[r] ? r : 'pilot'; } catch (e) { return 'pilot'; } })(),
  room: null, key: null, since: 0, link: null, bc: null, lbc: null, byeTxt: null,
  mem: {}, rooms: {}, seen: new Map(), lobby: false, pick: null, err: '',
  buf: [], folMapT: 0, raf: 0, ranT: 0,
  vMaster: null, vRx: 0, vTouch: 0, vSig: '', vSent: 0, vSeq: 0,
  stT: 0, stSig: '', wdT: 0, hbT: 0, annT: 0, atcvT: 0, voiceT: 0, barT: 0, acT: 0,
  pcs: {}, iceQ: {}, mic: null, micOn: false, spk: true, needTap: false, ac: null, an: {}, lvl: 0,
  view: 'all', coordIn: null, coordRx: null, coordN: 0, atcAptFor: null, atcvSig: '',
};
const _tmToast = (t, k, ms) => { uiToast(t, k, ms); };
const _tmMid = () => Math.random().toString(36).slice(2, 12);
const _tmLT = id => `${TEAM_T}/rooms/${id}`;
const _tmRT = () => team.room ? `${TEAM_T}/r/${team.room.id}` : '';
function _tmNm() { return (team.nm || '').trim() || (team.role === 'pilot' ? _tmCs() : TEAM_ROLES[team.role][0]); }
function _tmCs() { try { return teamCallsign() || (appSet && appSet.callsign) || 'Coastguard zero one'; } catch (e) { return 'Coastguard zero one'; } }
// 방 콜사인 — 그 방 기체(먼저 들어온 조종사)일 때만. 32-callout · 39-train5 · 41-atc 가 '있으면 부른다'(관제 · 교신 연습이 이 콜사인으로 부른다)
function teamCallsign() { return team.room && team.room.cs && team.role === 'pilot' && _tmFirstPilot() ? team.room.cs : null; }
const _tmCsClean = v => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24);
function _tmAcName(k) { try { return (AC_TYPES[k] && AC_TYPES[k].name) || k || ''; } catch (e) { return k || ''; } }
function _tmAcKey(k) { return k === 'aw189' ? 'kuh' : (['r22', 'md500', 'b206', 'as565', 'cn235', 's92', 'ka32'].includes(k) ? k : 'kuh'); }   // 교통 3D 모양(15-heli3d.js H3_SPECS · 모르는 것은 흰수리)
function _tmHasScr(k) { try { return typeof SIMPLE_SCREENS !== 'undefined' && SIMPLE_SCREENS.some(s => s[0] === k); } catch (e) { return false; } }
function _tmMsn() { return typeof MSN_ON !== 'undefined' && !!MSN_ON; }
// 지금 임무 — 41-atc.js · 15a-heli3d-draw.js 가 '있으면 부른다'
function teamRole() { return team.room ? team.role : null; }
function teamOwnCs() { const P = team.room && team.role !== 'pilot' && team.mem[_tmLead()]; return P ? (P.cs || P.nm) : null; }
function teamCkCam() { return !!team.room && team.role === 'mon' && team.view === 'all'; }   // 모니터 ⊞ — 3D 창(분할)에서도 1인칭 조종석 시야

// ── 인터넷 중계(MQTT 3.1.1 · QoS 0) — 33-train4.js 의 _mq 를 쓰되 방 목록(+ 무늬 · 남겨 두는 글)까지 듣는다 ──
//   검사는 window._teamLinkFactory(onMsg) 로 바꿔 낀다 — { ready, pub(topic, text, retain, keep), sub(t), unsub(t), close() }
function teamLinkOpen(onMsg) {
  if (typeof window._teamLinkFactory === 'function') return window._teamLinkFactory(onMsg);
  return mqLink({ kind: 'team', cid: 'sst', onMsg });   // 공용 MQTT 통로(00-link · 단순화 22 — 받을 방 sub · 보낼 pub · 끊기면 다시 잇기)
}
function _tmLinkEnsure() {
  if (!team.link) team.link = teamLinkOpen((t, text, ret) => _tmOnMsg(t, text, ret));
  if (!team.lbc) { try { team.lbc = new BroadcastChannel('shinesong-team-lobby'); team.lbc.onmessage = e => _tmLobbyBc(e.data); } catch (e) { team.lbc = null; } }
  return team.link;
}
function _tmLinkTidy() {   // 방에도 없고 목록 창도 닫혔으면 중계를 닫는다
  if (team.room || team.lobby) return;
  try { if (team.link) team.link.close(); } catch (e) { _swallow(e); }
  try { if (team.lbc) team.lbc.close(); } catch (e) { _swallow(e); }
  team.link = null; team.lbc = null;
}
function _tmOnMsg(topic, text, ret) {
  const pre = `${TEAM_T}/rooms/`;
  if (topic.startsWith(pre)) { const id = topic.slice(pre.length); if (!text) { delete team.rooms[id]; _tmRender(); return; } let r = null; try { r = JSON.parse(text); } catch (e) { return; } _tmRoomSeen(r, ret); return; }
  if (team.room && topic === _tmRT()) _tmRx(text);
  else if (topic === TEAM_SKY_T) _tmSkyRx(text);
  else if (topic.startsWith(`${TEAM_T}/radio/`)) appHookRun('teamRadioMsg', topic, text);   // 📻 무전 음성(72-radio)
}
function _tmLobbyBc(d) {
  if (!d || !d.k) return;
  if (d.k === 'ann' && d.info) _tmRoomSeen(d.info, false);
  else if (d.k === 'gone' && d.id) { delete team.rooms[d.id]; _tmRender(); }
  else if (d.k === 'who' && team.room && _tmAnnouncer()) _tmAnnounce();
}

// ── 열쇠 — 열린 방은 목록에 열쇠를 함께 두고, 비밀번호 방은 비밀번호에서 만든다(PBKDF2-SHA256 · 방마다 다른 소금) ──
async function _tmDerive(pw, saltB64) {
  let s = String(pw == null ? '' : pw); try { s = s.normalize('NFC'); } catch (e) { _swallow(e); }
  return _u8b64(await pbkdf2Bits(s, _b64u8(saltB64), TEAM_KDF_N));   // 00-link(단순화 22)
}
async function _tmChk(keyB64) {   // 열쇠의 확인 값 — 목록에 두고 들어갈 때 비밀번호가 맞는지 본다(열쇠도 비밀번호도 드러나지 않는다)
  const k = _b64u8(keyB64), t = new TextEncoder().encode('|teamwork-chk'), u = new Uint8Array(k.length + t.length); u.set(k); u.set(t, k.length);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', u));
  return [...h.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ── 방 목록 ──
function _tmRoomSeen(r, ret) {
  if (!r || r.v !== 1 || typeof r.id !== 'string' || !/^r[a-z0-9]{6,16}$/.test(r.id)) return;
  const now = Date.now(), t = +r.t || 0;
  if (ret && now - t > TEAM_ROOM_PURGE) { if (!team.room || team.room.id !== r.id) { try { _tmLinkEnsure().pub(_tmLT(r.id), '', true); } catch (e) { _swallow(e); } } return; }   // 주인 없이 남은 오래된 방 — 지운다
  team.rooms[r.id] = { id: r.id, name: String(r.name || '').slice(0, 40) || '이름 없는 방', lock: !!r.lock, salt: r.salt || '', chk: r.chk || '', key: r.key || '',
    n: clamp(+r.n || 1, 1, 99), roles: (r.roles && typeof r.roles === 'object') ? r.roles : {}, ac: String(r.ac || ''), cs: _tmCsClean(r.cs), sky: !!r.sky, rx: ret ? Math.min(now, t) : now };
  if (team.lobby) _tmRender();
}
function teamRooms() { const now = Date.now(); return Object.values(team.rooms).filter(r => now - r.rx < TEAM_ROOM_LIVE).sort((a, b) => a.name.localeCompare(b.name)); }
function _tmLobbyOpen(on) {
  team.lobby = !!on;
  if (on) { const L = _tmLinkEnsure(); L.sub(`${TEAM_T}/rooms/+`); try { team.lbc && team.lbc.postMessage({ k: 'who' }); } catch (e) { _swallow(e); } }
  else { try { if (team.link) team.link.unsub(`${TEAM_T}/rooms/+`); } catch (e) { _swallow(e); } _tmLinkTidy(); }
}
// 이 방을 알리는 이 — 살아 있는 사람 가운데 먼저 들어온 이(나간 뒤에는 다음 사람이 이어 알린다)
function _tmAnnouncer() {
  let best = { id: team.id, since: team.since };
  for (const m of Object.values(team.mem)) if (m.since < best.since || (m.since === best.since && m.id < best.id)) best = m;
  return best.id === team.id;
}
function _tmRoomInfo() {
  const R = team.room, all = [{ id: team.id, role: team.role, ac: AC_TYPE, since: team.since }, ...Object.values(team.mem)];
  const roles = {}; all.forEach(m => { roles[m.role] = (roles[m.role] || 0) + 1; });
  const pil = all.filter(m => m.role === 'pilot').sort((a, b) => a.since - b.since)[0];
  const o = { v: 1, id: R.id, name: R.name, lock: !!R.lock, n: all.length, roles, ac: pil ? pil.ac : R.ac, cs: R.cs || '', sky: !!R.sky, t: Date.now() };
  if (R.lock) { o.salt = R.salt; o.chk = R.chk; } else o.key = team.key;
  return o;
}
function _tmAnnounce() {
  if (!team.room || !_tmAnnouncer()) return;
  const o = _tmRoomInfo(); team.room.ac = o.ac; team.annT = Date.now();
  try { _tmLinkEnsure().pub(_tmLT(o.id), JSON.stringify(o), true); } catch (e) { _swallow(e); }
  try { if (team.lbc) team.lbc.postMessage({ k: 'ann', info: o }); } catch (e) { _swallow(e); }
  _tmRoomSeen(o, false);
}

// ── 방 만들기 · 들어가기 · 나가기 ──
async function teamCreate(name, pw, opt = {}) {
  name = String(name || '').trim().slice(0, 40) || `${_tmNm()} 의 방`;
  const id = 'r' + Math.random().toString(36).slice(2, 12).padEnd(10, '0');
  // 방 하나 = 한 팀(항공기 한 대) — 콜사인을 비우면 ⚙ 설정의 콜사인 · 같은 하늘은 따로 끄지 않으면 켠다
  const cs = _tmCsClean(opt.cs) || _tmCsClean((typeof appSet !== 'undefined' && appSet.callsign) || '') || 'Coastguard zero one';
  const info = { v: 1, id, name, lock: !!pw, ac: AC_TYPE, cs, sky: opt.sky !== false, n: 1, roles: {}, t: Date.now() };
  let key;
  if (pw) { info.salt = _u8b64(crypto.getRandomValues(new Uint8Array(16))); key = await _tmDerive(pw, info.salt); info.chk = await _tmChk(key); }
  else { key = _u8b64(crypto.getRandomValues(new Uint8Array(16))); info.key = key; }
  await teamJoin(info, { key });
  return id;
}
async function teamJoin(info, opt = {}) {
  if (!info || !info.id) throw new Error('방을 찾지 못했습니다');
  let key = opt.key || null;
  if (!key) {
    if (info.lock) {
      if (!opt.pw) throw new Error('비밀번호를 넣으십시오');
      key = await _tmDerive(opt.pw, info.salt);
      if ((await _tmChk(key)) !== info.chk) throw new Error('비밀번호가 맞지 않습니다');
    } else key = info.key;
  }
  if (!key) throw new Error('방 열쇠가 없습니다');
  if (opt.role && TEAM_ROLES[opt.role]) team.role = opt.role;
  // 따라 보는 임무(전탐사 · 모니터)는 조종사와 같은 기종이어야 한다(조종석 · VENDOR) — 다르면 그 기종으로 다시 연다(들어가기는 이어서)
  const roomInfo = { v: 1, id: info.id, name: info.name, lock: !!info.lock, salt: info.salt || '', chk: info.chk || '', key: info.lock ? '' : key, ac: info.ac || AC_TYPE, roles: info.roles || {},
    cs: _tmCsClean(info.cs), sky: !!info.sky };
  if (_tmFollower() && info.roles && info.roles.pilot > 0 && _tmAcSwitch(info.ac, roomInfo, key)) return 'reload';
  teamLeave(true);
  team.room = roomInfo; team.key = key; team.since = Date.now(); team.mem = {}; team.buf = []; team.vMaster = null; team.vSig = ''; team.coordRx = null; team.atcAptFor = null;
  _tmLinkEnsure().sub(_tmRT());
  try { team.bc = new BroadcastChannel('shinesong-team-' + info.id); team.bc.onmessage = e => _tmRx(e.data); } catch (e) { team.bc = null; }
  try { team.byeTxt = await rtcEnc(key, JSON.stringify({ type: 'bye', id: team.id, mid: _tmMid() })); } catch (e) { team.byeTxt = null; }   // 창을 닫을 때(기다릴 틈이 없다) 바로 보낼 '나감'
  _tmSave();
  _tmHb(); teamPub({ type: 'hi' });
  _tmAnnounce();
  _tmSkySync();
  _tmLayout();
  if (team.role === 'atc' && S.running) { S.running = false; try { updateFlyBtns(); } catch (e) { _swallow(e); } }   // 관제사는 제 기체를 날리지 않는다
  _tmToast(`👥 ${roomInfo.name} — ${TEAM_ROLES[team.role][1]} ${TEAM_ROLES[team.role][0]}(으)로 들어갔습니다`, 'ok', 3500);
  try { fdrNote(`TEAM WORK — ${roomInfo.name} 들어감(${TEAM_ROLES[team.role][0]})`); } catch (e) { _swallow(e); }
  _tmBar(); _tmRender();
  return true;
}
function teamLeave(quiet) {
  if (!team.room) return false;
  const was = team.room, wasRole = team.role, bc = team.bc, link = team.link;
  try { if (team.byeTxt) { if (bc) bc.postMessage(team.byeTxt); if (link) link.pub(_tmRT(), team.byeTxt); } } catch (e) { _swallow(e); }
  // 마지막 사람이면 목록에서 지운다
  if (!Object.keys(team.mem).length) { try { if (link) link.pub(_tmLT(was.id), '', true); } catch (e) { _swallow(e); } try { if (team.lbc) team.lbc.postMessage({ k: 'gone', id: was.id }); } catch (e) { _swallow(e); } delete team.rooms[was.id]; }
  try { if (link) link.unsub(_tmRT()); } catch (e) { _swallow(e); }
  try { if (bc) bc.close(); } catch (e) { _swallow(e); }
  Object.keys(team.pcs).forEach(_tmPcClose);
  Object.keys(team.mem).forEach(id => _tmTfcDrop(id));
  try { for (let i = traffic.length - 1; i >= 0; i--) if (traffic[i].mode === 'tmw') traffic.splice(i, 1); } catch (e) { _swallow(e); }
  team.room = null; team.key = null; team.bc = null; team.byeTxt = null; team.mem = {}; team.buf = []; team.vMaster = null; team.coordRx = null; team.iceQ = {};
  _tmSkySync();
  if (team.raf) { frameOff('tmFol'); team.raf = 0; }
  if (team.mic) { try { team.mic.getTracks().forEach(t => t.stop()); } catch (e) { _swallow(e); } team.mic = null; team.micOn = false; }
  try { sessionStorage.removeItem('teamAuto'); } catch (e) { _swallow(e); }
  if (!quiet) {
    _tmUnlayout(wasRole);
    _tmToast(`👥 ${was.name} 에서 나왔습니다`, '', 2500);
    try { fdrNote(`TEAM WORK — ${was.name} 나감`); } catch (e) { _swallow(e); }
  }
  _tmCoordCard(); _tmCoordClose();
  _tmLinkTidy(); _tmBar(); _tmRender();
  return true;
}
function _tmSave() {   // 이 탭을 새로 불러도(기종 맞추기 · 새로 고침) 들어가 있던 방으로 — 비밀번호가 아니라 만든 열쇠를 이 탭에만 둔다
  try { sessionStorage.setItem('teamAuto', JSON.stringify({ info: team.room, key: team.key, role: team.role, view: team.view, t: Date.now() })); } catch (e) { _swallow(e); }
}
function _tmFollower() { return team.role === 'radar' || team.role === 'mon'; }
function _tmAcSwitch(ac, info, key) {
  try {
    if (!ac || ac === AC_TYPE || !AC_TYPES[ac]) return false;
    const last = +sessionStorage.getItem('teamAcT') || 0; if (Date.now() - last < 30000) return false;   // 맞추다 되풀이하지 않게
    sessionStorage.setItem('teamAcT', String(Date.now()));
    sessionStorage.setItem('teamAuto', JSON.stringify({ info, key, role: team.role, view: team.view, t: Date.now() }));
    _tmToast(`👥 조종사 기종(${_tmAcName(ac)})에 맞춰 다시 엽니다…`, 'warn', 3000);
    teamLeave(true);
    setAircraftType(ac, true);
    return true;
  } catch (e) { _swallow(e); return false; }
}

// ── 보내기 · 받기 ──
async function teamPub(m, keep) {
  if (!team.room || !team.key) return false;
  const key = team.key, topic = _tmRT();
  m.id = team.id; m.mid = m.mid || _tmMid();
  let t; try { t = await rtcEnc(key, JSON.stringify(m)); } catch (e) { _swallow(e); return false; }
  if (team.key !== key) return false;
  try { if (team.bc) team.bc.postMessage(t); } catch (e) { _swallow(e); }
  try { if (team.link) team.link.pub(topic, t, false, keep); } catch (e) { _swallow(e); }
  return true;
}
async function _tmRx(text) {
  const key = team.key; if (!key || typeof text !== 'string') return;
  let m = null; try { m = JSON.parse(await rtcDec(key, text)); } catch (e) { return; }
  if (team.key !== key || !m || !m.type || !m.id || m.id === team.id) return;
  if (m.mid) { if (team.seen.has(m.mid)) return; team.seen.set(m.mid, 1); if (team.seen.size > 800) team.seen.delete(team.seen.keys().next().value); }   // BroadcastChannel · 중계 둘로 온 같은 글
  if (m.to && m.to !== team.id && m.to !== '*') return;
  try { _tmIn(m); } catch (e) { _swallow(e); }
}
function _tmHb() {
  team.hbT = Date.now();
  teamPub({ type: 'hb', nm: _tmNm(), role: team.role, ac: AC_TYPE, since: team.since, cs: _tmCs(), mic: team.micOn });
}
function _tmIn(m) {
  const now = Date.now(), M = team.mem[m.id];
  if (m.type === 'bye') { _tmDrop(m.id, true); return; }
  if (m.type === 'hb' || (!M && m.type === 'st')) {
    const fresh = !M;
    const P = team.mem[m.id] = Object.assign(M || { id: m.id, since: now }, {
      nm: String(m.nm || '').slice(0, 24) || '?', role: TEAM_ROLES[m.role] ? m.role : (M ? M.role : 'pilot'), ac: m.ac || (M && M.ac) || '',
      cs: String(m.cs || (M && M.cs) || '').slice(0, 40), mic: !!m.mic, rx: now });
    if (Number.isFinite(+m.since)) P.since = +m.since;
    if (fresh) {
      _tmToast(`👥 ${TEAM_ROLES[P.role][1]} ${P.nm}(${TEAM_ROLES[P.role][0]}) 이(가) 들어왔습니다`, 'ok', 3000);
      _tmHb(); _tmAnnounce(); team.voiceT = 0;
    }
    if (_tmFollower() && P.role === 'pilot' && m.id === _tmLead() && P.ac && P.ac !== AC_TYPE && team.room) _tmAcSwitch(P.ac, team.room, team.key);
    _tmBar(); _tmRender();
    if (m.type === 'hb') return;
  }
  if (M) M.rx = now;
  if (m.type === 'hi') { _tmHb(); if (_tmAnnouncer()) _tmAnnounce(); return; }
  if (m.type === 'st') { _tmSt(m); return; }
  if (m.type === 'wd') { _tmWd(m); return; }
  if (m.type === 'vnd') { _tmVnd(m); return; }
  if (m.type === 'coord') { _tmCoordRx(m); return; }
  if (m.type === 'coordok') { _tmToast(`📍 ${escHtml(m.nm || '조종사')} — 비행계획에 ${escHtml(m.ident || '')} 로 넣었습니다`, 'ok', 4000); return; }
  if (m.type === 'atc') { try { _atcHear({ from: String(m.from || 'ATC'), text: String(m.text || ''), id: m.id, via: 'team' }); } catch (e) { _swallow(e); } return; }
  if (m.type === 'atcr') {
    try { atcLog('◀', `${m.cs}: ${m.text}`); } catch (e) { _swallow(e); }
    _tmToast(`📡 ${m.cs}: ${m.text}`, m.text === 'WILCO' ? 'ok' : 'warn', 3500); return;
  }
  if (m.type === 'atcv') { _tmAtcv(m); return; }
  if (m.type === 'rtc') { _tmRtc(m).catch(_swallow); return; }
}
function _tmDrop(id, said) {
  const P = team.mem[id]; if (!P) return;
  delete team.mem[id];
  _tmPcClose(id); _tmTfcDrop(id);
  if (team.vMaster === id) team.vMaster = null;
  _tmToast(`👥 ${P.nm}(${TEAM_ROLES[P.role][0]}) ${said ? '이(가) 나갔습니다' : '— 연결이 끊겼습니다'}`, said ? '' : 'warn', 3000);
  if (_tmAnnouncer()) _tmAnnounce();
  _tmBar(); _tmRender();
}
// 따라 볼 조종사 — 먼저 들어온 조종사
function _tmLead() {
  let b = null;
  for (const m of Object.values(team.mem)) if (m.role === 'pilot' && (!b || m.since < b.since || (m.since === b.since && m.id < b.id))) b = m;
  return b ? b.id : null;
}
function _tmFirstPilot() {   // 나를 넣어 먼저 들어온 조종사가 나인가
  if (team.role !== 'pilot') return false;
  const L = team.mem[_tmLead()];
  return !L || team.since < L.since || (team.since === L.since && team.id < L.id);
}

// ── 조종사 — 자리 · 자세(초당 5번) · 주변(초당 1번) ──
function _tmStSend(now) {
  const n = v => Math.round((+v || 0) * 100) / 100;
  const m = { type: 'st', nm: _tmNm(), cs: _tmCs(), ac: AC_TYPE, lat: +(+S.lat).toFixed(6), lon: +(+S.lon).toFixed(6), alt: n(S.alt), hdg: n(S.hdg), pit: n(S.pit), bnk: n(S.bnk), spd: n(S.spd), vs: Math.round(+S.vs || 0), tq: n(S.tq), run: !!S.running };
  const sig = [m.lat, m.lon, m.alt, m.hdg, m.pit, m.bnk, m.spd, m.run].join(',');
  if (sig === team.stSig && now - team.stT < 1000) return;   // 멈춰 있으면 초당 한 번만
  team.stSig = sig; team.stT = now;
  teamPub(m);
}
function _tmWorld() {
  const o = { type: 'wd' }, f5 = v => +(+v || 0).toFixed(5);
  try {
    o.tfc = traffic.filter(t => t.mode !== 'team' && t.mode !== 'tmw' && t.mode !== 'sky' && Number.isFinite(t.lat)).slice(0, 40).map(t => ({
      id: t.remote ? 'r' + String(t.remote).slice(0, 12) : String(t.id), cs: t.cs || (t.ac === 'b206' ? `HL${9200 + (+t.id || 0)}` : `KCG5${String(+t.id || 0).padStart(2, '0')}`),
      ac: t.ac, lat: f5(t.lat), lon: f5(t.lon), alt: Math.round(t.alt || 0), hdg: Math.round(t.hdg || 0), spd: Math.round(t.spd || 0), vs: Math.round(t.vs || 0) }));
  } catch (e) { _swallow(e); }
  try { if (typeof msnVsl !== 'undefined') o.vsl = msnVsl.slice(0, 60).map(v => ({ id: v.id, name: v.name, lat: f5(v.lat), lon: f5(v.lon), hdg: Math.round(v.hdg || 0), spd: +(+v.spd || 0).toFixed(1), len: v.len, rcs: v.rcs, ais: v.ais || null })); } catch (e) { _swallow(e); }
  try { if (typeof shipVisible !== 'undefined') o.ship = { on: !!shipVisible, lat: shipLat, lon: shipLon, hdg: shipHdg, spd: shipSpd }; } catch (e) { _swallow(e); }
  try { if (typeof sar !== 'undefined') o.sar = { on: !!sar.on, lat: sar.lat, lon: sar.lon, type: sar.type, state: sar.state }; } catch (e) { _swallow(e); }
  return o;
}
function _tmSt(m) {
  const P = team.mem[m.id]; if (!P) return;
  Object.assign(P, { cs: m.cs || P.cs, ac: m.ac || P.ac, lat: +m.lat, lon: +m.lon, alt: +m.alt, hdg: +m.hdg, spd: +m.spd, run: !!m.run });
  if (!Number.isFinite(P.lat) || !Number.isFinite(P.lon)) return;
  if ((team.role === 'atc' || team.role === 'mon') && m.id === _tmLead()) _tmAtcApt(P);
  if (_tmFollower() && m.id === _tmLead()) {
    team.buf.push({ rx: performance.now(), lat: +m.lat, lon: +m.lon, alt: +m.alt || 0, hdg: +m.hdg || 0, pit: +m.pit || 0, bnk: +m.bnk || 0, spd: +m.spd || 0, vs: +m.vs || 0, tq: +m.tq });
    if (team.buf.length > 60) team.buf.splice(0, team.buf.length - 60);
    _tmTfcDrop(m.id);
    if (!team.raf) { team.raf = 1; frameOn('tmFol', _tmFolFrame); }   // 한 그림 박자(00-sched · 단순화 23)
    return;
  }
  // 다른 조종사(협동) — 교통으로(TCAS · 3D · 레이더 · ATC 표적)
  try {
    let t = traffic.find(x => x.remote === m.id && x.mode === 'team');
    if (!t) { t = { id: 'TM' + m.id.slice(0, 4), remote: m.id, mode: 'team', st: 'OT' }; traffic.push(t); }
    Object.assign(t, { cs: m.cs || P.nm, ac: _tmAcKey(m.ac), lat: +m.lat, lon: +m.lon, alt: +m.alt || 0, hdg: +m.hdg || 0, spd: +m.spd || 0, vs: +m.vs || 0, bnk: +m.bnk || 0, pit: +m.pit || 0 });
  } catch (e) { _swallow(e); }
}
function _tmTfcDrop(id) { try { for (let i = traffic.length - 1; i >= 0; i--) if (traffic[i].remote === id && traffic[i].mode === 'team') traffic.splice(i, 1); } catch (e) { _swallow(e); } }
// 따라 보기 — 받은 자리를 300ms 늦춰 사이를 잇는다(중계가 고르지 않아도 매끄럽게) · 제 비행은 멈춘다
function _tmFolApply() {
  const b = team.buf; if (!b.length) return;
  const now = performance.now(), rt = now - TEAM_DELAY;
  while (b.length >= 2 && b[1].rx <= rt) b.shift();
  const a = b[0], c = (b[1] && rt > a.rx) ? b[1] : null, f = c ? Math.min(1, (rt - a.rx) / Math.max(1, c.rx - a.rx)) : 0;
  const L = k => c ? a[k] + (c[k] - a[k]) * f : a[k];
  S.lat = L('lat'); S.lon = L('lon'); S.alt = L('alt'); S.pit = L('pit'); S.bnk = L('bnk'); S.spd = L('spd'); S.vs = L('vs');
  S.hdg = c ? (a.hdg + ((((c.hdg - a.hdg) % 360) + 540) % 360 - 180) * f + 360) % 360 : a.hdg;
  if (Number.isFinite(a.tq)) S.tq = L('tq');
  try { bankTarget = S.bnk; } catch (e) { _swallow(e); }
  if (S.running) {
    S.running = false; try { updateFlyBtns(); } catch (e) { _swallow(e); }
    if (Date.now() - team.ranT > 8000) { team.ranT = Date.now(); _tmToast(`👥 ${TEAM_ROLES[team.role][0]} — 조종사 기체를 따라 보는 중이라 제 비행은 멈춥니다`, 'warn', 3500); }
  }
  if (now - team.folMapT > 33) { team.folMapT = now; try { updateAcOnMap(); } catch (e) { _swallow(e); } }
}
function _tmFolFrame() {
  if (!team.room || !_tmFollower() || !team.buf.length) { frameOff('tmFol'); team.raf = 0; return; }
  _tmFolApply();
}
// 주변 — 조종사 쪽 교통 · 선박 · 함정 · 요구조자를 그대로(전탐사 레이더 · EO/IR 가 같은 표적을 본다)
function _tmWd(m) {
  if (team.role === 'pilot' || m.id !== _tmLead()) return;
  try {
    for (let i = traffic.length - 1; i >= 0; i--) if (traffic[i].mode === 'tmw') traffic.splice(i, 1);
    for (const x of (m.tfc || []).slice(0, 40)) {
      if (!x || !Number.isFinite(+x.lat)) continue;
      if (x.id === 'r' + team.id || team.mem[String(x.id).slice(1)]) continue;   // 방 안의 조종사는 따로(위 _tmSt)
      traffic.push({ id: 'X' + String(x.id).slice(0, 12), remote: 'tm:' + x.id, mode: 'tmw', st: 'OT', cs: String(x.cs || ''), ac: _tmAcKey(x.ac === 'kuh' ? 'aw189' : x.ac),
        lat: +x.lat, lon: +x.lon, alt: +x.alt || 0, hdg: +x.hdg || 0, spd: +x.spd || 0, vs: +x.vs || 0 });
    }
  } catch (e) { _swallow(e); }
  if (team.role === 'atc') return;
  try {
    if (typeof msnVsl !== 'undefined' && Array.isArray(m.vsl)) {
      const by = new Map(msnVsl.map(v => [v.id, v])); msnVsl.length = 0;
      for (const x of m.vsl) if (x && x.id) msnVsl.push(Object.assign(by.get(x.id) || { turnT: 1e9 }, x));
    }
  } catch (e) { _swallow(e); }
  try {
    const s = m.ship;
    if (s && typeof shipVisible !== 'undefined') {
      if (!!s.on !== !!shipVisible) shipToggleOn();
      if (s.on && shipVisible && Number.isFinite(+s.lat)) { shipLat = +s.lat; shipLon = +s.lon; shipHdg = +s.hdg || 0; shipSpd = +s.spd || 0; try { updateShipMarker(); } catch (e) { _swallow(e); } }
    }
  } catch (e) { _swallow(e); }
  try {
    const a = m.sar;
    if (a && typeof sar !== 'undefined') {
      const ch = !!sar.on !== !!a.on || sar.type !== a.type || sar.state !== a.state || (a.on && (Math.abs((sar.lat || 0) - a.lat) > 2e-5 || Math.abs((sar.lon || 0) - a.lon) > 2e-5));
      if (ch) { Object.assign(sar, { on: !!a.on, lat: a.lat, lon: a.lon, type: a.type, state: a.state }); try { _sarMarker(); _sarRepaint(); } catch (e) { _swallow(e); } }
    }
  } catch (e) { _swallow(e); }
}

// ── VENDOR 함께 — 전탐석 세 장비(EO/IR · 레이더 · 탐조등)의 조작 상태를 맞춘다 ──
//   마지막에 만진 쪽(누름 · 휠 · 키 · HCU · 조이스틱)이 이끌고 상태를 보낸다(바뀔 때 초당 5번 · 그대로면 2초마다).
//   아무도 만지지 않았으면 조종사(기체)가 이끈다 — 조종사가 없으면 전탐사. 모니터는 보기만.
const TEAM_VND = {
  eo: ['pwr', 'mode', 'sensor', 'll', 'fovW', 'step', 'ez', 'pol', 'gate', 'irGate', 'alg', 'trk', 'lock', 'az', 'el', 'fwd', 'aid', 'zmulti', 'imgAuto', 'filt', 'sens', 'off', 'scene', 'focus', 'geo', 'geoTrim', 'lrf', 'laserArm', 'cal', 'poi', 'slewTgt', 'menu', 'menuI', 'pip', 'ctrl', 'units'],
  rdr: ['pwr', 'chart', 'tx', 'mode', 'cmd', 'rng', 'tilt', 'gain', 'sector', 'frz', 'ronly', 'wxr', 'tws', 'cur', 'tgt', 'trkNo', 'nTrk', 'menu', 'menuI', 'sub', 'subI', 'agc', 'sts', 'tails', 'grey', 'link', 'flt', 'lblAll', 'ais'],
  hsl: ['pwr', 'lamp', 'lit', 'ign', 'ir', 'az', 'el', 'focus', 'stowed', 'mv', 'cool', 'fault'],
};
function _tmVObj(n) {
  try { if (n === 'eo') return typeof eo !== 'undefined' ? eo : null; if (n === 'rdr') return typeof rdr !== 'undefined' ? rdr : null; if (n === 'hsl') return typeof hsl !== 'undefined' ? hsl : null; } catch (e) { _swallow(e); }
  return null;
}
function _tmVSnap() {
  const o = {};
  for (const n of Object.keys(TEAM_VND)) { const ob = _tmVObj(n); if (!ob) continue; const s = {}; for (const k of TEAM_VND[n]) if (k in ob) s[k] = ob[k]; o[n] = s; }
  return JSON.parse(JSON.stringify(o));
}
function _tmVApply(s) {
  if (!s || typeof s !== 'object') return;
  for (const n of Object.keys(TEAM_VND)) {
    const ob = _tmVObj(n), x = s[n]; if (!ob || !x || typeof x !== 'object') continue;
    for (const k of TEAM_VND[n]) if (k in x) ob[k] = (x[k] && typeof x[k] === 'object') ? JSON.parse(JSON.stringify(x[k])) : x[k];
  }
}
function _tmVCan() { return !!team.room && _tmMsn() && (team.role === 'pilot' || team.role === 'radar' || team.role === 'mon'); }
function teamVendorTouch() {   // 내가 VENDOR 를 만졌다 — 이제 내가 이끈다
  if (!_tmVCan() || team.role === 'mon') return;
  team.vTouch = Date.now(); team.vMaster = team.id; team.vSig = '';
  setTimeout(() => _tmVTick(performance.now()), 40);   // 누른 것이 상태를 바꾼 뒤에 보낸다
}
function _tmVTick(now) {
  if (!_tmVCan()) return;
  if (!Object.values(team.mem).some(m => m.role !== 'atc')) return;   // 함께 볼 사람이 없다
  const wall = Date.now();
  if (team.role !== 'mon' && team.vMaster !== team.id && (!team.vMaster || !team.mem[team.vMaster] || wall - team.vRx > TEAM_V_STALE)) {
    const hasPilot = team.role === 'pilot' || Object.values(team.mem).some(m => m.role === 'pilot');
    if (team.role === 'pilot' ? _tmFirstPilot() : !hasPilot) team.vMaster = team.id;
  }
  try { if (typeof eo !== 'undefined' && eo.joy && (Math.abs(eo.joy.x) > 0.05 || Math.abs(eo.joy.y) > 0.05) && team.role !== 'mon') { team.vTouch = wall; team.vMaster = team.id; } } catch (e) { _swallow(e); }   // 조이스틱으로 터릿을 돌리는 중
  if (team.vMaster !== team.id) return;
  const s = _tmVSnap(), sig = JSON.stringify(s);
  if (sig === team.vSig && now - team.vSent < 2000) return;
  if (sig !== team.vSig && now - team.vSent < TEAM_ST_MS - 20) return;
  team.vSig = sig; team.vSent = now;
  teamPub({ type: 'vnd', s, seq: ++team.vSeq });
}
function _tmVnd(m) {
  if (!_tmVCan()) return;
  if (team.vMaster === team.id && Date.now() - team.vTouch < 800) return;   // 지금 내가 만지는 중 — 내 것이 앞선다
  team.vMaster = m.id; team.vRx = Date.now();
  _tmVApply(m.s); team.vSig = JSON.stringify(_tmVSnap());
}
// 만짐 알아보기 — 전탐석 화면(#msn-root) 안의 누름 · 휠 · 키, 조이스틱 HCU(12-joystick.js → hcuPress)
['pointerdown', 'wheel'].forEach(t => document.addEventListener(t, e => {
  try { if (team.room && typeof _msnEl !== 'undefined' && _msnEl && e.target && _msnEl.contains(e.target) && !(e.type === 'wheel' && (e.ctrlKey || e.metaKey)) && !(e.target.closest && e.target.closest('.msn-zm'))) teamVendorTouch(); } catch (er) { _swallow(er); }   // 화면 확대(제 화면만)는 이끎을 가져오지 않는다
}, { capture: true, passive: true }));
appKeyOn('cap', () => { try { if (team.room && typeof _msnHover !== 'undefined' && _msnHover) teamVendorTouch(); } catch (e) { _swallow(e); } });
appHook('hcuPress', () => teamVendorTouch());   // 37-mission.js hcuPress 의 연결점

// ── 관제사 · 모니터 — ATC ──
// 41-atc.js atcSend 가 묻는다: 방 안의 조종사 표적이면 이 방으로 보낸다
function teamAtcSend(t, text, opt = {}) {
  if (!team.room || !t || !(team.mem[t.peer] || tmSky.peers[t.peer])) return false;
  let from = 'ATC'; try { from = atcFac(); } catch (e) { _swallow(e); }
  if (!team.mem[t.peer]) return _tmSkyPub({ k: 'atc', rid: team.room.id, to: t.peer, from, text: String(text).slice(0, 300), q: opt.q || '' });   // 다른 방(같은 하늘)의 기체
  teamPub({ type: 'atc', to: t.peer, from, text, q: opt.q || '' }, true);
  return true;
}
// 조종사의 답(WILCO · UNABLE · SAY AGAIN) — 41-atc.js atcPilotReply 가 부른다(via 'sky' — 다른 방 관제사에게는 같은 하늘로)
function teamAtcReply(r, word) {
  if (!team.room || !r) return false;
  if (r.via === 'sky') return _tmSkyPub({ k: 'atcr', rid: team.room.id, to: r.to, cs: _tmCs(), text: String(word).slice(0, 20) });
  teamPub({ type: 'atcr', to: r.to, cs: _tmCs(), text: word }, true); return true;
}
// 41-atc.js 옆 칸의 머리글 — TEAM WORK 방에 있으면 그 방 · 임무 · 조종사 수
function teamAtcWho() {
  if (!team.room) return null;
  const n = Object.values(team.mem).filter(m => m.role === 'pilot').length + (team.role === 'pilot' ? 1 : 0);
  const k = tmSky.on ? Object.keys(tmSky.peers).length : -1;
  return `👥 ${escHtml(team.room.name)} · ${TEAM_ROLES[team.role][0]} · 조종사 ${n}명${k >= 0 ? ` · 🌐 다른 팀 ${k}대` : ''}`;
}
// 관제사 · 모니터 — 조종사 기체가 관제 범위 밖 먼 공항이면 그 기체에 가장 가까운 공항(활주로 자료가 있는 곳)으로 한 번 맞춘다
function _tmAtcApt(P) {
  if ((team.role !== 'atc' && team.role !== 'mon') || !P || team.atcAptFor === P.id || typeof atc === 'undefined') return;
  team.atcAptFor = P.id;
  try {
    const cur = atcApt(), far = a => distance(P.lat, P.lon, a.lat, a.lon);
    if (cur && far(cur) <= Math.max(20, atc.rng || 20)) return;
    const best = atcAirports().filter(a => Number.isFinite(a.lat)).sort((a, b) => far(a) - far(b))[0];
    if (!best || (cur && best.ident === cur.ident)) return;
    atc.apt = best.ident; atc.rwy = ''; atc.hist = {};
    try { _atcSave(); } catch (e) { _swallow(e); }
    if (atc.shown) { try { _atcRenderTop(); _atcRenderSide(); _atcDraw(); } catch (e) { _swallow(e); } }
    _tmToast(`📡 조종사 기체에 가까운 ${best.ident} 로 관제 공항을 맞췄습니다(${far(best).toFixed(0)}NM)`, 'ok', 3500);
  } catch (e) { _swallow(e); }
}
function _tmAtcvSend(now) {
  if (team.role !== 'atc' || typeof atc === 'undefined' || now - team.atcvT < 1000) return;
  if (!Object.values(team.mem).some(m => m.role === 'mon')) return;
  team.atcvT = now;
  teamPub({ type: 'atcv', apt: atc.apt, rwy: atc.rwy, view: atc.view, rng: atc.rng, unit: atc.unit, sel: atc.sel, log: (atc.log || []).slice(0, 12) });
}
function _tmAtcv(m) {   // 모니터 — 관제사가 보는 그대로(공항 · 활주로 · 거리 · 고른 표적 · 교신 기록)
  if (team.role !== 'mon' || typeof atc === 'undefined') return;
  const sig = JSON.stringify([m.apt, m.rwy, m.view, m.rng, m.unit, m.sel, (m.log || []).length, m.log && m.log[0] && m.log[0].t]);
  Object.assign(atc, { apt: m.apt || atc.apt, rwy: m.rwy || '', view: m.view || atc.view, rng: +m.rng || atc.rng, unit: m.unit || atc.unit });
  const lead = _tmLead();
  atc.sel = m.sel && lead && m.sel === 'W:' + lead ? 'OWN' : (m.sel || null);
  if (Array.isArray(m.log)) atc.log = m.log.slice(0, 40);
  if (sig !== team.atcvSig && atc.shown) { team.atcvSig = sig; try { _atcRenderTop(); _atcRenderSide(); } catch (e) { _swallow(e); } }
}

// ── ⑥ 🌐 같은 하늘 — 방 하나 = 한 팀(항공기 한 대 · 콜사인). 같은 하늘을 켠 방들은 서로의 기체를 교통으로 본다 ──
//   · 공용 통로(중계 TEAM_SKY_T · 같은 브라우저 창끼리는 BroadcastChannel) — 방 열쇠 없이 평문: 자리 · 비행계획(수색 항로) · 콜사인 · 기종 · 방 이름 · 📻 공용 글만
//     (방 안의 화면 · 좌표 · 음성은 그대로 방 열쇠로 암호화한다) — 받은 글자는 모두 길이를 자르고 화면에는 escHtml 로만 넣는다
//   · 조종사(그 방 기체)가 0.5초마다(멈춰 있으면 2초마다) 자리를 알리고, 같은 하늘을 켠 방의 모든 사람(임무 가리지 않고)이 받는다
//   · 받은 기체는 교통(mode 'sky' · remote)으로 — 침로 · 속도로 이어 그린다(33-train4 trafficStep): 3D 모형 · 지도(콜사인) · TCAS · ATC 표적 · VENDOR
//   · 관제사는 다른 방 기체에도 지시를 보내고(teamAtcSend) 그 조종사가 WILCO · UNABLE 로 답한다(teamAtcReply via 'sky')
//   · 10초마다 자리 글에 비행계획(수색 항로 · 40점)을 싣는다 — 받는 쪽 2D 지도에 점선(33-train4 trafficMapSync)
const TEAM_SKY_T = `${TEAM_T}/sky`, TEAM_SKY_MS = 500, TEAM_SKY_IDLE = 2000, TEAM_SKY_GONE = 15000, TEAM_SKY_MAX = 30, TEAM_SKY_WPS = 10000;
const TEAM_COLORS = ['#ff9f43', '#e056fd', '#7bed9f', '#70a1ff'];
const TEAM_QUICK = ['구역 북쪽 맡음', '구역 남쪽 맡음', '요구조자 발견', '현장으로 갑니다', '연료 BINGO — 귀환', '고도 바꿈 — 500ft 차이 유지'];   // 📻 공용 빠른 글
const tmSky = { on: false, bc: null, peers: {}, msgs: [], t: 0, sig: '', wpT: 0 };
function _tmSkySync() {   // 방에 들고 날 때 — 같은 하늘 통로를 열고 닫는다
  const want = !!(team.room && team.room.sky);
  if (want && !tmSky.on) {
    tmSky.on = true; tmSky.t = 0; tmSky.sig = ''; tmSky.wpT = -TEAM_SKY_WPS;   // 첫 자리 글에 항로도
    _tmLinkEnsure().sub(TEAM_SKY_T);
    try { tmSky.bc = new BroadcastChannel('shinesong-team-sky'); tmSky.bc.onmessage = e => _tmSkyRx(e.data); } catch (e) { tmSky.bc = null; }
  } else if (!want && tmSky.on) {
    _tmSkyPub({ k: 'bye' });
    tmSky.on = false;
    try { if (team.link) team.link.unsub(TEAM_SKY_T); } catch (e) { _swallow(e); }
    try { if (tmSky.bc) tmSky.bc.close(); } catch (e) { _swallow(e); }
    tmSky.bc = null; tmSky.msgs = [];
    Object.keys(tmSky.peers).forEach(_tmSkyDrop);
  }
}
function _tmSkyPub(m) {
  if (!tmSky.on) return false;
  m.v = 1; m.id = team.id; m.mid = _tmMid();
  const t = JSON.stringify(m);
  try { if (tmSky.bc) tmSky.bc.postMessage(t); } catch (e) { _swallow(e); }
  try { if (team.link) team.link.pub(TEAM_SKY_T, t, false, m.k !== 'pos'); } catch (e) { _swallow(e); }   // 자리는 잇는 중이면 버린다(곧 새것이 간다)
  return true;
}
function _tmSkyTick(now) {
  if (!tmSky.on || !team.room) return;
  if (team.role === 'pilot') {   // 이 방 기체 — 자리 알림(먼저 들어온 조종사가 방 콜사인 · 다른 조종사는 제 콜사인)
    const n = v => Math.round((+v || 0) * 10) / 10;
    const m = { k: 'pos', rid: team.room.id, rn: team.room.name, cs: _tmCs(), ac: AC_TYPE, lat: +(+S.lat).toFixed(5), lon: +(+S.lon).toFixed(5), alt: Math.round(+S.alt || 0),
      hdg: n(S.hdg), spd: n(S.spd), vs: Math.round(+S.vs || 0), bnk: n(S.bnk), pit: n(S.pit), run: !!S.running };
    const sig = [m.lat, m.lon, m.alt, m.hdg, m.spd, m.bnk, m.run, m.cs, m.ac].join(',');
    if (now - tmSky.t >= (sig === tmSky.sig ? TEAM_SKY_IDLE : TEAM_SKY_MS)) {
      tmSky.t = now; tmSky.sig = sig;
      if (now - tmSky.wpT >= TEAM_SKY_WPS) { tmSky.wpT = now; m.wps = (S.wps || []).filter(w => w && Number.isFinite(w.lat)).slice(0, 40).map(w => [+w.lat.toFixed(5), +w.lon.toFixed(5)]); }
      _tmSkyPub(m);
    }
  }
  const wall = Date.now();
  for (const id of Object.keys(tmSky.peers)) {
    const P = tmSky.peers[id];
    if (wall - P.rx > TEAM_SKY_GONE) { _tmSkyDrop(id); _tmToast(`🌐 ${P.cs} — 같은 하늘 연결이 끊겼습니다`, 'warn', 3000); _tmBar(); _tmRender(); }
  }
}
function _tmSkyRx(text) {
  if (!tmSky.on || !team.room || typeof text !== 'string' || text.length > 4000) return;
  let m = null; try { m = JSON.parse(text); } catch (e) { return; }
  if (!m || m.v !== 1 || typeof m.id !== 'string' || !/^[a-z0-9]{4,16}$/.test(m.id) || m.id === team.id || typeof m.k !== 'string') return;
  if (m.mid) { const k = 's' + m.mid; if (team.seen.has(k)) return; team.seen.set(k, 1); if (team.seen.size > 800) team.seen.delete(team.seen.keys().next().value); }   // BroadcastChannel · 중계 둘로 온 같은 글
  const cs = _tmCsClean(m.cs) || '?', rn = String(m.rn || '').slice(0, 40);
  if (m.k === 'bye') { const P = tmSky.peers[m.id]; if (P) { _tmSkyDrop(m.id); _tmToast(`🌐 ${P.cs}(${P.rn || '다른 팀'}) — 같은 하늘을 떠났습니다`, '', 3000); _tmBar(); _tmRender(); } return; }
  if (m.k === 'msg') {   // 📻 공용 — 같은 방 사람이 보낸 것도 보인다
    const tx = String(m.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80); if (!tx) return;
    tmSky.msgs.unshift({ t: Date.now(), cs, rn, text: tx }); if (tmSky.msgs.length > 20) tmSky.msgs.pop();
    _tmToast(`📻 ${cs}${rn ? `(${rn})` : ''}: ${tx}`, '', 5000);
    try { fdrNote(`📻 공용 — ${cs}: ${tx}`); } catch (e) { _swallow(e); }
    _tmRender(); return;
  }
  if (m.rid === team.room.id) return;   // 같은 방 — 방 통로로 이미 본다
  if (m.k === 'pos') { _tmSkyPos(m, cs, rn); return; }
  if (m.k === 'atc') {
    if (m.to !== team.id || team.role !== 'pilot') return;
    try { _atcHear({ from: String(m.from || 'ATC').slice(0, 40), text: String(m.text || '').slice(0, 300), id: m.id, via: 'sky' }); } catch (e) { _swallow(e); }
    return;
  }
  if (m.k === 'atcr') {
    if (m.to !== team.id) return;
    const w = String(m.text || '').slice(0, 20);
    try { atcLog('◀', `${cs}: ${w}`); } catch (e) { _swallow(e); }
    _tmToast(`📡 ${cs}: ${w}`, w === 'WILCO' ? 'ok' : 'warn', 3500);
  }
}
function _tmSkyPos(m, cs, rn) {
  const lat = +m.lat, lon = +m.lon;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return;
  const fresh = !tmSky.peers[m.id];
  if (fresh && Object.keys(tmSky.peers).length >= TEAM_SKY_MAX) return;
  const f = v => (Number.isFinite(+v) ? +v : 0);
  const P = tmSky.peers[m.id] = Object.assign(tmSky.peers[m.id] || { id: m.id, col: TEAM_COLORS[Object.keys(tmSky.peers).length % TEAM_COLORS.length], wps: null }, {
    rid: String(m.rid || '').slice(0, 20), rn, cs, ac: String(m.ac || '').slice(0, 12), lat, lon, alt: f(m.alt), hdg: f(m.hdg), spd: f(m.spd), vs: f(m.vs), run: !!m.run, rx: Date.now() });
  if (Array.isArray(m.wps)) P.wps = m.wps.slice(0, 40).filter(p => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' && Math.abs(p[0]) <= 85 && Math.abs(p[1]) <= 180).map(p => [p[0], p[1]]);   // 수색 항로(NaN 은 비교에서 빠진다)
  try {
    let t = traffic.find(x => x.remote === m.id && x.mode === 'sky');
    if (!t) { t = { id: 'SK' + m.id, remote: m.id, mode: 'sky', st: 'OT' }; traffic.push(t); }
    Object.assign(t, { cs, rn, ac: _tmAcKey(P.ac), lat, lon, alt: P.alt, hdg: P.hdg, spd: P.spd, vs: P.vs, bnk: f(m.bnk), pit: f(m.pit), wps: P.wps, col: P.col });
  } catch (e) { _swallow(e); }
  if (fresh) {
    _tmToast(`🌐 ${cs}(${rn || '다른 팀'} · ${_tmAcName(P.ac)}) — 같은 하늘에 들어왔습니다`, 'ok', 3500);
    try { fdrNote(`같은 하늘 — ${cs}(${rn}) 들어옴`); } catch (e) { _swallow(e); }
    _tmBar(); _tmRender();
  }
}
function _tmSkyDrop(id) {
  delete tmSky.peers[id];
  try { for (let i = traffic.length - 1; i >= 0; i--) if (traffic[i].remote === id && traffic[i].mode === 'sky') traffic.splice(i, 1); } catch (e) { _swallow(e); }
}
// 📻 공용 글 — 같은 하늘의 모든 방(팀)에게
function teamSkyMsg(text) {
  const tx = String(text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80);
  if (!tx || !tmSky.on || !team.room) return false;
  const cs = team.role === 'pilot' ? _tmCs() : _tmNm();
  _tmSkyPub({ k: 'msg', rid: team.room.id, rn: team.room.name, cs, text: tx });
  tmSky.msgs.unshift({ t: Date.now(), cs: '나', rn: '', text: tx }); if (tmSky.msgs.length > 20) tmSky.msgs.pop();
  try { fdrNote(`📻 공용 — ${cs}: ${tx}`); } catch (e) { _swallow(e); }
  _tmRender(); return true;
}
// 같은 하늘의 다른 팀 — 콜사인 · 방 · 기종 · 방위/거리 · 고도(차이) · 속도
function _tmSkyHtml() {
  const L = Object.values(tmSky.peers).sort((a, b) => a.cs.localeCompare(b.cs));
  if (!L.length) return '<span class="tp-none">다른 팀 기체를 기다리는 중… (같은 하늘을 켠 다른 방의 조종사가 보입니다)</span>';
  return L.map(P => {
    let where = '';
    try { const nm = distance(S.lat, S.lon, P.lat, P.lon), br = bearing(S.lat, S.lon, P.lat, P.lon), da = P.alt - (+S.alt || 0); where = ` · ${fmtA(br)}° ${nm.toFixed(1)}NM · ${Math.round(P.alt)}ft(${da >= 0 ? '+' : ''}${Math.round(da)})`; } catch (e) { _swallow(e); }
    return `<div class="as-row tm-sky-row"><i style="color:${P.col}">●</i> ✈ <b>${escHtml(P.cs)}</b> <span class="tp-none">(${escHtml(P.rn || '다른 팀')} · ${escHtml(_tmAcName(P.ac))})${where} · ${Math.round(P.spd)}kt${P.run ? '' : ' · 멈춤'}</span></div>`;
  }).join('');
}
function _tmSkyMsgsHtml() {
  return tmSky.msgs.slice(0, 6).map(x => `<div class="as-row"><b>${escHtml(x.cs)}</b>${x.rn ? ` <span class="tp-none">(${escHtml(x.rn)})</span>` : ''}: ${escHtml(x.text)}</div>`).join('') || '<span class="tp-none">없음</span>';
}

// ── 📍 좌표 전송(전탐사) — 비행계획 좌표 넣기와 같은 방법: LATITUDE ENTRY → LONGITUDE ENTRY → 전송 ──
function teamCoordOpen() {
  team.coordIn = { step: 'LAT', buf: '', lat: null, lon: null, err: '', sent: false };
  _tmCoordRender();
}
function _tmCoordClose() { team.coordIn = null; const w = document.getElementById('team-coord'); if (w) w.style.display = 'none'; }
function teamCoordKey(k) {
  const C = team.coordIn; if (!C) return false;
  C.err = '';
  if (k === 'bk') C.buf = C.buf.slice(0, -1);
  else if (k === 'ent') {
    if (C.step === 'OK') { teamCoordSend(); return true; }
    const v = parseDegrees(C.buf);
    if (!Number.isFinite(v)) C.err = '유효한 값을 입력하세요';
    else if (C.step === 'LAT') { if (v < -90 || v > 90) C.err = '위도 범위: -90 ~ 90'; else { C.lat = v; C.buf = ''; C.step = 'LON'; } }
    else if (v < -180 || v > 180) C.err = '경도 범위: -180 ~ 180';
    else { C.lon = v; C.buf = ''; C.step = 'OK'; }
  } else if (k === 'back') {
    if (C.step === 'LAT') { _tmCoordClose(); return true; }
    C.step = C.step === 'OK' ? 'LON' : 'LAT'; C.buf = ''; C.sent = false;
  } else if (/^[0-9.\- NSEW]$/.test(k) && C.step !== 'OK' && C.buf.length < 16) C.buf += k;
  _tmCoordRender();
  return true;
}
// 가져오기 — 레이더 지정 표적 · EO/IR 시선이 땅(바다)에 닿는 곳 · 기체 자리
function teamCoordFill(src) {
  const C = team.coordIn; if (!C) return false;
  let p = null;
  try {
    if (src === 'tgt' && typeof rdr !== 'undefined' && rdr.tgt) p = msnContacts().find(c => c.id === rdr.tgt) || null;
    else if (src === 'eo') p = eoLosPoint();
    else if (src === 'pos') p = { lat: S.lat, lon: S.lon };
  } catch (e) { _swallow(e); }
  if (!p || !Number.isFinite(p.lat)) { C.err = src === 'tgt' ? '레이더에서 지정한 표적이 없습니다' : src === 'eo' ? 'EO/IR 시선이 땅(바다)에 닿지 않습니다' : '자리를 못 읽었습니다'; _tmCoordRender(); return false; }
  C.lat = +p.lat.toFixed(6); C.lon = +p.lon.toFixed(6); C.buf = ''; C.step = 'OK'; C.err = '';
  _tmCoordRender(); return true;
}
function teamCoordSend() {
  const C = team.coordIn; if (!C || C.step !== 'OK' || !Number.isFinite(C.lat) || !Number.isFinite(C.lon)) return false;
  if (!team.room) { C.err = '방에 들어가 있지 않습니다'; _tmCoordRender(); return false; }
  teamPub({ type: 'coord', to: '*', lat: C.lat, lon: C.lon, nm: _tmNm(), role: team.role, n: ++team.coordN }, true);
  C.sent = true; _tmCoordRender();
  _tmToast(`📍 좌표를 보냈습니다 — ${_tmLL(C.lat, C.lon)}`, 'ok', 3000);
  try { fdrNote(`TEAM WORK 좌표 전송 — ${_tmLL(C.lat, C.lon)}`); } catch (e) { _swallow(e); }
  return true;
}
function _tmLL(lat, lon) {
  try { return sarFmtDdm(lat, lon); } catch (e) { _swallow(e); }
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}
function _tmCoordRender() {
  const C = team.coordIn;
  let w = document.getElementById('team-coord');
  if (!C) { if (w) w.style.display = 'none'; return; }
  if (!w) {
    w = document.createElement('div'); w.id = 'team-coord'; w.className = 'tm-modal'; document.body.appendChild(w);
    w.addEventListener('click', e => {
      if (e.target === w) { _tmCoordClose(); return; }
      const b = e.target.closest('[data-tm]'); if (!b) return;
      const k = b.dataset.tm;
      if (k === 'cx') _tmCoordClose();
      else if (k.startsWith('ck:')) teamCoordKey(k.slice(3));
      else if (k.startsWith('cf:')) teamCoordFill(k.slice(3));
      else if (k === 'csend') teamCoordSend();
      else if (k === 'cnew') teamCoordOpen();
    });
  }
  const title = C.step === 'LAT' ? 'LATITUDE ENTRY' : C.step === 'LON' ? 'LONGITUDE ENTRY' : 'COORDINATE CHECK';
  const hint = C.step === 'LAT' ? '예: 37.4602 (또는 37 27 36.7 N · 아래 가져오기)' : C.step === 'LON' ? '예: 126.4407 (또는 126 26 26.5 E)' : '보낼 좌표를 확인하십시오';
  const pad = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-tm="ck:${n}">${n}</button>`).join('') +
    `<button type="button" data-tm="ck:.">.</button><button type="button" data-tm="ck:0">0</button><button type="button" data-tm="ck:-">−</button>`;
  const latS = Number.isFinite(C.lat) ? C.lat.toFixed(6) : '——', lonS = Number.isFinite(C.lon) ? C.lon.toFixed(6) : '——';
  w.innerHTML = `<div class="tm-box tm-coord-box"><div class="tm-head"><b>📍 좌표 전송</b><button type="button" class="sim-btn" data-tm="cx">✕</button></div>
    <div class="tm-c-title">${title}</div><div class="tm-c-hint">${hint}</div>
    <div class="tm-c-ll"><span class="${C.step === 'LAT' ? 'on' : ''}">LAT ${latS}</span><span class="${C.step === 'LON' ? 'on' : ''}">LON ${lonS}</span></div>
    ${C.step === 'OK' ? `<div class="tm-c-ok">${escHtml(_tmLL(C.lat, C.lon))}${(() => { try { return ` · 기체에서 ${distance(S.lat, S.lon, C.lat, C.lon).toFixed(1)}NM ${fmtA(bearing(S.lat, S.lon, C.lat, C.lon))}°`; } catch (e) { return ''; } })()}</div>
      <div class="tm-c-foot"><button type="button" class="sim-btn" data-tm="ck:back">↩ 고치기</button>${C.sent ? `<button type="button" class="sim-btn" data-tm="cnew">＋ 새 좌표</button><span class="tm-ok">✓ 보냈습니다</span>` : `<button type="button" class="sim-btn on tm-send" data-tm="csend">📤 전송</button>`}</div>`
    : `<div class="tm-c-disp"><span data-tmv="buf">${escHtml(C.buf) || '<i>——</i>'}</span><b class="tm-c-cur">|</b><button type="button" class="sim-btn" data-tm="ck:bk">⬅ BKSP</button></div>
      <div class="tm-c-pad">${pad}</div>
      <div class="tm-c-quick"><button type="button" class="sim-btn" data-tm="cf:tgt">🎯 레이더 지정 표적</button><button type="button" class="sim-btn" data-tm="cf:eo">📷 EO/IR 시선</button><button type="button" class="sim-btn" data-tm="cf:pos">✈ 기체 자리</button></div>
      <div class="tm-c-foot"><button type="button" class="sim-btn" data-tm="ck:back">↩ ${C.step === 'LAT' ? 'Cancel' : 'Back'}</button><button type="button" class="sim-btn on" data-tm="ck:ent">↩ Enter</button></div>`}
    ${C.err ? `<div class="tm-err">${escHtml(C.err)}</div>` : ''}</div>`;
  w.style.display = 'flex';
}
// 글쇠판으로도 넣는다(좌표 창이 떠 있을 때 — 비행 조작 키로 새지 않게)
appKeyOn('cap', e => {
  if (!team.coordIn) return;
  const w = document.getElementById('team-coord'); if (!w || w.style.display === 'none') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  let k = null;
  if (/^[0-9.\-]$/.test(e.key)) k = e.key; else if (/^[nsewNSEW ]$/.test(e.key)) k = e.key.toUpperCase();
  else if (e.key === 'Backspace') k = 'bk'; else if (e.key === 'Enter') k = 'ent'; else if (e.key === 'Escape') k = 'back';
  if (!k) return;
  e.preventDefault(); e.stopImmediatePropagation();
  teamCoordKey(k);
});
// 조종사 쪽 — '좌표가 전송되었습니다.' · [비행계획에 추가]
function _tmCoordRx(m) {
  const lat = +m.lat, lon = +m.lon; if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
  const from = `${TEAM_ROLES[m.role] ? TEAM_ROLES[m.role][0] + ' ' : ''}${String(m.nm || '').slice(0, 24)}`;
  if (team.role !== 'pilot') { _tmToast(`📍 ${from} — 좌표 전송 ${_tmLL(lat, lon)}`, '', 4000); return; }
  team.coordRx = { lat, lon, from, sid: m.id, t: Date.now() };
  _tmCoordCard();
  try { if (typeof sndBeep === 'function') sndBeep(); } catch (e) { _swallow(e); }
  try { fdrNote(`TEAM WORK 좌표 받음 — ${from} ${_tmLL(lat, lon)}`); } catch (e) { _swallow(e); }
}
function teamCoordAdd() {
  const c = team.coordRx; if (!c) return false;
  let n = 0; try { S.wps.forEach(w => { const x = /^RDR(\d+)$/.exec((w && w.ident) || ''); if (x) n = Math.max(n, +x[1]); }); } catch (e) { _swallow(e); }
  const ident = 'RDR' + (n + 1);
  try { pushWP({ ident, lat: c.lat, lon: c.lon }); } catch (e) { _swallow(e); S.wps.push({ ident, lat: c.lat, lon: c.lon }); }
  try { _fplPersist(); } catch (e) { _swallow(e); }
  team.coordRx = null; _tmCoordCard();
  _tmToast(`✈ 비행계획 맨 끝에 ${ident} 을(를) 넣었습니다 — ${_tmLL(c.lat, c.lon)}`, 'ok', 4000);
  try { fdrNote(`TEAM WORK 좌표 → 비행계획 ${ident}`); } catch (e) { _swallow(e); }
  teamPub({ type: 'coordok', to: c.sid, ident, nm: _tmNm() }, true);
  return ident;
}
function _tmCoordCard() {
  let c = document.getElementById('team-coord-card');
  const r = team.coordRx;
  if (!r) { if (c) c.style.display = 'none'; return; }
  if (!c) {
    c = document.createElement('div'); c.id = 'team-coord-card'; c.setAttribute('role', 'alert'); document.body.appendChild(c);
    c.addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b) return; if (b.dataset.tm === 'cadd') teamCoordAdd(); else { team.coordRx = null; _tmCoordCard(); } });
  }
  let far = ''; try { far = ` · 기체에서 ${distance(S.lat, S.lon, r.lat, r.lon).toFixed(1)}NM ${fmtA(bearing(S.lat, S.lon, r.lat, r.lon))}°`; } catch (e) { _swallow(e); }
  c.innerHTML = `<b>📍 좌표가 전송되었습니다.</b><span>${escHtml(r.from)} · ${escHtml(_tmLL(r.lat, r.lon))}${escHtml(far)}</span>` +
    `<div><button type="button" class="sim-btn on" data-tm="cadd">비행계획에 추가</button><button type="button" class="sim-btn" data-tm="cdis">✕</button></div>`;
  c.style.display = 'flex';
}

// ── 🎙 인터콤 — WebRTC(기기끼리 바로 · 양방향) · 신호는 방 글(암호화)로 ──
//   두 사람마다 연결 하나 — id 가 작은 쪽이 먼저 건다. 마이크가 없어도 듣기는 된다(나중에 켜면 그 자리에 소리를 넣는다)
function _tmAudioHost() { let h = document.getElementById('team-audio'); if (!h) { h = document.createElement('div'); h.id = 'team-audio'; h.style.display = 'none'; document.body.appendChild(h); } return h; }
function _tmPc(pid, sid) {
  let r = team.pcs[pid]; if (r) return r;
  if (typeof RTCPeerConnection !== 'function') return null;
  let pc; try { pc = new RTCPeerConnection({ iceServers: RTC_ICE }); } catch (e) { _swallow(e); return null; }
  r = team.pcs[pid] = { pc, sid: sid || _tmMid(), tr: null, au: null, st: 'new', made: Date.now() };
  pc.onicecandidate = e => { if (e.candidate) teamPub({ type: 'rtc', to: pid, k: 'ice', sid: r.sid, c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
  pc.ontrack = e => {
    const au = r.au || (r.au = document.createElement('audio')); au.autoplay = true; au.setAttribute('playsinline', '');
    if (au.parentElement !== _tmAudioHost()) _tmAudioHost().appendChild(au);
    au.srcObject = (e.streams && e.streams[0]) || new MediaStream([e.track]); au.muted = !team.spk;
    const p = au.play(); if (p && p.catch) p.catch(() => { team.needTap = true; _tmBar(); });
    _tmMeterAdd(pid, au.srcObject);
  };
  pc.onconnectionstatechange = () => { r.st = pc.connectionState; _tmRender(); _tmBar(); };
  return r;
}
function _tmPcClose(pid) {
  const r = team.pcs[pid]; if (!r) return;
  delete team.pcs[pid]; delete team.an[pid];
  try { r.pc.close(); } catch (e) { _swallow(e); }
  try { if (r.au) { r.au.srcObject = null; r.au.remove(); } } catch (e) { _swallow(e); }
}
function _tmMicTrack() { try { return team.mic ? team.mic.getAudioTracks()[0] || null : null; } catch (e) { return null; } }
async function _tmOffer(pid) {
  const r = _tmPc(pid); if (!r) return;
  r.tr = r.pc.addTransceiver('audio', { direction: 'sendrecv' });
  const tk = _tmMicTrack(); if (tk) await r.tr.sender.replaceTrack(tk);
  await r.pc.setLocalDescription(await r.pc.createOffer());
  teamPub({ type: 'rtc', to: pid, k: 'offer', sid: r.sid, sdp: r.pc.localDescription.sdp }, true);
}
async function _tmIceFlush(r) {
  const q = team.iceQ[r.sid] || []; delete team.iceQ[r.sid];
  for (const c of q) { try { await r.pc.addIceCandidate(c); } catch (e) { _swallow(e); } }
}
async function _tmRtc(m) {
  if (m.k === 'offer') {
    if (team.pcs[m.id]) _tmPcClose(m.id);   // 다시 거는 것 — 새로 맺는다
    const r = _tmPc(m.id, m.sid); if (!r) return;
    await r.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
    r.tr = r.pc.getTransceivers()[0] || null;
    if (r.tr) { try { r.tr.direction = 'sendrecv'; } catch (e) { _swallow(e); } const tk = _tmMicTrack(); if (tk) await r.tr.sender.replaceTrack(tk); }
    await r.pc.setLocalDescription(await r.pc.createAnswer());
    teamPub({ type: 'rtc', to: m.id, k: 'answer', sid: r.sid, sdp: r.pc.localDescription.sdp }, true);
    await _tmIceFlush(r);
  } else if (m.k === 'answer') {
    const r = team.pcs[m.id]; if (!r || r.sid !== m.sid || r.pc.signalingState !== 'have-local-offer') return;
    await r.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
    await _tmIceFlush(r);
  } else if (m.k === 'ice' && m.c) {
    const r = team.pcs[m.id];
    if (r && r.sid === m.sid && r.pc.remoteDescription) { try { await r.pc.addIceCandidate(m.c); } catch (e) { _swallow(e); } }
    else { const q = team.iceQ[m.sid] || (team.iceQ[m.sid] = []); if (q.length < 60) q.push(m.c); }   // 걸기(offer)보다 먼저 온 것 — 맺은 뒤에 넣는다
  }
}
function _tmVoiceSync() {
  const now = Date.now();
  for (const pid of Object.keys(team.mem)) {
    const r = team.pcs[pid];
    if (team.id < pid) {   // 내가 거는 쪽
      if (!r) { _tmOffer(pid).catch(_swallow); continue; }
      if ((r.st === 'failed' || r.st === 'closed' || (r.st !== 'connected' && now - r.made > 25000)) && now - r.made > 12000) { _tmPcClose(pid); _tmOffer(pid).catch(_swallow); }
    }
  }
  for (const pid of Object.keys(team.pcs)) if (!team.mem[pid]) _tmPcClose(pid);
}
async function teamMic(on) {
  if (!team.room) return false;
  if (on === undefined) on = !team.micOn;
  if (on && !team.mic) {
    try {
      team.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      _swallow(e); _tmToast('🎙 마이크를 쓸 수 없습니다 — 브라우저의 마이크 허용 · 헤드셋(마이크) 연결을 확인하십시오', 'warn', 5000); team.micOn = false; _tmBar(); return false;
    }
    const tk = _tmMicTrack();
    for (const r of Object.values(team.pcs)) { const tr = r.tr || r.pc.getTransceivers()[0]; if (tr && tk) tr.sender.replaceTrack(tk).catch(_swallow); }
    _tmMeterAdd('me', team.mic);
  }
  team.micOn = !!on && !!team.mic;
  try { if (team.mic) team.mic.getAudioTracks().forEach(t => { t.enabled = team.micOn; }); } catch (e) { _swallow(e); }
  _tmHb(); _tmBar(); _tmRender();
  return team.micOn;
}
function teamSpk(on) {
  team.spk = on === undefined ? !team.spk : !!on;
  Object.values(team.pcs).forEach(r => { if (r.au) r.au.muted = !team.spk; });
  if (team.spk) _tmTapPlay();
  _tmBar(); return team.spk;
}
function _tmTapPlay() {   // 자동 재생이 막혔으면(새로 불러 들어온 뒤) 한 번 누르면 듣는다
  if (!team.needTap) return;
  team.needTap = false;
  Object.values(team.pcs).forEach(r => { if (r.au) { const p = r.au.play(); if (p && p.catch) p.catch(() => { team.needTap = true; }); } });
  appAudioResume(team.ac);
  _tmBar();
}
document.addEventListener('pointerdown', () => { if (team.needTap) _tmTapPlay(); }, true);
// 말소리 크기 — 누가 말하는지(이름 옆 🔊) · 내 마이크 막대
function _tmMeterAdd(k, stream) {
  try {
    if (!team.ac) team.ac = appAudioCtx(); if (!team.ac) return;
    const an = team.ac.createAnalyser(); an.fftSize = 512;
    team.ac.createMediaStreamSource(stream).connect(an);
    team.an[k] = { an, buf: new Uint8Array(an.fftSize), lvl: 0 };
  } catch (e) { _swallow(e); }
}
function _tmMeters() {
  for (const k of Object.keys(team.an)) {
    const A = team.an[k]; try { A.an.getByteTimeDomainData(A.buf); } catch (e) { continue; }
    let s = 0; for (let i = 0; i < A.buf.length; i++) { const v = (A.buf[i] - 128) / 128; s += v * v; }
    A.lvl = Math.sqrt(s / A.buf.length);
  }
  team.lvl = team.micOn && team.an.me ? team.an.me.lvl : 0;
}
const _tmTalking = id => { const A = team.an[id]; return !!(A && A.lvl > 0.03); };

// ── 임무별 화면 ──
//   조종사 — 지금 화면 그대로
//   전탐사 — VENDOR 창 하나(Simple · 위 막대 숨김) · 관제사 — ATC 창 하나 · 모니터 — ⊞ 칵핏 | VENDOR | ATC 셋(또는 하나씩)
function _tmLayout() {
  document.body.classList.toggle('team-only', !!team.room && (team.role === 'radar' || team.role === 'atc'));
  document.body.classList.toggle('team-mon', !!team.room && team.role === 'mon');
  if (!team.room) return;
  try {
    if (team.role === 'pilot') return;
    if (typeof simModeOn !== 'undefined' && simModeOn && typeof toggleSimMode === 'function') toggleSimMode(false);   // 따라 보는 임무는 조종하지 않는다
    if (team.role === 'radar') teamView(_tmHasScr('msn') ? 'msn' : 'map');
    else if (team.role === 'atc') teamView('atc');
    else teamView(team.view || 'all');
  } catch (e) { _swallow(e); }
}
function teamView(v) {
  if (team.role === 'mon') team.view = v;   // 모니터가 고른 화면만 기억한다(다른 임무는 늘 제 화면)
  try {
    const solo = typeof _soloActive !== 'undefined' && _soloActive;
    if (v !== 'ck' && solo) exitSolo();   // (Cockpit Mode 도 함께 끝난다)
    if (v === 'ck') { if (typeof simpleOn !== 'undefined' && simpleOn) simpleExit(); _tmCockpit(); }
    else if (v === 'all') {
      if (typeof simpleOn !== 'undefined' && simpleOn) simpleExit();
      setSplitMode(3);
      selectPanel('left', 'm3d', true); selectPanel('mid', _tmHasScr('msn') ? 'msn' : 'pfd', true); selectPanel('right', 'atc', true);
      try { if (!followMode) toggleFollow(); } catch (e) { _swallow(e); }
      try { if (typeof ckpitSet === 'function') ckpitSet(true); } catch (e) { _swallow(e); }
      _tmKick3d();
    } else simpleModeStart(_tmHasScr(v) ? v : 'map');
  } catch (e) { _swallow(e); }
  if (team.room) _tmSave();
  _tmBar();
}
function _tmCockpit() {   // Cockpit Mode 의 1인칭 조종석 시야 — SIM 조종은 켜지 않는다(07a-panels.js cockpitStart 에서 SIM 만 뺀 것)
  window._cockpitOn = true;
  try { if (!followMode) toggleFollow(); } catch (e) { _swallow(e); }
  try { if (!mapHdgUp) toggleMapOrient(); } catch (e) { _swallow(e); }
  try { if (!(_soloActive && _soloCurrent === 'm3d')) panelSolo('m3d'); } catch (e) { _swallow(e); }
  try { if (typeof ckpitSet === 'function') ckpitSet(true); } catch (e) { _swallow(e); }
  try { updateSoloBtn(); } catch (e) { _swallow(e); }
  _tmKick3d();
}
function _tmKick3d() {
  const kick = () => { try { if (typeof _ml3d !== 'undefined' && _ml3d) { _ml3d.resize(); _follow3d(); _ml3d.triggerRepaint(); } } catch (e) { _swallow(e); } };
  kick(); setTimeout(kick, 200); setTimeout(kick, 800);
}
function _tmUnlayout(role) {
  document.body.classList.remove('team-only', 'team-mon');
  if (role === 'pilot') return;
  try {
    if (typeof simpleOn !== 'undefined' && simpleOn) simpleExit();
    if (typeof _soloActive !== 'undefined' && _soloActive) exitSolo();
    if (role === 'mon') setSplitMode(3);
  } catch (e) { _swallow(e); }
}

// ── 박자(0.2초) — 보내기 · 받은 사람 살피기 · 따라 보기 · VENDOR · 음성 ──
setInterval(() => {
  if (!team.room) return;
  const now = performance.now(), wall = Date.now();
  if (team.role === 'pilot') { _tmStSend(now); if (now - team.wdT >= 1000) { team.wdT = now; teamPub(_tmWorld()); } }
  if (wall - team.hbT >= TEAM_HB_MS) _tmHb();
  for (const id of Object.keys(team.mem)) if (wall - team.mem[id].rx > TEAM_GONE_MS) _tmDrop(id, false);
  if (wall - team.annT >= TEAM_ANN_MS) _tmAnnounce();
  if (_tmFollower()) _tmFolApply();
  _tmSkyTick(now);
  _tmVTick(now);
  _tmAtcvSend(now);
  if (wall - team.voiceT >= 2000) { team.voiceT = wall; _tmVoiceSync(); }
  _tmMeters();
  if (now - team.barT >= 400) { team.barT = now; _tmBar(); }
}, TEAM_ST_MS);
// 창을 닫으면 '나감'을 곧바로(미리 암호화해 둔 글)
window.addEventListener('pagehide', () => {
  try { if (team.room && team.byeTxt) { if (team.bc) team.bc.postMessage(team.byeTxt); if (team.link) team.link.pub(_tmRT(), team.byeTxt); } } catch (e) { _swallow(e); }
  try { if (tmSky.on) _tmSkyPub({ k: 'bye' }); } catch (e) { _swallow(e); }
});

// ── 떠 있는 막대(방 안에서 늘) — 방 이름 · 🎙 · 🔊 · 📍 좌표 전송(전탐사) · ⊞ 🛩 🎯 📡(모니터) · 사람들 ──
function _tmBar() {
  let b = document.getElementById('team-bar');
  if (!team.room) { if (b) b.style.display = 'none'; return; }
  if (!b) {
    b = document.createElement('div'); b.id = 'team-bar'; document.body.appendChild(b);
    b.addEventListener('click', e => {
      const x = e.target.closest('[data-tm]'); if (!x) return;
      const k = x.dataset.tm;
      if (k === 'open') toggleTeam(true);
      else if (k === 'mic') teamMic();
      else if (k === 'spk') teamSpk();
      else if (k === 'coord') teamCoordOpen();
      else if (k === 'tap') _tmTapPlay();
      else if (k.startsWith('v:')) teamView(k.slice(2));
    });
  }
  const R = team.room, ppl = Object.values(team.mem).sort((a, c) => a.since - c.since);
  const dots = ppl.map(P => `<span class="tm-p${_tmTalking(P.id) ? ' talk' : ''}" title="${escHtml(P.nm)} — ${TEAM_ROLES[P.role][0]}">${TEAM_ROLES[P.role][1]}${escHtml(P.nm.slice(0, 6))}${P.mic ? '🎙' : ''}</span>`).join('');
  const lv = Math.min(100, Math.round(team.lvl * 400));
  const mv = team.role === 'mon' ? [['all', '⊞'], ['ck', '🛩'], ['msn', '🎯'], ['atc', '📡']].filter(([k]) => k !== 'msn' || _tmHasScr('msn'))
    .map(([k, t]) => `<button type="button" class="sim-btn${team.view === k ? ' on' : ''}" data-tm="v:${k}" title="${{ all: '모두(칵핏 · VENDOR · ATC)', ck: '칵핏', msn: 'VENDOR', atc: 'ATC' }[k]}">${t}</button>`).join('') : '';
  const html = `<button type="button" class="sim-btn tm-room" data-tm="open" title="TEAM WORK — 방 · 참가자 · 임무">👥 ${escHtml(R.name.slice(0, 14))}${R.lock ? ' 🔒' : ''} · ${TEAM_ROLES[team.role][1]}</button>` +
    `<button type="button" class="sim-btn tm-mic${team.micOn ? ' live' : ''}" data-tm="mic" title="인터콤 마이크 — 켜면 방 안 모두에게 들립니다(양방향)">🎙 ${team.micOn ? 'ON' : 'OFF'}<i style="width:${lv}%"></i></button>` +
    `<button type="button" class="sim-btn${team.spk ? '' : ' off'}" data-tm="spk" title="듣기 켜기 · 끄기">${team.spk ? '🔊' : '🔇'}</button>` +
    (team.needTap ? `<button type="button" class="sim-btn tm-tap" data-tm="tap">🔈 눌러서 듣기</button>` : '') +
    (team.role === 'radar' ? `<button type="button" class="sim-btn tm-coord-btn" data-tm="coord" title="좌표를 넣어 조종사에게 보냅니다(비행계획 좌표 넣기와 같은 방법)">📍 좌표 전송</button>` : '') + mv +
    (tmSky.on ? `<button type="button" class="sim-btn tm-sky" data-tm="open" title="같은 하늘 — 다른 팀(방) 기체 · 📻 공용 글">🌐 ${Object.keys(tmSky.peers).length}</button>` : '') +
    appHookPipe('teamBarHtml', '') +   // 📻 무전 PTT(72-radio)
    `<span class="tm-ppl">${dots || '<i>혼자</i>'}</span>`;
  domSet(b, 'html', html);
  b.style.display = 'flex';
}

// ── 👥 창 — 방 목록 · 만들기 · 들어가기 / 방 안: 참가자 · 임무 · 인터콤 · 나가기 ──
const _teamWin = appModal('team-wrap', {
  cls: 'diag-like crew-wrap tm-wrap', attr: 'tm',
  onClick: (k, b, e, w) => _tmClick(b, w).catch(er => { team.err = (er && er.message) || '들어가지 못했습니다'; _tmRender(true); }),
  init(w) {
    w.addEventListener('input', e => { const i = e.target.closest('[data-tmv="nm"]'); if (i) { team.nm = i.value.slice(0, 24); lsSet('teamName', team.nm); } });
    w.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const i = e.target.closest('input'); if (!i) return; const b = i.closest('.set-row, .tm-room-row'); const go = b && b.querySelector('[data-tm="create"], [data-tm^="go:"], [data-tm="skysend"]'); if (go) { e.preventDefault(); go.click(); } });
  },
  onOpen() { team.err = ''; _tmLobbyOpen(true); _tmRender(true); },
  onClose: () => _tmLobbyOpen(false),   // 방 목록 듣기를 그친다(✕ · 배경 · Esc · 단추)
});
function toggleTeam(force) { return _teamWin.toggle(force); }
// ✈ 협동 비행(🧰 도구 · 기능 찾기 · ATC 단추) — 이 창의 🌐 같은 하늘 칸(방 밖이면 방 만들기의 🌐 · 켠 채로) · role — 방 밖이면 그 임무로
function teamSkyOpen(role) {
  if (!team.room && TEAM_ROLES[role]) team.role = role;
  toggleTeam(true);   // (열려 있어도 다시 그린다)
  const w = document.getElementById('team-wrap'), el = w && w.querySelector(team.room ? '[data-tmv="sky"], [data-tmv="nosky"]' : '.tm-sky-chk');
  const row = el && el.closest('.set-row'); if (!row) return false;
  if (!team.room) row.querySelector('[data-tmv="rsky"]').checked = true;
  row.classList.remove('tm-focus'); void row.offsetWidth; row.classList.add('tm-focus');   // 3초 동안 옅어지는 테두리(CSS — 박자 없이)
  try { row.scrollIntoView({ block: 'center' }); } catch (e) { _swallow(e); }
  return true;
}
async function _tmClick(b, w) {
  const k = b.dataset.tm; team.err = '';
  if (k.startsWith('role:')) {
    const r = k.slice(5); if (!TEAM_ROLES[r]) return;
    const changed = r !== team.role; team.role = r; lsSet('teamRole', r);
    if (team.room && changed) { _tmUnlayout(''); team.buf = []; team.vMaster = null; team.atcAptFor = null; _tmSave(); _tmHb(); _tmAnnounce(); _tmLayout(); }
    _tmRender(true); _tmBar(); return;
  }
  if (k === 'create') {
    const nm = w.querySelector('[data-tmv="rname"]'), pw = w.querySelector('[data-tmv="rpw"]'), cs = w.querySelector('[data-tmv="rcs"]'), sk = w.querySelector('[data-tmv="rsky"]');
    const p = pw ? pw.value : ''; if (pw) pw.value = '';
    await teamCreate(nm ? nm.value : '', p, { cs: cs ? cs.value : '', sky: sk ? sk.checked : true });
    toggleTeam(false); return;
  }
  if (k.startsWith('pick:')) { team.pick = team.pick === k.slice(5) ? null : k.slice(5); _tmRender(true); setTimeout(() => { const i = w.querySelector('[data-tmv="jpw"]'); if (i) i.focus(); }, 30); return; }
  if (k.startsWith('go:')) {
    const r = team.rooms[k.slice(3)]; if (!r) throw new Error('방이 닫혔습니다');
    let pw = ''; if (r.lock) { const i = w.querySelector('[data-tmv="jpw"]'); pw = i ? i.value : ''; if (i) i.value = ''; if (!pw) { team.pick = r.id; throw new Error('비밀번호를 넣으십시오'); } }
    const res = await teamJoin(r, { pw });
    team.pick = null;
    if (res !== 'reload') toggleTeam(false);
    return;
  }
  if (k === 'leave') { teamLeave(); _tmRender(true); return; }
  if (k === 'mic') { await teamMic(); return; }
  if (k === 'spk') { teamSpk(); _tmRender(true); return; }
  if (k === 'coord') { toggleTeam(false); teamCoordOpen(); return; }
  if (k === 'relayout') { _tmLayout(); return; }
  if (k.startsWith('skyq:')) { teamSkyMsg(TEAM_QUICK[+k.slice(5)]); return; }
  if (k === 'skysend') { const i = w.querySelector('[data-tmv="skymsg"]'); if (i && teamSkyMsg(i.value)) i.value = ''; return; }
}
function _tmRender(full) {
  const w = document.getElementById('team-wrap'); if (!w || w.style.display !== 'flex') return;
  // 틀(방 안/밖 · 임무 · 마이크 · 오류)이 그대로면 목록 · 참가자 칸만, 그것도 바뀐 때만 고친다 — 누르는 사이 단추가 바뀌거나 적는 칸이 지워지지 않게
  const sig = [team.room ? team.room.id : '', team.role, team.micOn, team.spk, team.err, team.pick].join('|');
  if (!full && w.dataset.sig === sig) {
    const L = w.querySelector('[data-tmv="list"]'), P = w.querySelector('[data-tmv="ppl"]'), K = w.querySelector('[data-tmv="sky"]'), M = w.querySelector('[data-tmv="skymsgs"]');
    if (L && !L.querySelector('input:focus')) { domSet(L, 'html', _tmListHtml()); }
    if (P) domSet(P, 'html', _tmPplHtml());
    if (K) domSet(K, 'html', _tmSkyHtml());
    if (M) domSet(M, 'html', _tmSkyMsgsHtml());
    return;
  }
  if (!full && w.querySelector('input:focus')) return;   // 적는 중에는 칸을 다시 그리지 않는다
  w.dataset.sig = sig;
  const roles = Object.keys(TEAM_ROLES).map(r => `<button type="button" class="sim-btn${team.role === r ? ' on' : ''}" data-tm="role:${r}" title="${TEAM_ROLE_TIP[r]}">${TEAM_ROLES[r][1]} ${TEAM_ROLES[r][0]}</button>`).join('');
  const head = `<div class="set-bar"><b>👥 TEAM WORK${team.room ? ` — ${escHtml(team.room.name)}${team.room.lock ? ' 🔒' : ''}` : ''}</b>${rtcStHtml()}<button type="button" class="sim-btn" data-tm="x">✕</button></div>`;   // 🛰 중계 상태(74-relay.js)
  const err = team.err ? `<div class="set-row"><span></span><div class="err">${escHtml(team.err)}</div></div>` : '';
  const lh = team.room ? '' : _tmListHtml(), ph = team.room ? _tmPplHtml() : '';
  let body;
  if (!team.room) {
    body = `<div class="set-row"><span>내 이름</span><div><input type="text" data-tmv="nm" maxlength="24" value="${escHtml(team.nm)}" placeholder="${escHtml(_tmNm())}"></div></div>
      <div class="set-row"><span>임무</span><div>${roles}</div></div>
      <div class="set-row"><span></span><div class="tm-tip">${TEAM_ROLES[team.role][1]} ${TEAM_ROLE_TIP[team.role]}</div></div>
      ${err}
      <div class="set-row"><span>방 목록</span><div data-tmv="list" class="as-list">${lh}</div></div>
      <div class="set-row"><span>방 만들기</span><div><input type="text" data-tmv="rname" maxlength="40" placeholder="방 이름(예: 부산 해상순찰)"><input type="text" data-tmv="rcs" maxlength="24" autocomplete="off" placeholder="항공기 콜사인(비우면 ${escHtml(_tmCsClean((typeof appSet !== 'undefined' && appSet.callsign) || '') || 'Coastguard zero one')})"><input type="password" data-tmv="rpw" maxlength="40" autocomplete="new-password" placeholder="비밀번호(걸지 않아도 됩니다)"><label class="tm-sky-chk" title="켜면 같은 하늘을 켠 다른 방(팀)의 기체가 서로 보입니다"><input type="checkbox" data-tmv="rsky" checked> 🌐 같은 하늘 — 다른 팀과 함께 날기</label><button type="button" class="sim-btn on" data-tm="create">방 만들기</button></div></div>
      <div class="set-note">방 하나가 한 팀(항공기 한 대)입니다 — 만들 때 정한 콜사인이 그 방 기체(먼저 들어온 조종사)의 콜사인이 되고, 🌐 같은 하늘을 켠 방끼리는 서로의 기체가 3D · 지도 · TCAS · ATC 에 보이며 📻 공용 글과 관제 지시를 주고받습니다. 방 목록은 이 앱을 연 누구에게나 보이고, 🔒 방은 비밀번호가 있어야 들어갑니다. 방 안의 자리 · 화면 · 좌표 · 음성 신호는 방 열쇠로 암호화해 공개 인터넷 중계로 주고받습니다(비밀번호 방의 열쇠는 비밀번호로 만들고, 비밀번호는 어디에도 저장하지 않습니다). 인터콤 음성은 기기끼리 바로 잇습니다(WebRTC) — 일부 회사 · 기관 · 휴대폰망에서는 막힐 수 있습니다. 헤드셋을 쓰면 소리가 되울리지 않습니다.</div>`;
  } else {
    const R = team.room, myCs = team.role === 'pilot' ? _tmCs() : '';
    const quick = TEAM_QUICK.map((q, i) => `<button type="button" class="sim-btn" data-tm="skyq:${i}">${escHtml(q)}</button>`).join('');
    const skyRows = R.sky ? `<div class="set-row"><span>🌐 같은 하늘</span><div data-tmv="sky" class="as-list">${_tmSkyHtml()}</div></div>
      <div class="set-row"><span>📻 공용</span><div><div class="tm-sky-q">${quick}</div><div class="tm-sky-in"><input type="text" data-tmv="skymsg" maxlength="80" placeholder="다른 팀에 보낼 말"><button type="button" class="sim-btn" data-tm="skysend">보내기</button></div><div data-tmv="skymsgs" class="as-list">${_tmSkyMsgsHtml()}</div></div></div>`
      : `<div class="set-row"><span>🌐 같은 하늘</span><div class="tp-none" data-tmv="nosky">이 방은 다른 방과 하늘을 함께 쓰지 않습니다(방을 만들 때 고릅니다)</div></div>`;
    body = `<div class="set-row"><span>나</span><div><b>${escHtml(_tmNm())}</b> · ${TEAM_ROLES[team.role][1]} ${TEAM_ROLES[team.role][0]} · ${escHtml(_tmAcName(AC_TYPE))}${myCs ? ` · ✈ <b>${escHtml(myCs)}</b>` : ''}${R.cs ? ` <span class="tp-none">(방 콜사인 ${escHtml(R.cs)})</span>` : ''}</div></div>
      <div class="set-row"><span>임무 바꾸기</span><div>${roles}</div></div>
      ${err}
      <div class="set-row"><span>참가자</span><div data-tmv="ppl" class="as-list">${ph}</div></div>
      ${skyRows}${appHookPipe('teamRoomHtml', '', R)}
      <div class="set-row"><span>인터콤</span><div><button type="button" class="sim-btn${team.micOn ? ' on' : ''}" data-tm="mic">🎙 마이크 ${team.micOn ? '끄기' : '켜기'}</button><button type="button" class="sim-btn" data-tm="spk">${team.spk ? '🔊 듣는 중' : '🔇 듣기 꺼짐'}</button></div></div>
      <div class="set-row"><span>화면</span><div>${team.role === 'radar' ? '<button type="button" class="sim-btn" data-tm="coord">📍 좌표 전송</button>' : ''}<button type="button" class="sim-btn" data-tm="relayout">↺ 임무 화면으로 다시</button><button type="button" class="sim-btn tm-leave" data-tm="leave">🚪 방 나가기</button></div></div>
      <div class="set-note">${TEAM_ROLES[team.role][1]} ${TEAM_ROLE_TIP[team.role]}. 전탐사와 조종사(기체)의 VENDOR 는 같이 움직입니다 — 마지막에 만진 쪽이 이끕니다.${R.sky ? ' 🌐 같은 하늘에는 기체 자리 · 비행계획(수색 항로) · 콜사인 · 기종 · 방 이름과 📻 공용 글만 나갑니다(암호화하지 않으니 비밀은 적지 마십시오 — 방 안의 화면 · 좌표 · 음성은 그대로 방 열쇠로 암호화).' : ''}</div>`;
  }
  w.innerHTML = `<div class="set-box diag-box tm-box">${head}${body}</div>`;
  const L = w.querySelector('[data-tmv="list"]'), P = w.querySelector('[data-tmv="ppl"]');
  if (L) L._ds = { html: lh }; if (P) P._ds = { html: ph };   // 방금 넣은 글 — 다음 갱신(domSet)이 같은 글을 다시 쓰지 않게
}
function _tmListHtml() {
  const L = teamRooms();
  if (!L.length) return '<span class="tp-none">열린 방이 없습니다 — 아래에서 만드십시오(인터넷 중계에 잇는 중일 수도 있습니다)</span>';
  return L.map(r => {
    const rl = Object.keys(TEAM_ROLES).filter(k => r.roles[k] > 0).map(k => `${TEAM_ROLES[k][0]} ${r.roles[k]}`).join(' · ');
    const mine = team.room && team.room.id === r.id;
    const pw = !mine && r.lock && team.pick === r.id ? `<input type="password" data-tmv="jpw" maxlength="40" autocomplete="off" placeholder="비밀번호">` : '';
    const go = mine ? '<span class="ok">들어와 있음</span>' : (r.lock && team.pick !== r.id ? `<button type="button" class="sim-btn" data-tm="pick:${r.id}">🔒 들어가기</button>` : `<button type="button" class="sim-btn on" data-tm="go:${r.id}">들어가기</button>`);
    return `<div class="as-row tm-room-row">${r.lock ? '🔒' : '🔓'} <b>${escHtml(r.name)}</b>${r.cs ? ` ✈ <b class="tm-cs">${escHtml(r.cs)}</b>` : ''}${r.sky ? ' <span title="같은 하늘 — 다른 팀과 함께 납니다">🌐</span>' : ''} <span class="tp-none">· ${r.n}명${rl ? ' (' + escHtml(rl) + ')' : ''}${r.ac ? ' · ' + escHtml(_tmAcName(r.ac)) : ''}</span> ${pw}${go}</div>`;
  }).join('');
}
function _tmPplHtml() {
  const me = `<div class="as-row">${TEAM_ROLES[team.role][1]} <b>${escHtml(_tmNm())}</b> (나 · ${TEAM_ROLES[team.role][0]})${team.micOn ? ' 🎙' : ''}</div>`;
  return me + Object.values(team.mem).sort((a, c) => a.since - c.since).map(P => {
    const r = team.pcs[P.id], vs = !r ? '' : r.st === 'connected' ? ' · <span class="ok">음성 연결</span>' : r.st === 'failed' ? ' · <span class="warn">음성 못 이음</span>' : ' · <span class="tp-none">음성 잇는 중</span>';
    return `<div class="as-row">${TEAM_ROLES[P.role][1]} <b>${escHtml(P.nm)}</b> (${TEAM_ROLES[P.role][0]}${P.ac ? ' · ' + escHtml(_tmAcName(P.ac)) : ''})${P.mic ? ' 🎙' : ''}${_tmTalking(P.id) ? ' 🔊' : ''}${vs}</div>`;
  }).join('');
}
// 목록 창이 열려 있으면 1초마다(오래된 방은 목록에서 빠진다)
setInterval(() => { if (team.lobby) _tmRender(false); }, 1000);

// ── 시작 — 이 탭을 새로 불렀으면 들어가 있던 방으로(teamAuto) ──
(function teamBoot() {
  const t = setInterval(() => {
    if (window.gateLocked) return;
    clearInterval(t);
    setTimeout(() => {
      let auto = null; try { auto = JSON.parse(sessionStorage.getItem('teamAuto') || 'null'); } catch (e) { auto = null; }
      // 그 사이 손으로 방에 들었으면(창을 열자마자 방을 만들었다) 그대로 둔다 — 다시 들면 제 방을 나갔다 들어와 다른 팀에 '떠남 · 들어옴'이 갔다
      if (auto && auto.info && auto.key && Date.now() - (auto.t || 0) < 12 * 3600e3 && !team.room) {
        if (TEAM_ROLES[auto.role]) team.role = auto.role;
        if (auto.view) team.view = auto.view;
        teamJoin(auto.info, { key: auto.key, auto: true }).catch(e => { _swallow(e); try { sessionStorage.removeItem('teamAuto'); } catch (er) { _swallow(er); } });
      }
      team.booted = true;   // 지난 방 다시 들기를 보았다(검사는 이것을 기다린다)
    }, 900);
  }, 200);
})();
try { if (typeof HELP_ITEMS !== 'undefined') HELP_ITEMS.push(['👥 TEAM WORK', '🧰 도구 → 👥 TEAM WORK 에서 방을 만들거나 목록에서 골라 들어간다. 임무 — 조종사 · 전탐사(VENDOR 만) · 관제사(ATC 만) · 모니터(칵핏 · VENDOR · ATC). 🎙 로 서로 말하고(양방향), 전탐사는 📍 좌표 전송으로 조종사 비행계획에 좌표를 보낸다.']); } catch (e) { _swallow(e); }
try { appRegister({ toggleTeam, teamSkyOpen }); } catch (e) { _swallow(e); }
