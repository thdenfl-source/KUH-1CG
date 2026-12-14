'use strict';
// ══════════════════════════════════════════════════════
// 기종(aircraft type) — 시작 화면(비밀번호를 넣은 뒤)에서 기종을 고른다.
//   aw189 : KUH-1CG(흰수리 · 내부 이름 aw189) — 기본. 유리 조종석(PFD · MFD 넷 · 쌍발)
//   b206  : Bell 206B-3 JetRanger — 단발 · 아날로그 원형 계기판(25-b206panel.js)
//   r22   : R22 — 단발 터빈 · 아날로그 계기판(한서대 훈련기 HL9169 · HL9175 사진의 배치 · 25-b206panel.js r22Draw).
//           Bell 206 과 같은 갈래(family) — 엔진 · 시동 · 연료 · 하부 콘솔 무전 · 컬렉티브 · SIM 을 함께 쓰고,
//           이름 · 성능(00-params.js r22Perf) · 한계 · 무게 · 계기판 배치만 다르다. acIs('b206') 는 R22 에서도 참.
//   cn235 : CN-235-220 — 고정익(쌍발 터보프롭). 호버가 없고 날개 양력 · 프로펠러 추력으로 난다(42-cn235.js).
//           Collins EFIS(EADI · EHSI) · 엔진 계기 판 · 페데스탈(파워 · 컨디션 · 플랩 · 착륙장치). CDU · FCP 는 흰수리 것을 쓴다.
//   as565 : AS565MB Panther(팬더) — 쌍발(Arriel 2C) · 4날개 주로터 · 페네스트론 · 접이식 바퀴 · 아날로그 계기판 + CAUTION ADVISORY PANEL 7 Alpha
//           (48-panther.js). 비행 모델 · AFCS · 엔진 계통은 흰수리 것을 쓰고(갈래 없음 — 흰수리 기본 갈래로 간다) VNE 155kt ·
//           계기판 · 하부 콘솔(무전 스택 · ARC-210) · 3D 모형(해경 도색)만 다르다. UPPER CONSOLE · SYSTEM(유리 MFD) · Vendor 는 없다.
//   ka32  : Ka-32C(해양경찰 · 쌍발 TV3-117 · 동축 반전 로터 — 꼬리로터 없음 · 쌍꼬리날개 · 바퀴 넷) — 계기판(62-ka32.js — 사진 배치:
//           기장 · 부조종사 아날로그 계기(km/h · m · m/s) · 가운데 EFIS PFD · 엔진 막대 화면) · 3D 모형만 다르고, 비행 모델 · 계통 · CDU ·
//           콘솔은 흰수리 것을 쓴다(갈래 없음 — 팬더처럼). SYSTEM(유리 MFD 계통 화면)은 없다.
//   s92   : S-92A(해양경찰 · 쌍발 CT7-8A · 4날개 주로터 · 접이식 바퀴) — 흰수리 갈래(family 'aw189'): 유리 PFD · SYSTEM · CDU · 비행 모델 ·
//           계통(상부 · 하부 콘솔 스위치 상태)을 함께 쓰고, 조종석(DU 다섯 · 차양 주의등 · 예비 계기) · 오버헤드 · 페디스털 그림 ·
//           사이클릭 · 컬렉티브 · 3D 모형 · 성능(00-params.js s92Perf)만 다르다(63-s92.js · 63b-s92con.js · 15c-heli3d-s92.js).
//   (흰수리 전탐석 — 따로 기종을 두지 않는다: 흰수리면 창 위 탭 'Vendor' 로 전탐석(37-mission.js)을 어느 창에나 띄운다 ·
//    예전 기종 값 'kuhm'(LOFT) 은 흰수리로 읽는다)
// (SHINE 저장소에서 만들어 가져왔다 — SHINE 은 b206 이 기본)
// 고르는 길: 시작 화면(00-gate.js 기종 버튼) · 주소 ?ac=b206|aw189 · localStorage 'shineAc'.
// 이 파일은 00-edition.js 바로 뒤(index.html <head>)에 읽힌다 — 다른 파일은 acIs('b206') 로 가른다.
// 기종을 바꾸면 다시 불러온다(화면 틀이 기종마다 달라 한 번에 만드는 것이 간단하다).
// ══════════════════════════════════════════════════════
const AC_TYPES = {
  b206:  { name: 'Bell 206B-3', full: 'Bell 206B-3 JetRanger', engines: 1 },
  aw189: { name: 'KUH-1CG',     full: 'KUH-1CG (흰수리)',        engines: 2 },
  r22:   { name: 'R22',         full: 'R22 (단발 터빈 훈련기)',    engines: 1, family: 'b206' },
  as565: { name: 'AS565MB',     full: 'AS565MB Panther (해양경찰 팬더 · 쌍발)', engines: 2 },
  s92:   { name: 'S-92',        full: 'S-92A (해양경찰 · 쌍발 CT7-8A)', engines: 2, family: 'aw189' },
  ka32:  { name: 'KA-32',       full: 'Ka-32C (해양경찰 · 동축 반전 로터 · 쌍발)', engines: 2 },
  cn235: { name: 'CN-235',      full: 'CN-235-220 (해양경찰 고정익 · 쌍발 터보프롭)', engines: 2, fixed: true },
  md500: { name: '500MD', full: '500MD Defender (육군 · 단발 터빈)', engines: 1, family: 'b206' },
};
const AC_PREF = 'shineAc';
// KUH-1CG 저장소(HUMS 분석 · Cockpit Mode 전용)는 흰수리 하나뿐 — 주소 · 저장값과 상관없이 늘 aw189
const AC_TYPE = 'aw189';
// 갈래까지 본다 — R22 는 Bell 206 갈래(acIs('b206') 도 참). 그 기종만 가리려면 acExact
function acIs(k) { return AC_TYPE === k || AC_TYPES[AC_TYPE].family === k; }
function acExact(k) { return AC_TYPE === k; }
// 고정익인가(CN-235) — 기종 표의 fixed 로 본다. 여러 공용 파일이 부르므로 늦게 읽는 기종 파일(42-cn235)이 아니라 여기에 둔다(최적화 4)
function acFixedWing() { return !!AC_TYPES[AC_TYPE].fixed; }
function acR22() { return AC_TYPE === 'r22'; }
// 이 기종에 있는 화면인가 — Bell 206 은 CDU(· 비행계획 창) · UPPER CONSOLE · SYSTEM 이 없다(무전 · 항법은 LOWER CONSOLE 의 항공전자 스택)
function acScrOk(k) { if (k === 'pwr') return false;   // PWR(동력-속도 곡선) 창은 뺐다
  if (k === 'cdu' || k === 'plan') return (acIs('aw189') && AC_TYPE !== 's92') || acIs('ka32');   // CDU(· 비행계획) 창은 흰수리 · KA-32(가운데 콘솔 CDU — 사진) · S-92 는 없다(항법 · 무전은 페디스털 RTU · FMS)
  if (acIs('ka32') && k === 'sysp') return false;   // KA-32 — 유리 MFD 계통 화면이 없다(엔진은 가운데 막대 화면 · 62-ka32.js)
  if (k === 'arc') return false;   // ARC-210 창은 두지 않는다 — 팬더는 하부 콘솔에서 · CN-235 는 CONSOLE 의 V/UHF 칸을 눌러 띄움 창(49-arc210.js arcPop)
  if (k === 'povhd') return acIs('as565');   // 팬더 오버헤드(48-panther.js)   // ARC-210(49-arc210.js) — 팬더 · CN-235
  if (acIs('as565') && (k === 'ovhd' || k === 'sysp' || k === 'msn' || /^cn/.test(k))) return false;   // 팬더 — 유리 MFD 계통 · 상부 콘솔 · 전탐석이 없다   // PWR(동력-속도 곡선 · 46-pwrcurve.js) — 회전익
  if (k === 'msn' || k === 'atc') return false;   // 🎯 탑재장비(전탐석) · 📡 ATC 창은 이 저장소에 없다
  if (acIs('cn235') && (k === 'ovhd' || k === 'sysp' || k === 'lcon')) return false; if (/^cn/.test(k)) return acIs('cn235'); return !(acIs('b206') && (k === 'cdu' || k === 'plan' || k === 'ovhd' || k === 'sysp')); }   // Vendor(전탐석) — 흰수리만   // SYSTEM(MFD 계통 화면)도 없다
function acInfo() { return AC_TYPES[AC_TYPE]; }
// 기종을 바꾼다 — 적어 두고 다시 불러온다(주소의 ?ac= 는 걷어 낸다 · 그것이 저장값을 이기므로)
// extra — 다시 불러올 주소에 함께 실을 값(00-gate.js 넘겨주기: h · start). 넘겨주기가 있으면 기종도 주소(?ac=)에 실어
//   (다시 불러오기 바로 앞에 적은 저장소는 브라우저가 미처 적지 못해 사라질 수 있다 — 기종 · 고른 화면 · 잠금 풀림이 사라져
//    Cockpit Mode 를 골랐는데 분할 화면에 갇히거나 비밀번호를 다시 묻던 일) · 저장소가 적힐 틈을 조금 두고 다시 부른다
function setAircraftType(k, reload = true, extra = null) {
  if (!AC_TYPES[k]) return false;
  try { localStorage.setItem(AC_PREF, k); } catch (e) { /* 이번만 */ }
  if (reload && k !== AC_TYPE) {
    try {
      const u = new URL(location.href); u.searchParams.delete('ac');
      if (extra) { u.searchParams.set('ac', k); Object.keys(extra).forEach(q => u.searchParams.set(q, extra[q])); }
      const go = () => location.replace(u.toString());
      if (extra) setTimeout(go, 200); else go();
    } catch (e) { location.reload(); }
  }
  return true;
}
try { document.documentElement.classList.add('ac-' + AC_TYPE); if (AC_TYPES[AC_TYPE].family) document.documentElement.classList.add('ac-' + AC_TYPES[AC_TYPE].family); } catch (e) { /* 그만 */ }
// 5 늦게 읽기 — 기종 전용 파일(00-acload.js)은 document.write 로 차례대로 읽히지만, 파일 사이사이에 타이머 · 그림 박자가 돌 수 있다.
//   그때 뒤 파일의 함수를 부르면 아직 없다(S-92 DU 메뉴가 HLTH · UTIL 없이 굳은 일 — 63d-s92du.js).
//   acReady() — 페이지의 모든 파일을 다 읽었는가(그 전에 만든 것은 굳히지 말고 다시 만든다) · 다 읽으면 'acready' 신호
function acReady() { return document.readyState !== 'loading'; }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { try { window.dispatchEvent(new Event('acready')); } catch (e) { /* 그만 */ } }, { once: true });
