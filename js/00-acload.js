'use strict';
// ══════════════════════════════════════════════════════
// 기종 전용 파일은 그 기종일 때만 읽는다(효율 1) — 기종을 바꾸면 페이지를 다시 불러오므로(00-aircraft.js) 처음 한 번만 가리면 된다.
//   index.html 에서 기종 전용 <script> 는 type="text/plain" data-ac="as565" 처럼 적어 두어(브라우저가 받지도 돌리지도 않는다)
//   바로 뒤에 이 파일을 둔다. 이 파일은 앞에 적힌 기종 전용 스크립트 가운데 지금 기종의 것만 그 자리에 document.write 로 넣는다
//   — 파서가 바로 이어 차례대로 읽으므로 읽는 순서 · 시점은 예전과 같다.
//   흰수리(기본)로 열면 팬더(6개) · CN-235(5개) 파일 약 430KB 를 받지 않는다. 오프라인 캐시(sw.js CORE)에는 모두 들어 있다.
//   ?acall=1 이면 기종과 상관없이 모두 읽는다(진단).
// ══════════════════════════════════════════════════════
(function acLoad() {
  let all = false;
  try { all = new URLSearchParams(location.search).get('acall') === '1'; } catch (e) { all = false; }
  const want = ks => all || ks.split(/\s+/).some(k => acIs(k));
  const list = [...document.querySelectorAll('script[data-ac]:not([data-acdone])')];
  list.forEach(s => {
    s.setAttribute('data-acdone', want(s.dataset.ac) ? 'load' : 'skip');
    if (s.dataset.acdone === 'load') document.write(`<script src="${s.getAttribute('src')}"><\/script>`);
  });
})();
