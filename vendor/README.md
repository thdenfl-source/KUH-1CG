# vendor — 외부 라이브러리 사본

종전에는 이 파일들을 CDN(unpkg · jsDelivr · cdnjs)에서 받아 썼다.
그런데 CDN 이 안 받아지면 앱이 통째로 죽는다. 실제로 네트워크가 없는 환경에서
확인하면 `L is not defined` → `leafMap is not defined` 순으로 무너져 흰 화면이 된다.

서비스워커가 CDN 응답을 캐시하긴 했지만 **한 번은 성공적으로 받아야** 한다.
새 기기·새 브라우저·캐시 정리 직후에 음영지역이면 그대로 먹통이다.
비행 중에 쓰는 도구에 맞지 않는 위험이라 저장소에 직접 넣는다.

| 파일 | 버전 | 용도 |
|---|---|---|
| leaflet.js · leaflet.css · images/ | 1.9.4 | 2D 지도 |
| leaflet-velocity.min.js · .css | 2.1.0 | 바람 입자 레이어(WIND 를 켤 때 읽는다 · js/00-ui.js libNeed) |
| maplibre-gl.js · .css | 5.24.1 | 3D 지형 (카메라 180° · 롤 · 하늘) |
| jszip.min.js | 3.10.1 | AIRAC ZIP 가져오기 |
| pdf.min.js · pdf.worker.min.js | 3.11.174 | 차트 PDF 뷰어 |
| qrcode.js (qrcode-generator) | 1.4.4 | 교관 기기 연결 QR 만들기(필요할 때만 읽는다 · 33-train4.js) |
| jsQR.min.js | 1.4.0 | 교관 기기 연결 QR 읽기(카메라 · 필요할 때만 읽는다) — 배포본 dist/jsQR.js 를 terser 로 줄인 것(아래) |
| html2canvas.min.js | 1.4.1 | 🔧 MAINTENANCE 탭을 그림(PNG)으로(🖼 그림 저장을 누를 때 읽는다 · js/80c-maint-rec.js) — npm 배포본 dist/html2canvas.min.js 그대로 |

각 라이선스는 `licenses/` 에 원본 그대로 두었다(전부 BSD-2/MIT/Apache-2.0 계열).

## 갱신 방법

버전을 올릴 때는 npm 배포본에서 그대로 꺼내 온다. 손으로 고치지 않는다.

    npm pack leaflet@<버전>
    tar xf leaflet-<버전>.tgz
    cp package/dist/leaflet.js package/dist/leaflet.css vendor/

바꾼 뒤에는 `vendor/vendor.json` 의 version · license 를 고치고 `node tools/check-vendor.mjs --write`(파일 해시를 다시 적는다).
`npm run check` 가 목록 · 해시 · 라이선스 · 막아 둔 취약점의 조치를 확인하고, `node tools/check-vendor.mjs --online` 이
npm 에서 새 판 · 알려진 취약점(GitHub 보안 권고)을 조회한다(월간 건강검진).

pdf.js 는 3.11.174 를 둔다 — 4.x 부터는 ES 모듈이라 지금 읽는 방식(script · 검사의 file:// 주소)과 맞지 않는다.
알려진 취약점(CVE-2024-4367)은 공식 권고대로 `getDocument({ …, isEvalSupported: false })` 로 막고, 점검 도구가 부르는 곳마다 확인한다.

jsQR 은 공식 줄인 배포본이 없어(npm jsqr 1.4.0 의 dist/jsQR.js 가 원본 그대로) 직접 줄인다:

    npm pack jsqr@1.4.0 && tar xf jsqr-1.4.0.tgz
    npx terser@5.51.4 package/dist/jsQR.js -c -m --comments false \
      --preamble "/*! jsQR 1.4.0 (npm jsqr dist/jsQR.js) — terser 로 줄임 · Apache-2.0 — vendor/licenses */" \
      -o vendor/jsQR.min.js
