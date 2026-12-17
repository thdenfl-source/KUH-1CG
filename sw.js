// VFR Flight Sim — Service Worker
// 버전을 올리면 캐시가 갱신됩니다
const CACHE = 'kuh-hums-v1021';
const TILE_CACHES = ['vfr-sat-tiles', 'vfr-dem-tiles', 'vfr-tiles'];
// 관리 1 — 바뀐 파일만 받는다. 파일마다 내용 지문(SHA-256 앞 12자)을 여기에 적는다(tools/content-hash.mjs — 저장소는 gen-core · bump-cache 가,
//   배포본은 stamp-cache 가 줄인 파일로 다시 적는다 · null 이면 예전처럼 다 받는다). 새 판을 담을 때 지문이 같은 파일은 옛 캐시에서 옮기고
//   바뀐 것만 받는다 · 받은 것은 지문을 맞춰 본 뒤에야
//   '확인됨'(HASH_KEY)에 적는다 — 확인된 파일은 캐시에서 바로 낸다(앱 스크립트 꼬리표 ?v= 가 그 지문이다) · 나머지는 예전처럼 네트워크 먼저
const HASH = {
  "./manifest.json": "fc447ea7eb88",
  "./icon.png": "4db6320b385b",
  "./icon-512.png": "851026d590a4",
  "./vendor/leaflet.css": "a78371028241",
  "./vendor/leaflet.js": "db49d009c841",
  "./vendor/maplibre-gl.css": "ab1e70d59ec4",
  "./vendor/maplibre-gl.js": "a9c9e2aa36d4",
  "./js/data/terminal-fixes.js": "ec67114b7057",
  "./js/data/ifr-fixes.js": "f42789627cfb",
  "./js/data/ifr-procedures.js": "b6c4f0debb3f",
  "./js/data/ifr-approaches.js": "5abf39168764",
  "./js/data/airfield-info.js": "b7b421b8eabb",
  "./js/data/enr-vors.js": "1203453ce6fa",
  "./js/data/loc-stations.js": "e51c050c8bb3",
  "./js/data/enr-routes.js": "1899b013aefe",
  "./js/data/airspace.js": "b3cf95633cdf",
  "./js/data/runways.js": "ab989cd72b9c",
  "./js/data/helipads.js": "95280fe90063",
  "./js/data/obstacles.js": "ecf8243d8e09",
  "./js/data/aip-meta.js": "7dced0c74ef8",
  "./js/00-edition.js": "1651052737d0",
  "./js/00-aircraft.js": "3f9127cdb020",
  "./js/00-params.js": "818faed1febd",
  "./js/00-sched.js": "7b6c0b8a831a",
  "./js/00-popout.js": "d7075d40b84b",
  "./js/00-style.js": "b0bc58b8d77d",
  "./js/00-style-a.js": "5950cf0312d8",
  "./js/00-style-b.js": "b3e2505ef387",
  "./js/00-style-c.js": "356e7b970350",
  "./js/00-gate-art.js": "b66f54b6a03a",
  "./js/00-gate.js": "57db197b00d8",
  "./js/00-ui.js": "3d191d07ce43",
  "./js/00-console.js": "2a039a26792e",
  "./js/00-link.js": "39c204066b70",
  "./js/01-state.js": "bdd5d46fe634",
  "./js/01b-state-nav.js": "3b3987c5da55",
  "./js/02-math.js": "0fc549c8913e",
  "./js/02b-gauges.js": "f46cb88be991",
  "./js/02b-radio.js": "6d028101a516",
  "./js/03-pfd.js": "0a984b575121",
  "./js/03b-pfd-draw.js": "cafcc8ab4e4f",
  "./js/03c-pfd-svs.js": "522ed2741cae",
  "./js/04-map.js": "bef181d44c40",
  "./js/04b-map-ui.js": "8bb7d7a31286",
  "./js/05-gps.js": "56141d2c1aa9",
  "./js/06-nav.js": "1cccbcceb72a",
  "./js/07-sim.js": "ff74b3f2bd00",
  "./js/07a-panels.js": "8d9ac47b19ca",
  "./js/07b-fcp.js": "c20473b2a104",
  "./js/08-ifrdb.js": "6d6f6959fa52",
  "./js/09a-start.js": "bdac36224d0d",
  "./js/09-cdu.js": "eab098fa1510",
  "./js/09f-ship3d.js": "082cd6f6be1c",
  "./js/09a-cdu-perf.js": "f67335b7ffc6",
  "./js/09c-cdu-checklist.js": "dac1f37ca418",
  "./js/09d-cdu-track.js": "334eaf887a2d",
  "./js/09e-cdu-util.js": "0f0d596e9533",
  "./js/09g-cdu-cl-ctl.js": "473570c50fb5",
  "./js/09h-cdu-home-perf.js": "c487e1dcb061",
  "./js/09i-cdu-afld.js": "853904944702",
  "./js/09b-cdu-screens.js": "234578ab4751",
  "./js/09j-cdu-gtc.js": "5c3a713428d9",
  "./js/09k-cdu-gtc2.js": "68d7482c2083",
  "./js/09l-cdu-map.js": "29cb6f6b28cb",
  "./js/09m-cdu-fpl.js": "670d06f50c3a",
  "./js/09n-cdu-util2.js": "c92f0fa455b0",
  "./js/10-tools.js": "68cef110e3da",
  "./js/10b-notam.js": "7e495eff1915",
  "./js/11-charts.js": "ae92e58581c2",
  "./js/11b-charts-pdf.js": "ed5eb973ef28",
  "./js/11c-charts-relay.js": "da0686eaf505",
  "./js/11d-chartgeo.js": "b9425213db04",
  "./js/12-joystick.js": "ab793fc978cd",
  "./js/13-joyhid.js": "58d7ef7040b3",
  "./js/13b-fcpser.js": "d49707573923",
  "./js/13c-fcpfw.js": "75fbe746edfa",
  "./js/14-simmode.js": "f3d12cde9163",
  "./js/14c-simrotor.js": "718ee3a416c2",
  "./js/14d-simaero.js": "dec5ab6fa909",
  "./js/14e-simeng.js": "d18a1eca491d",
  "./js/14f-simenv.js": "5e194aa9a38f",
  "./js/14a-simview.js": "f05892142d83",
  "./js/14b-simgnd.js": "19c0e2a61d72",
  "./js/15-heli3d.js": "a7a256ffc9a0",
  "./js/15c-heli3d-s92.js": "243ca2f79be1",
  "./js/15e-heli3d-md500.js": "86b17ba83bb0",
  "./js/15a-heli3d-draw.js": "a6162692f9d4",
  "./js/15b-ckpit.js": "4f1d9da949e6",
  "./js/15d-outview.js": "4e7795e5a188",
  "./js/16-sound.js": "b6dd8aa1d9ff",
  "./js/16b-sndfx.js": "2b048f2ef723",
  "./js/17-upper.js": "4612c785481f",
  "./js/18-system.js": "630eb628edcd",
  "./js/18b-sys-cdu.js": "9a878ed62005",
  "./js/19-lower.js": "cfdf4b0c3180",
  "./js/20-navaids.js": "4517212d4327",
  "./js/21-c5000.js": "78709e856399",
  "./js/22-npx138.js": "0a768a999fc9",
  "./js/23-afcs.js": "81372247966a",
  "./js/24-sar.js": "e76fac50a64a",
  "./js/00-acload.js": "700e03101ee0",
  "./js/26-b206radio.js": "39e9754c83b9",
  "./js/28-debrief.js": "0ea8a1959919",
  "./js/28b-hums.js": "83e86ebdda29",
  "./js/29-env.js": "4ef56dae7c05",
  "./js/29b-storm.js": "ea74bef09814",
  "./js/29c-sky.js": "b8c4364d8bfa",
  "./js/30-scenario.js": "39463118a385",
  "./js/31-help.js": "cc43e17e7caa",
  "./js/31b-help-guide.js": "6af365919daa",
  "./js/31c-help-guide2.js": "00bbef1a837b",
  "./js/80-maint.js": "bcfb601aa279",
  "./js/80b-maint-ui.js": "c55d97884098",
  "./js/80c-maint-rec.js": "1d892dcbf56a",
  "./js/80d-maint-vib.js": "70903752e44c",
  "./js/80e-maint-hours.js": "9b3a9aa32d97",
  "./js/80f-maint-eng.js": "225b08395bd3",
  "./js/80g-maint-train.js": "d8f18ffec171",
  "./js/80h-maint-report.js": "d5e525dbf663",
  "./js/80i-maint-data.js": "832fe66e472d",
  "./js/80j-maint-store.js": "b7888135db37",
  "./js/80k-maint-lock.js": "a4d6580d8c92",
  "./js/80l-maint-vtr.js": "2257d4c7f485",
  "./js/80m-maint-health.js": "c314376a85ec",
  "./js/80n-maint-ana.js": "3f087656add5",
  "./js/80o-maint-rotor.js": "fc739f0cf294",
  "./js/80p-maint-3d.js": "3a88a81fc54c",
  "./js/32-callout.js": "d8396c0b5753",
  "./js/33-train4.js": "ca64bde22656",
  "./js/33c-tfcapt.js": "67c98a8c8b27",
  "./js/34-infra.js": "e7d44fbe7a2e",
  "./js/35-kuhgrip.js": "de9732bf7bf3",
  "./js/36-kuhsys.js": "4615965a7f77",
  "./js/36a-fire.js": "05faaa74194a",
  "./js/36b-kuhcas.js": "a1637165a197",
  "./js/36c-kuhpanel.js": "82a62ecab160",
  "./js/36d-kuhpip.js": "1ea2a3e7205f",
  "./js/36e-kuhflm.js": "c9cf33ecb93a",
  "./js/36f-kuhlim.js": "8349eeba60fd",
  "./js/36g-kuhsys2.js": "3a181fc3dd21",
  "./js/36h-kuhsys3.js": "30c0d083ee44",
  "./js/36i-kuhep.js": "6d8895fd622d",
  "./js/36j-kuheval.js": "830dad4cd8ab",
  "./js/36k-kuhsys4.js": "ed1cdbca978a",
  "./js/36l-kuhsys5.js": "58a17440c1e4",
  "./js/36m-kuhsys6.js": "52a0887eb636",
  "./js/36n-kuhsys7.js": "1e0a687e03b8",
  "./js/38-mirror.js": "8288047abab2",
  "./js/39-train5.js": "4548838c6ae6",
  "./js/40-crew.js": "dd406b55006e",
  "./js/47-gns430.js": "b1f9ed426b77",
  "./js/49-arc210.js": "9e6e34047a72",
  "./js/50-acui.js": "c814df6dd882",
  "./js/51-touch.js": "2b6238d459b2",
  "./js/52-design.js": "2a63c3d03d24",
  "./js/53-design-b.js": "88af3af8c37b",
  "./js/54-design-c.js": "8a6fcd4ddd5b",
  "./js/55-sar-pattern.js": "6a875dceeafd",
  "./js/55b-fplx.js": "6d037e3fe01b",
  "./js/55c-vsd.js": "f71494508f87",
  "./js/56-mission.js": "ba138f013e0e",
  "./js/58-help-qr.js": "5c9096b35b98",
  "./js/59-tapzoom.js": "3cef04e97dac",
  "./js/61-admin.js": "5ecd936ef3be",
  "./js/64-gl3d.js": "fb1077d2d530",
  "./js/65-find.js": "628ea94de627",
  "./js/66-gnss.js": "132ba0f078f4",
  "./js/67-offline.js": "12b90d98b06e",
  "./js/69-wire.js": "cebce614f53f",
  "./js/69b-obst.js": "0fd81f00ef1c",
  "./js/70-team.js": "99a879d54410",
  "./js/71-devscr.js": "7bde1d75a4e6",
  "./js/72-radio.js": "b51b01255787",
  "./js/73-feedback.js": "3cee9f6ad0d8",
  "./js/74-relay.js": "84b97cf7639f",
  "./js/76-keys.js": "ac07b8761b64",
  "./js/90-kuh.js": "e5ee00659b36",
  "./js/remote-view.js": "d28273519fe3",
  "./vendor/pdf.min.js": "5b5799e6f8c6",
  "./vendor/jszip.min.js": "acc7e41455a8",
  "./vendor/qrcode.js": "18ae399f8118",
  "./vendor/jsQR.min.js": "41fdad3e08b3",
  "./vendor/leaflet-velocity.min.js": "aaafe1dcf513",
  "./vendor/html2canvas.min.js": "e87e55079432",
  "./vendor/leaflet-velocity.min.css": "9e1f72f3f1a0",
  "./vendor/pdf.worker.min.js": "feabdf309770",
  "./sounds/apu-run.mp3": "ff68f6296bde",
  "./sounds/heli-flight.mp3": "8634677bfcaa",
  "./sounds/heli-ground.mp3": "2383260c5487",
  "./sounds/pa-siren.mp3": "9fd812d393a3",
  "./sounds/pa-trill.mp3": "660c44bcc699"
};
const HASH_KEY = './__hash.json';
const GOT_KEY = './__got.json';                          // 설치 때 옮김 · 받음 수
const CORE  = [
  './index.html',
  './remote.html',
  './manifest.json',
  './icon.png',
  './icon-512.png',
  // 외부 라이브러리 사본 — CDN 이 안 받아지면 앱이 통째로 죽으므로 직접 들고 있다(쓸 때 읽는 것은 아래 LAZY)
  './vendor/leaflet.css',
  './vendor/leaflet.js',
  './vendor/maplibre-gl.css',
  './vendor/maplibre-gl.js',
  // AIP 데이터 — 코드보다 먼저 로드된다
  './js/data/terminal-fixes.js',
  './js/data/ifr-fixes.js',
  './js/data/ifr-procedures.js',
  './js/data/ifr-approaches.js',
  './js/data/airfield-info.js',
  './js/data/enr-vors.js',
  './js/data/loc-stations.js',
  './js/data/enr-routes.js',
  './js/data/airspace.js',
  './js/data/runways.js',
  './js/data/helipads.js',
  './js/data/obstacles.js',
  './js/data/aip-meta.js',
  // 앱 코드 — index.html 이 읽는 차례대로(기종 전용 파일 포함) · 이 목록은 tools/gen-core.mjs 가 만든다(손으로 고치지 않는다)
  './js/00-edition.js',
  './js/00-aircraft.js',
  './js/00-params.js',
  './js/00-sched.js',
  './js/00-popout.js',
  './js/00-style.js',
  './js/00-style-a.js',
  './js/00-style-b.js',
  './js/00-style-c.js',
  './js/00-gate-art.js',
  './js/00-gate.js',
  './js/00-ui.js',
  './js/00-console.js',
  './js/00-link.js',
  './js/01-state.js',
  './js/01b-state-nav.js',
  './js/02-math.js',
  './js/02b-gauges.js',
  './js/02b-radio.js',
  './js/03-pfd.js',
  './js/03b-pfd-draw.js',
  './js/03c-pfd-svs.js',
  './js/04-map.js',
  './js/04b-map-ui.js',
  './js/05-gps.js',
  './js/06-nav.js',
  './js/07-sim.js',
  './js/07a-panels.js',
  './js/07b-fcp.js',
  './js/08-ifrdb.js',
  './js/09a-start.js',
  './js/09-cdu.js',
  './js/09f-ship3d.js',
  './js/09a-cdu-perf.js',
  './js/09c-cdu-checklist.js',
  './js/09d-cdu-track.js',
  './js/09e-cdu-util.js',
  './js/09g-cdu-cl-ctl.js',
  './js/09h-cdu-home-perf.js',
  './js/09i-cdu-afld.js',
  './js/09b-cdu-screens.js',
  './js/09j-cdu-gtc.js',
  './js/09k-cdu-gtc2.js',
  './js/09l-cdu-map.js',
  './js/09m-cdu-fpl.js',
  './js/09n-cdu-util2.js',
  './js/10-tools.js',
  './js/10b-notam.js',
  './js/11-charts.js',
  './js/11b-charts-pdf.js',
  './js/11c-charts-relay.js',
  './js/11d-chartgeo.js',
  './js/12-joystick.js',
  './js/13-joyhid.js',
  './js/13b-fcpser.js',
  './js/13c-fcpfw.js',
  './js/14-simmode.js',
  './js/14c-simrotor.js',
  './js/14d-simaero.js',
  './js/14e-simeng.js',
  './js/14f-simenv.js',
  './js/14a-simview.js',
  './js/14b-simgnd.js',
  './js/15-heli3d.js',
  './js/15c-heli3d-s92.js',
  './js/15e-heli3d-md500.js',
  './js/15a-heli3d-draw.js',
  './js/15b-ckpit.js',
  './js/15d-outview.js',
  './js/16-sound.js',
  './js/16b-sndfx.js',
  './js/17-upper.js',
  './js/18-system.js',
  './js/18b-sys-cdu.js',
  './js/19-lower.js',
  './js/20-navaids.js',
  './js/21-c5000.js',
  './js/22-npx138.js',
  './js/23-afcs.js',
  './js/24-sar.js',
  './js/00-acload.js',
  './js/26-b206radio.js',
  './js/28-debrief.js',
  './js/28b-hums.js',
  './js/29-env.js',
  './js/29b-storm.js',
  './js/29c-sky.js',
  './js/30-scenario.js',
  './js/31-help.js',
  './js/31b-help-guide.js',
  './js/31c-help-guide2.js',
  './js/80-maint.js',
  './js/80b-maint-ui.js',
  './js/80c-maint-rec.js',
  './js/80d-maint-vib.js',
  './js/80e-maint-hours.js',
  './js/80f-maint-eng.js',
  './js/80g-maint-train.js',
  './js/80h-maint-report.js',
  './js/80i-maint-data.js',
  './js/80j-maint-store.js',
  './js/80k-maint-lock.js',
  './js/80l-maint-vtr.js',
  './js/80m-maint-health.js',
  './js/80n-maint-ana.js',
  './js/80o-maint-rotor.js',
  './js/80p-maint-3d.js',
  './js/32-callout.js',
  './js/33-train4.js',
  './js/33c-tfcapt.js',
  './js/34-infra.js',
  './js/35-kuhgrip.js',
  './js/36-kuhsys.js',
  './js/36a-fire.js',
  './js/36b-kuhcas.js',
  './js/36c-kuhpanel.js',
  './js/36d-kuhpip.js',
  './js/36e-kuhflm.js',
  './js/36f-kuhlim.js',
  './js/36g-kuhsys2.js',
  './js/36h-kuhsys3.js',
  './js/36i-kuhep.js',
  './js/36j-kuheval.js',
  './js/36k-kuhsys4.js',
  './js/36l-kuhsys5.js',
  './js/36m-kuhsys6.js',
  './js/36n-kuhsys7.js',
  './js/38-mirror.js',
  './js/39-train5.js',
  './js/40-crew.js',
  './js/47-gns430.js',
  './js/49-arc210.js',
  './js/50-acui.js',
  './js/51-touch.js',
  './js/52-design.js',
  './js/53-design-b.js',
  './js/54-design-c.js',
  './js/55-sar-pattern.js',
  './js/55b-fplx.js',
  './js/55c-vsd.js',
  './js/56-mission.js',
  './js/58-help-qr.js',
  './js/59-tapzoom.js',
  './js/61-admin.js',
  './js/64-gl3d.js',
  './js/65-find.js',
  './js/66-gnss.js',
  './js/67-offline.js',
  './js/69-wire.js',
  './js/69b-obst.js',
  './js/70-team.js',
  './js/71-devscr.js',
  './js/72-radio.js',
  './js/73-feedback.js',
  './js/74-relay.js',
  './js/76-keys.js',
  './js/90-kuh.js',
  './js/remote-view.js',
];

// 쓸 때 읽는 라이브러리(관리 3 — pdf.js · JSZip · QR · 바람 흐름 · 화면 찍기) — 설치 때 받지 않는다(처음 열 때 2MB 덜 받는다).
//   처음 쓸 때 받아 캐시에 담기고, 새 판에서도 지문이 같으면 옛 캐시에서 옮긴다 · 🩺 진단 기록 '오프라인 준비'가 한꺼번에 받는다(swPrep)
//   이 목록은 tools/gen-core.mjs 가 js/00-ui.js LIB_SRC · LIB_CSS 에서 만든다
const LAZY = [
  './vendor/pdf.min.js',
  './vendor/jszip.min.js',
  './vendor/qrcode.js',
  './vendor/jsQR.min.js',
  './vendor/leaflet-velocity.min.js',
  './vendor/html2canvas.min.js',
  './vendor/leaflet-velocity.min.css',
  './vendor/pdf.worker.min.js',
];

// 나중에 담는 큰 파일(효율 3) — 소리(MP3 1.4MB · tools/sounds/encode.mjs). 앱 파일(CORE)을 다 담은 뒤 둘씩 차례로 담는다
//   (처음 열 때 소리가 앱 스크립트와 회선을 다투지 않게). 설치(install) 안에서 끝까지 담으므로 오프라인에서도 그대로 있다.
//   소리는 소리를 켤 때 그 기종 것 둘만 받는다(16-sound.js) — 여기서는 오프라인을 위해 미리 담아 둘 뿐이다 · 목록은 tools/gen-core.mjs 가 만든다
const LATER = [
  './sounds/apu-run.mp3',
  './sounds/heli-flight.mp3',
  './sounds/heli-ground.mp3',
  './sounds/pa-siren.mp3',
  './sounds/pa-trill.mp3',
];

// 내용 지문 — stamp-cache.mjs 와 같은 셈(SHA-256 16진 앞 12자)
const _hex12 = buf => crypto.subtle.digest('SHA-256', buf).then(d => [...new Uint8Array(d)].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join(''));
// 확인된 파일(HASH_KEY) — 캐시마다 { 경로: 지문 }
const _okRead = c => c.match(HASH_KEY).then(r => r ? r.json() : {}).catch(() => ({}));
// 옛 캐시에서 지문이 같은 것 — { 경로: 캐시 이름 }
async function _oldSame() {
  const from = {};
  if (!HASH) return from;
  for (const k of await caches.keys()) {
    if (k === CACHE || !k.startsWith('kuh-hums-')) continue;
    const ok = await _okRead(await caches.open(k));
    for (const u in ok) if (HASH[u] && ok[u] === HASH[u] && !from[u]) from[u] = k;
  }
  return from;
}
// 설치 — 바뀐 파일만 받는다(HTTP 캐시 우회로 항상 최신본) · 지문이 맞는 것만 '확인됨'에 적는다
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), from = await _oldSame(), ok = {};
    let moved = 0, got = 0;
    const put = async (u, lazy) => {
      try {
        if (from[u]) {
          const r = await (await caches.open(from[u])).match(u);
          if (r) { await c.put(u, r); ok[u] = HASH[u]; moved++; return; }
        }
        if (lazy) return;                                  // 쓸 때 읽는 라이브러리 — 옛 캐시에 없으면 지금 받지 않는다
        const res = await fetch(new Request(u, { cache: 'reload' }));
        if (!res || !res.ok) return;
        if (HASH && HASH[u] && await _hex12(await res.clone().arrayBuffer()) === HASH[u]) ok[u] = HASH[u];
        await c.put(u, res); got++;
      } catch (err) { /* 그만 — 쓸 때 네트워크로 받는다 */ }
    };
    await Promise.all(CORE.map(u => put(u)));
    await Promise.all(LAZY.map(u => put(u, true)));
    for (let i = 0; i < LATER.length; i += 2) await Promise.all(LATER.slice(i, i + 2).map(u => put(u)));
    // 이 판이 옛 캐시에서 옮긴 것 · 새로 받은 것(검사 · 진단이 본다) — '확인됨'보다 먼저 캐시에 적는다:
    //   메모리(self.__got)에만 두면 일꾼이 쉬다 다시 뜨거나 설치가 끝나기 전에 물으면 비어 있었다(관리 A · tests/flaky.md)
    await c.put(GOT_KEY, new Response(JSON.stringify({ moved, got }), { headers: { 'content-type': 'application/json' } }));
    if (HASH) await c.put(HASH_KEY, new Response(JSON.stringify(ok), { headers: { 'content-type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

// 오래된 캐시 정리
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // 지도 타일 캐시(위성 · 지형 · OSM)는 판이 바뀌어도 남긴다 — 미리 받아 둔 작전 구역(34-infra.js)이 배포마다 지워지지 않게
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k.startsWith('kuh-hums-')).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 네트워크 우선 → 실패 시 캐시 (Leaflet 타일은 네트워크 필요)
self.addEventListener('fetch', e => {
  // GET 외(POST 등)는 SW가 관여하지 않음
  if (e.request.method !== 'GET') return;
  const url = e.request.url;

  // OSM 지도 타일: 캐시 우선
  if (url.includes('tile.openstreetmap.org') || url.includes('tiles.openseamap.org')) {   // OpenSeaMap 항로표지(레이더 해도 겹 · 37b-msnview.js)
    e.respondWith(
      caches.open('vfr-tiles').then(c =>
        c.match(e.request).then(cached => {
          // 받은 타일만 넣는다 — 오류(429 · 5xx)까지 넣으면 그 칸이 영영 빈 채로 남았다
          const fresh = fetch(e.request).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(e.request, res.clone()); return res; });
          return cached || fresh;
        })
      )
    );
    return;
  }

  // Esri 위성 타일: 캐시 우선. 받은 타일(2D 지도의 opaque 응답 포함)만 넣는다 —
  // 3D 는 없는 타일을 404 로 받아 위 단계 사진으로 메우므로(04-map.js) 404·오류는 넣지 않는다.
  if (url.includes('arcgisonline.com')) {
    e.respondWith(
      caches.open('vfr-sat-tiles').then(c =>
        c.match(e.request).then(cached => {
          const fresh = fetch(e.request).then(res => {
            if (res && (res.ok || res.type === 'opaque')) c.put(e.request, res.clone());
            return res;
          });
          return cached || fresh;
        })
      )
    );
    return;
  }

  // 3D 지형(DEM) 타일: 캐시 우선 (CORS 응답만 캐시)
  if (url.includes('elevation-tiles-prod')) {
    e.respondWith(
      caches.open('vfr-dem-tiles').then(c =>
        c.match(e.request).then(cached => {
          const fresh = fetch(e.request).then(res => {
            if (res && res.ok) c.put(e.request, res.clone());
            return res;
          });
          return cached || fresh;
        })
      )
    );
    return;
  }

  // 여기부터는 우리 앱 파일 이야기다. 남의 출처(eAIP 차트 등)는 손대지 않는다.
  // 종전에는 모든 GET 을 가로챘는데 그 탓에 두 가지가 망가졌다.
  //   · 교차 출처 응답을 앱 캐시에 넣어, no-cors 로 받은 opaque 응답이 뒤이은
  //     cors 요청에 그대로 나갔다 ("Response served by service worker is opaque")
  //   · 실패하면 index.html 을 돌려줘, 차트 PDF 자리에 앱 HTML 이 들어갔다
  if (new URL(url).origin !== self.location.origin) return;

  // 확인된 파일(지문이 맞은 것): 캐시에서 바로 — 꼬리표가 없거나 그 지문일 때만(다른 지문이면 새 판 파일이다 → 네트워크)
  const u = new URL(url), rel = './' + decodeURIComponent(u.pathname.slice(new URL(self.registration.scope).pathname.length));
  const v = u.searchParams.get('v');
  if (HASH && HASH[rel] && (v === null || v === HASH[rel])) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const ok = await (_okMem || (_okMem = _okRead(c)));
      const hit = ok[rel] === HASH[rel] ? await c.match(rel) : null;
      if (hit) return hit;
      const res = await fetch(e.request);
      // 처음 쓰는 라이브러리 등 — 받아 지문이 맞으면 담고 '확인됨'에 적는다(다음 판에서도 옮겨진다)
      if (res && res.ok) {
        const ab = await res.clone().arrayBuffer();
        if (await _hex12(ab) === HASH[rel]) {
          await c.put(rel, res.clone());
          ok[rel] = HASH[rel];
          _okQ = _okQ.then(() => c.put(HASH_KEY, new Response(JSON.stringify(ok), { headers: { 'content-type': 'application/json' } }))).catch(() => {});
        }
      }
      return res;
    }).catch(() => caches.match(rel).then(r => r || fetch(e.request))));
    return;
  }

  // 앱 파일: 네트워크 우선 → 실패 시 캐시 (index.html 업데이트가 즉시 반영됨)
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
let _okQ = Promise.resolve(), _okMem = null;   // '확인됨' 고쳐 쓰기를 하나씩 · 읽은 것은 일꾼이 살아 있는 동안 들고 있다
