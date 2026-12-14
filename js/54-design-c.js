'use strict';
// ══════════════════════════════════════════════════════
// 디자인 C — ④ 아날로그 계기 질감 · ⑦ 첫 화면(꾸밈만 — 00-style.js) · ⑧ 설정 줄 둘
//   ④ 둥근 아날로그 계기(02b-gauges.js — Bell · R22 · 팬더 · KA-32 · CN-235 판이 같이 쓴다) 위에 유리 반사 · 테두리 안쪽 그늘을 얹는다
//   ⑧ 설정(⚙ — 33-train4.js SET_ROWS · 탭)에 계기 유리 반사 · 이 기종 창 배치 처음으로 줄을 더한다
// ══════════════════════════════════════════════════════

// ── ④ 유리 · 그늘 ──
let dzGlassOn = true;
function _dzGlass(g, cx, cy, R) {
  if (!dzGlassOn || !g || !(R > 4)) return;
  g.save();
  g.beginPath(); g.arc(cx, cy, R * 0.94, 0, Math.PI * 2); g.clip();
  // 테두리 안쪽 그늘 — 판이 유리 아래 조금 들어가 보이게
  const sh = g.createRadialGradient(cx, cy, R * 0.70, cx, cy, R * 0.95);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.38)');
  g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  // 유리 반사 — 왼쪽 위에서 비스듬히
  const hl = g.createLinearGradient(cx - R * 0.8, cy - R * 0.9, cx + R * 0.3, cy + R * 0.2);
  hl.addColorStop(0, 'rgba(255,255,255,0.13)'); hl.addColorStop(0.45, 'rgba(255,255,255,0.04)'); hl.addColorStop(0.46, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.beginPath(); g.ellipse(cx - R * 0.18, cy - R * 0.32, R * 0.78, R * 0.52, -0.5, 0, Math.PI * 2); g.fill();
  g.restore();
  // 쇠테 — 가는 밝은 선(빛 받는 위쪽)
  g.save(); g.lineWidth = Math.max(1, R * 0.025);
  const rim = g.createLinearGradient(cx, cy - R, cx, cy + R); rim.addColorStop(0, 'rgba(190,198,206,0.55)'); rim.addColorStop(1, 'rgba(40,44,48,0.4)');
  g.strokeStyle = rim; g.beginPath(); g.arc(cx, cy, R * 1.0, 0, Math.PI * 2); g.stroke(); g.restore();
}
function _dzGlassWrap() {
  ['b206RoundGauge', 'b206DualGauge', 'b206Airspeed', 'b206Attitude', 'b206Altimeter', 'b206Clock', 'b206Vsi', 'b206Dg', 'b206Rmi'].forEach(n => {
    const f = window[n]; if (typeof f !== 'function' || f._dzg) return;
    const w = function (g, cx, cy, R) { const r = f.apply(this, arguments); try { _dzGlass(g, cx, cy, R); } catch (e) { _swallow(e); } return r; };
    w._dzg = true; window[n] = w;
  });
}

// ── ⑧ 설정 창 — 탭 · 줄은 33-train4.js SET_ROWS(단순화 2 — 예전에는 여기서 줄을 끼우고 이름을 보고 탭을 갈랐다). 이 파일의 두 줄만 ──
function dzSetLayoutReset() {
  layoutStore.reset();   // 이 기종 배치 · 마지막 분할(tripleMode2 까지) · 비율 — 07a-panels.js 한 목록(단순화 9)
  try { setSplitMode(3); uiToast('이 기종의 창 배치를 처음(3분할)으로 돌렸습니다', 'ok', 2200); } catch (e) { _swallow(e); }
}
function dzGlassToggle() { dzGlassOn = !dzGlassOn; try { lsSet('dzGlass', dzGlassOn ? '1' : '0'); drawPFD(); } catch (e) { _swallow(e); } }
dzGlassOn = lsGet('dzGlass', null) !== '0';
setRowAdd({ id: 'glass', t: '계기 유리 반사', cat: 'view', ..._setFlip(() => dzGlassOn, dzGlassToggle) }, 'tour');
setRowAdd({ id: 'layout', t: '이 기종 창 배치', cat: 'view', go: '처음으로', do: dzSetLayoutReset });
appReady(() => { try { _dzGlassWrap(); } catch (e) { _swallow(e); } });
