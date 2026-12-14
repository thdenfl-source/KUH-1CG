'use strict';
// ══════════════════════════════════════════════════════
// 90-kuh.js — KUH-1CG 저장소(흰수리 정비 관리 · HUMS 분석 전용)만의 손질. 맨 마지막에 읽힌다.
//   이 저장소는 shinesong(종합 시뮬레이터)에서 흰수리(aw189)만 떼어 왔다 — 다른 기종 · ATC 관제석 · 🎯 탑재장비(전탐석) 창은 뺐다.
//   시작 화면은 둘뿐이다(index.html #gate-mode):
//     🔧 MAINTENANCE — HUMS 자료 분석(28b-hums.js maintOpen → 80-maint*)
//     Cockpit Mode  — HUMS 재생 조종석: 비행 시뮬레이터로 날지 않는다. HUMS 기록을 열면 그 값대로 조종석 계기
//                     (PFD · 엔진 칸 · SYSTEM · 로터 · 소리)가 움직인다 — 강평 3D 다시 보기(28-debrief.js dbfReplay)를 조종석에서 쓴다.
//   (조종 · 비행 모델 파일은 아직 저장소에 남아 있다 — 조종석 그림 · 계기가 그 상태(S)를 읽기 때문. 여기서 멈춰 두고 단추를 감춘다)
// ══════════════════════════════════════════════════════
(() => {
  appStyleAdd('kuh', String.raw`
/* 시뮬레이터 조종 단추 — 이 저장소에서는 날지 않는다(SHIP · SAR · PAUSE · 화면 조종간 · GYRO · 회전익 특성 · 시작 위치 · GOD · 분할화면) */
#ship3d-btn, #sar3d-btn, #fly3d-btn, #vstick-btn, #gyro-btn, #rotor-3d, #startpos3d-btn, #ck-god-btn, #ctl3d #solo-half-btn, .ck-mode-tab { display: none !important; }
/* 🛩 HUMS 재생 — 조종석 가운데 위의 작은 창(재생 중에는 숨고 강평의 재생 막대가 아래에 뜬다) */
#kuh-hp { position: fixed; z-index: 900; left: 50%; top: 12px; transform: translateX(-50%); display: none; flex-direction: column; gap: 6px;
  max-width: min(560px, calc(100vw - 24px)); padding: 10px 12px; border-radius: 10px; background: rgba(8, 16, 24, 0.92); border: 1px solid #2c4a63;
  color: #d8e6f0; font: 13px -apple-system, 'Segoe UI', 'Malgun Gothic', Arial, sans-serif; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5); }
#kuh-hp.show { display: flex; }
#kuh-hp b { font-size: 14px; color: #fff; }
#kuh-hp small { color: #8fa9bd; line-height: 1.45; }
#kuh-hp .kuh-hp-row { display: flex; flex-wrap: wrap; gap: 6px; }
#kuh-hp .kuh-hp-row button { flex: 1 1 auto; padding: 7px 10px; }
`);

  const kuh = { rows: null, shown: null };
  // 비행은 멈춘다 — 시뮬레이터가 돌면 계기가 HUMS 가 아니라 시뮬의 값을 보인다
  function kuhHold() { try { if (S.running) { S.running = false; updateFlyBtns(); } } catch (e) { _swallow(e); } }

  // HUMS 파일 고르기 — zip(HUMS 폴더 통째) · MFLIT.HSD(+ INDEX.INX) · GPX(강평 저장본)
  function kuhHumsOpen() { kuhHold(); dbfPickAny(); }
  // 저장한 비행 · 강평 창(▶ 3D 다시 보기)
  function kuhFlights() { kuhHold(); dbfOpen(); }

  function _hpEl() {
    let el = document.getElementById('kuh-hp');
    if (el) return el;
    el = document.createElement('div'); el.id = 'kuh-hp';
    el.innerHTML = `<b>🛩 HUMS 재생 — 흰수리 KUH-1CG</b>
      <small>HUMS 기록(zip · MFLIT.HSD)을 열면 그 비행의 자세 · 속도 · 고도 · 엔진 값(TQ · NG · NP · TOT · NR)대로 조종석 계기가 움직입니다.
        자료는 이 기기 안에서만 읽습니다.</small>
      <div class="kuh-hp-row">
        <button type="button" class="sim-btn" data-act="kuhHumsOpen">📂 HUMS 열기</button>
        <button type="button" class="sim-btn" data-act="kuhFlights">📋 저장한 비행 · 강평</button>
        <button type="button" class="sim-btn" data-act="goStartScreen">🔧 MAINTENANCE</button>
      </div>`;
    document.body.appendChild(el);
    return el;
  }

  // 조종석이 뜨면 — 비행을 멈추고, 재생 중이 아니면 🛩 HUMS 재생 창을 띄운다.
  //   새 HUMS 를 열면(강평에 올라가면 — fdr.rows 가 바뀐다) 열린 창을 닫고 곧바로 조종석에서 다시 보기를 시작한다
  //   (🔧 MAINTENANCE 의 🎬 그 순간 — 28b-hums.js humsDbfWatch 가 그 시각으로 옮긴 뒤 여기서 재생을 건다)
  frameOn('kuhHums', () => {
    if (window.gateLocked || !window.vfrStartDone) return;
    if (!window._cockpitOn && !(typeof _rp !== 'undefined' && _rp.on)) { try { cockpitStart(); } catch (e) { _swallow(e); } }   // 조종석을 나가면 다시 조종석으로(이 저장소에는 다른 화면이 없다)
    const rp = typeof _rp !== 'undefined' && _rp.on;
    if (!rp) kuhHold();
    if (!rp && _dbf.loaded && fdr.rows !== kuh.rows && fdr.rows.length >= 2) {
      kuh.rows = fdr.rows;
      document.querySelectorAll('#hums-wrap, #dbf-wrap').forEach(w => { w.style.display = 'none'; });
      _dbf.open = false;
      try { dbfReplay(true); } catch (e) { _swallow(e); }
    }
    const busy = rp || [...document.querySelectorAll('#hums-wrap, #dbf-wrap, #dbf-list')].some(w => w.style.display && w.style.display !== 'none');
    const show = !busy && !!window._cockpitOn;
    if (kuh.shown !== show) { kuh.shown = show; _hpEl().classList.toggle('show', show); }
    // ⌂ 처음 화면 단추의 풀이 — 이 저장소의 처음 화면은 Cockpit Mode · 🔧 MAINTENANCE 고르기
    const hb = document.getElementById('ck-home-btn'), t = '처음 화면 — Cockpit Mode(HUMS 재생) · 🔧 MAINTENANCE(HUMS 분석) 고르기로 돌아간다(확인 뒤)';
    if (hb && hb.title !== t) hb.title = t;
  }, 4);

  appRegister({ kuhHumsOpen, kuhFlights });
})();
