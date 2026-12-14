// ─────────────────────────────────────────────────────────────
// 11-charts.js — AIRAC 차트 관리 · PDF 뷰어 · 위치 보정
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
// ─────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════
// CHARTS — AIRAC 차트 관리 기능
// ══════════════════════════════════════════════════════
let localPdfKeys = new Set();
let importProgress = null;

const chartCatColors = {
    AD: '#29b6f6', SID: '#4caf50', STAR: '#ff9800', IAP: '#e91e63', TEXT: '#9c27b0', ENR: '#26c6da', GEN: '#ffa726'
};

// 특정 공항에 속하지 않는 섹션(항로/일반)용 가상 그룹 코드
const ENROUTE_GROUP = 'ENRT';
const GENERAL_GROUP = 'GENL';
// 가상 그룹 표시 정보 (목록 상단에 별도 표시)
const SECTION_GROUPS = {
    [ENROUTE_GROUP]: { label: '🗺 ENROUTE', sub: '항로 차트', color: '#26c6da', name: 'ENROUTE (항로)', order: 0 },
    [GENERAL_GROUP]: { label: '📖 GENERAL', sub: '일반(GEN)',  color: '#ffa726', name: 'GENERAL (일반)', order: 1 },
};

const sectionTypes = [
    { cat: 'SID',  num: 'SID',  name: 'SID (표준 출발 절차)' },
    { cat: 'STAR', num: 'STAR', name: 'STAR (표준 도착 절차)' },
    { cat: 'IAP',  num: 'IAP',  name: 'IAP (계기 접근 절차)' },
    { cat: 'TEXT', num: 'HTML', name: 'AERODROME INFO (eAIP)' },
];

function isSectionLink(c) {
    return sectionTypes.some(st => st.num === c.chartNum);
}

const airportSpecificCharts = {
    RKSI: [
        { cat: 'AD',  num: '2-1',  name: 'AD CHART' },
        { cat: 'AD',  num: '2-18', name: 'AD OBSTACLE CHART TYPE B' },
        { cat: 'SID', num: '2-27', name: 'AREA CHART_DEP' },
        { cat: 'IAP', num: '2-51', name: 'INSTR APCH CHART' },
        { cat: 'IAP', num: '2-71', name: 'VISUAL APCH CHART' },
    ],
    RKSS: [
        { cat: 'AD',  num: '2-3',  name: 'AIRCRAFT PARKING DOCKING CHART' },
        { cat: 'AD',  num: '2-5',  name: 'AD GROUND MOVEMENT CHART' },
        { cat: 'AD',  num: '2-7',  name: 'AD OBSTACLE CHART TYPE A' },
        { cat: 'IAP', num: '2-29', name: 'INSTR APCH CHART' },
    ],
    RKPC: [
        { cat: 'AD',  num: '2-3',  name: 'AIRCRAFT PARKING DOCKING CHART' },
        { cat: 'IAP', num: '2-22', name: 'INSTR APCH CHART' },
    ],
    RKPK: [
        { cat: 'SID', num: '2-13', name: 'SID' },
        { cat: 'IAP', num: '2-25', name: 'INSTR APCH CHART' },
    ],
    RKTN: [
        { cat: 'AD',  num: '2-5',  name: 'AD OBSTACLE CHART TYPE A' },
    ],
    RKTU: [
        { cat: 'AD',  num: '2-9',  name: 'AD OBSTACLE CHART TYPE B' },
        { cat: 'IAP', num: '2-17', name: 'INSTR APCH CHART' },
    ],
    RKJB: [
        { cat: 'AD',  num: '2-5',  name: 'AD OBSTACLE CHART TYPE A' },
        { cat: 'AD',  num: '2-6',  name: 'AD OBSTACLE CHART TYPE B' },
        { cat: 'IAP', num: '2-13', name: 'INSTR APCH CHART' },
    ],
    RKJJ: [
        { cat: 'AD',  num: '2-10', name: 'AREA CHART' },
        { cat: 'SID', num: '2-11', name: 'SID' },
        { cat: 'IAP', num: '2-15', name: 'INSTR APCH CHART' },
    ],
    RKNY: [
        { cat: 'AD',  num: '2-2',  name: 'AIRCRAFT PARKING DOCKING CHART' },
        { cat: 'AD',  num: '2-6',  name: 'AD OBSTACLE CHART TYPE B' },
    ],
    RKTL: [
        { cat: 'AD',  num: '2-3',  name: 'AIRCRAFT PARKING DOCKING CHART' },
        { cat: 'IAP', num: '2-18', name: 'INSTR APCH CHART' },
    ],
    RKPD: [
        { cat: 'IAP', num: '2-13', name: 'INSTR APCH CHART' },
    ],
    RKSM: [
        { cat: 'IAP', num: '2-11', name: 'INSTR APCH CHART' },
    ],
};

function inferChartCat(c) {
    if (c.cat) return c.cat;
    const name = (c.chartName || '').toUpperCase();
    if (c.chartNum === 'HTML' || c.chartNum === 'TEXT') return 'TEXT';
    if (name.includes('VISUAL') || name.includes('APCH') || name.includes('ILS') || name.includes('VOR')) return 'IAP';
    if (name.includes('STAR') || name.includes('ARR')) return 'STAR';
    if (name.includes('SID') || name.includes('DEP')) return 'SID';
    return 'AD';
}

const chartAirportList = [
    { icao: 'RKSI', name: '인천국제', nameEn: 'Incheon Intl', cat: 'INT' },
    { icao: 'RKSS', name: '김포국제', nameEn: 'Gimpo Intl', cat: 'INT' },
    { icao: 'RKPC', name: '제주국제', nameEn: 'Jeju Intl', cat: 'INT' },
    { icao: 'RKPK', name: '김해국제', nameEn: 'Gimhae Intl', cat: 'INT' },
    { icao: 'RKTN', name: '대구국제', nameEn: 'Daegu Intl', cat: 'INT' },
    { icao: 'RKTU', name: '청주국제', nameEn: 'Cheongju Intl', cat: 'INT' },
    { icao: 'RKJB', name: '무안국제', nameEn: 'Muan Intl', cat: 'INT' },
    { icao: 'RKNY', name: '양양국제', nameEn: 'Yangyang Intl', cat: 'INT' },
    { icao: 'RKTF', name: '사천', nameEn: 'Sacheon', cat: 'DOM' },
    { icao: 'RKJJ', name: '광주', nameEn: 'Gwangju', cat: 'DOM' },
    { icao: 'RKTH', name: '포항경주', nameEn: 'Pohang', cat: 'DOM' },
    { icao: 'RKJY', name: '여수', nameEn: 'Yeosu', cat: 'DOM' },
    { icao: 'RKPU', name: '울산', nameEn: 'Ulsan', cat: 'DOM' },
    { icao: 'RKTL', name: '울진', nameEn: 'Uljin', cat: 'DOM' },
    { icao: 'RKPD', name: '정석(제주)', nameEn: 'Jeongseok', cat: 'DOM' },
    { icao: 'RKNN', name: '강릉', nameEn: 'Gangneung', cat: 'MIL' },
    { icao: 'RKJK', name: '군산', nameEn: 'Gunsan', cat: 'MIL' },
    { icao: 'RKNW', name: '원주', nameEn: 'Wonju', cat: 'MIL' },
    { icao: 'RKSO', name: '오산', nameEn: 'Osan AB', cat: 'MIL' },
    { icao: 'RKSM', name: '서울', nameEn: 'Seoul AB', cat: 'MIL' },
    { icao: 'RKSG', name: '평택', nameEn: 'Pyeongtaek', cat: 'MIL' },
    { icao: 'RKPS', name: '진해', nameEn: 'Jinhae', cat: 'MIL' },
];

// --- Charts Functions ---
function loadSavedCharts() {
    try {
        const raw = lsJson('savedCharts', []);
        let dirty = false;
        raw.forEach(c => {
            if (c.url && c.url.startsWith('http://')) { c.url = c.url.replace('http://', 'https://'); dirty = true; }
        });
        if (!lsGet('verifyFix_v1', null)) {
            raw.forEach(c => {
                if (c.status === 'verified' && !isSectionLink(c)) { c.status = 'unverified'; delete c.verifiedAt; dirty = true; }
            });
            lsSet('verifyFix_v1', '1');
        }
        const seen = new Set();
        const deduped = [];
        raw.forEach(c => {
            const key = `${c.icao}|${c.chartNum}|${c.airac}`;
            if (!seen.has(key)) { seen.add(key); deduped.push(c); } else { dirty = true; }
        });
        if (dirty) lsSetJson('savedCharts', deduped);
        return deduped;
    } catch(e) { return []; }
}

function openAimPackage() {
    uiOpenExternal('https://aim.koca.go.kr/eaipPub/Package/history-en-GB.html?language=ko_KR');
}

function buildChartPdfUrl(airacStart, icao, num, name) {
    return `https://aim.koca.go.kr/eaipPub/Package/${airacStart}-AIRAC/pdf/AD/${icao}/(${num})%20${name.replace(/ /g, '%20')}.pdf`;
}

// --- IndexedDB PDF Storage ---
let _idb = null;
function openIDB() {
    if (_idb) return Promise.resolve(_idb);
    return new Promise((res, rej) => {
        const req = indexedDB.open('CduCharts', 1);
        req.onupgradeneeded = e => e.target.result.createObjectStore('pdfs');
        req.onsuccess = e => { _idb = e.target.result; res(_idb); };
        req.onerror = e => rej(e.target.error);
    });
}
async function idbPut(key, blob) {
    const db = await openIDB();
    return new Promise((res, rej) => {
        const tx = db.transaction('pdfs', 'readwrite');
        tx.objectStore('pdfs').put(blob, key);
        tx.oncomplete = res; tx.onerror = e => rej(e.target.error);
    });
}
// 연결을 닫아 iOS WebKit이 버퍼링한 blob 쓰기를 디스크로 flush하고 메모리를
// 회수하도록 유도한다(대량 저장 중 60% 부근 리셋 방지 핵심).
function idbClose() {
    if (_idb) { try { _idb.close(); } catch(e) { _swallow(e); } _idb = null; }
}
async function idbGet(key) {
    const db = await openIDB();
    return new Promise((res, rej) => {
        const tx = db.transaction('pdfs', 'readonly');
        const req = tx.objectStore('pdfs').get(key);
        req.onsuccess = e => res(e.target.result || null);
        req.onerror = e => rej(e.target.error);
    });
}
async function idbDeleteByPrefix(prefix) {
    const db = await openIDB();
    return new Promise((res, rej) => {
        const tx = db.transaction('pdfs', 'readwrite');
        const store = tx.objectStore('pdfs');
        store.getAllKeys().onsuccess = e => {
            e.target.result.filter(k => k.startsWith(prefix)).forEach(k => store.delete(k));
        };
        tx.oncomplete = res; tx.onerror = e => rej(e.target.error);
    });
}
async function idbGetAllKeys() {
    const db = await openIDB();
    return new Promise((res, rej) => {
        const tx = db.transaction('pdfs', 'readonly');
        const req = tx.objectStore('pdfs').getAllKeys();
        req.onsuccess = e => res(e.target.result);
        req.onerror = e => rej(e.target.error);
    });
}
async function refreshLocalPdfKeys() {
    try { const keys = await idbGetAllKeys(); localPdfKeys = new Set(keys); } catch(e) { localPdfKeys = new Set(); }
    renderCduContent();
}

// --- ZIP Import ---
function triggerZipImport() {
    document.getElementById('zipFileInput').click();
}

// 압축 해제된 폴더 가져오기 (메모리 절약 — JSZip 미사용)
function triggerFolderImport() {
    // 매번 새 input을 생성해 webkitdirectory를 프로퍼티로 설정
    // (정적 HTML 속성은 일부 브라우저에서 폴더 선택이 열리지 않는 문제가 있음)
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.style.display = 'none';

    // iOS/iPadOS Safari는 webkitdirectory 프로퍼티는 있으나 실제 폴더 선택이
    // 동작하지 않는다(파일 앱에 '열기' 메뉴가 없음). → 다중 파일 선택으로 처리.
    const ua = navigator.userAgent || '';
    const isIOS = /iP(ad|hone|od)/.test(ua) ||
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS 13+
    let folderSupported = false;
    if (!isIOS) {
        try {
            inp.webkitdirectory = true;
            inp.directory = true;
            folderSupported = ('webkitdirectory' in inp);
        } catch(e) { _swallow(e); }
    }

    if (!folderSupported) {
        // 폴더 선택 미지원(iPad/모바일) → 여러 PDF 파일 선택으로 대체
        inp.multiple = true;
        inp.accept = 'application/pdf,.pdf';
        if (isIOS) {
            uiAlert('아이패드/아이폰에서는 폴더 자체를 선택할 수 없습니다.\n\n파일 앱에서 압축을 푼 폴더로 들어간 뒤,\n그 안의 PDF들을 모두 선택해 주세요.\n(전체 선택: 우측 상단 ⋯ → 선택 → 모두 선택)');
        } else {
            uiAlert('이 브라우저는 폴더 선택을 지원하지 않습니다.\n압축을 푼 폴더 안의 PDF 파일들을 직접 여러 개 선택해 주세요.');
        }
    }

    inp.addEventListener('change', () => {
        handleFolderImport(inp);
        if (inp.parentNode) inp.parentNode.removeChild(inp);
    });
    document.body.appendChild(inp);
    inp.click();
}

// 이미 저장된 항목이 macOS AppleDouble(._) 등 오류 메타데이터인지 판별
function _isJunkChart(c) {
    const num = (c.chartNum || '').trim();
    const name = (c.chartName || '').trim();
    return /^\._/.test(num) || /^\._/.test(name) ||
           /^\(\._/.test(num) || /^\(\._/.test(name) ||
           /\._[A-Z0-9-]*-?TEXT/i.test(name);
}

// 파일 경로/이름에서 ICAO·차트번호·차트명 추출 (ZIP/폴더 공용)
// hintIcao: 경로에서 ICAO를 못 찾을 때(iOS 다중 파일 선택 등) 사용할 후보
function _parseChartPath(path, hintIcao) {
    if (!/\.pdf$/i.test(path)) return null;
    const baseName = path.split(/[\/\\]/).pop();
    // macOS 압축 해제 시 생기는 AppleDouble 메타데이터(._파일명, __MACOSX) 제외
    if (/^\._/.test(baseName) || /(^|[\/\\])__MACOSX([\/\\]|$)/.test(path)) return null;
    const fnUpper = baseName.toUpperCase();
    let icao = null, cat;
    const icaoM = path.match(/AD[\/\\]([A-Z]{4})[\/\\]/i);
    if (icaoM) {
        icao = icaoM[1].toUpperCase();
    } else if (/(^|[\/\\])ENR([\/\\]|[\s._-])/i.test(path) || /^\(?\s*ENR\b/.test(fnUpper)) {
        // Enroute(항로) 차트 — 특정 공항에 속하지 않음
        icao = ENROUTE_GROUP; cat = 'ENR';
    } else if (/(^|[\/\\])GEN([\/\\]|[\s._-])/i.test(path) || /^\(?\s*GEN\b/.test(fnUpper)) {
        // General(일반) 섹션 — 특정 공항에 속하지 않음
        icao = GENERAL_GROUP; cat = 'GEN';
    } else {
        // 경로에 폴더 구조가 없으면(iOS 등) 파일명에서 ICAO 토큰 탐색
        const tok = fnUpper.match(/\b([RZ][A-Z]{3})\b/); // 한국/동아시아 ICAO (RK**, ZK**)
        if (tok) icao = tok[1];
        else if (hintIcao) icao = hintIcao.toUpperCase();
        else return null;
    }
    const filename = path.split(/[\/\\]/).pop().replace(/\.pdf$/i, '').trim();
    const pm = filename.match(/^\(([^)]+)\)\s*(.*)/);
    let num, chartName;
    if (pm && pm[2]) { num = pm[1].trim(); chartName = pm[2].trim(); }
    else if (pm)     { num = pm[1].trim(); chartName = filename; }
    else {
        const anyNum = filename.match(/^(\d[\d\-A-Z.]*)\s+(.*)/i);
        if (anyNum)  { num = anyNum[1].trim(); chartName = anyNum[2].trim(); }
        else {
            // ENR 6-1 / GEN 3.2 형태 등: 앞쪽 식별자 토큰을 번호로
            const secNum = filename.match(/^((?:ENR|GEN)[\s\d.\-]*)\s*(.*)/i);
            if (secNum && secNum[2]) { num = secNum[1].trim(); chartName = secNum[2].trim(); }
            else { num = filename.slice(0, 12); chartName = filename; }
        }
    }
    return { icao, num, chartName, cat };
}

function catFromChartName(name) {
    const n = name.toUpperCase();
    if (n.includes('INSTR APCH') || n.includes('VISUAL APCH') || n.includes('ILS') || n.includes('VOR') || n.includes('NDB')) return 'IAP';
    if (n.includes('STAR') || n.includes('ARR')) return 'STAR';
    if (n.includes('SID') || n.includes('AREA CHART_DEP') || n.includes('DEP')) return 'SID';
    return 'AD';
}

function getSafeAiracInfo() {
    const airac = getAiracInfo_charts();
    if (airac.daysLeft >= 26) {
        const ref = new Date(2024, 0, 25);
        const dayMs = 86400000;
        const offset = Math.floor((new Date() - ref) / (28 * dayMs)) - 1;
        const n1 = offset + 1;
        const yr = 2024 + Math.floor((n1 - 1) / 13);
        const cn = ((n1 - 1) % 13) + 1;
        const id = yr.toString().slice(2) + cn.toString().padStart(2, '0');
        const startDate = new Date(ref.getTime() + offset * 28 * dayMs);
        const startUrl = startDate.toISOString().slice(0, 10);
        return { ...airac, id, startUrl };
    }
    return airac;
}

// ── 스트리밍 ZIP 리더 (저메모리) ─────────────────────────────
// ZIP 전체를 메모리에 올리지 않고, 파일을 조각내(file.slice) 중앙
// 디렉터리만 읽은 뒤 각 항목을 필요할 때 1개씩 슬라이스·해제(inflate)한다.
// → 대용량 AIRAC ZIP도 8GB 이하 기기에서 중단 없이 처리.
async function _zipReadSlice(file, start, len) {
    return new Uint8Array(await file.slice(start, start + len).arrayBuffer());
}
async function _streamZipEntries(file) {
    if (typeof DecompressionStream === 'undefined') throw new Error('DecompressionStream 미지원');
    // ① EOCD(End of Central Directory) 탐색 — 파일 끝 최대 65557바이트
    const tailLen = Math.min(65557, file.size);
    const tail = await _zipReadSlice(file, file.size - tailLen, tailLen);
    let eocd = -1;
    for (let i = tail.length - 22; i >= 0; i--) {
        if (tail[i] === 0x50 && tail[i+1] === 0x4b && tail[i+2] === 0x05 && tail[i+3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('ZIP 중앙 디렉터리를 찾지 못함');
    const tv = new DataView(tail.buffer, tail.byteOffset);
    const cdSize = tv.getUint32(eocd + 12, true);
    const cdOff  = tv.getUint32(eocd + 16, true);
    if (cdOff === 0xFFFFFFFF || cdSize === 0xFFFFFFFF) throw new Error('ZIP64 미지원');   // 폴백 유도
    // ② 중앙 디렉터리(작음) 읽어 항목 메타 파싱
    const cd = await _zipReadSlice(file, cdOff, cdSize);
    const cv = new DataView(cd.buffer, cd.byteOffset);
    const dec = new TextDecoder('utf-8');
    const out = [];
    let p = 0;
    while (p + 46 <= cd.length && cv.getUint32(p, true) === 0x02014b50) {
        const method   = cv.getUint16(p + 10, true);
        const compSize = cv.getUint32(p + 20, true);
        const nameLen  = cv.getUint16(p + 28, true);
        const extraLen = cv.getUint16(p + 30, true);
        const cmtLen   = cv.getUint16(p + 32, true);
        const lho      = cv.getUint32(p + 42, true);
        const name     = dec.decode(cd.subarray(p + 46, p + 46 + nameLen));
        if (lho !== 0xFFFFFFFF && compSize !== 0xFFFFFFFF && !name.endsWith('/')) {
            out.push({ name, method, compSize, lho });
        }
        p += 46 + nameLen + extraLen + cmtLen;
    }
    return out.map(e => ({
        path: e.name,
        getBuffer: async () => {
            const lh = await _zipReadSlice(file, e.lho, 30);
            const lv = new DataView(lh.buffer, lh.byteOffset);
            const dataStart = e.lho + 30 + lv.getUint16(26, true) + lv.getUint16(28, true);
            const comp = await _zipReadSlice(file, dataStart, e.compSize);   // 이 항목만 메모리에
            if (e.method === 0) return comp.buffer;   // stored(무압축)
            const stream = new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
            return await new Response(stream).arrayBuffer();
        }
    }));
}

// ZIP 안의 파일 목록을 읽는다 — 저메모리 스트리밍 리더 우선, 실패하면 JSZip 폴백.
// ZIP 파일 가져오기와 저장소 가져오기가 함께 쓴다.
async function _readZipEntries(blob) {
    try {
        return await _streamZipEntries(blob);
    } catch(streamErr) {
        console.warn('스트리밍 ZIP 실패, JSZip 폴백:', streamErr.message);
        try { await libNeed('zip'); } catch (e) { _swallow(e); /* 아래에서 알린다 */ }
        if (typeof JSZip === 'undefined') {
            throw new Error('ZIP 파일을 읽을 수 없습니다.\n(' + streamErr.message + ')');
        }
        let zip;
        try { zip = await JSZip.loadAsync(blob); }
        catch(e) {
            throw new Error('ZIP 파일을 읽을 수 없습니다.\n파일이 손상되었거나 올바른 ZIP 형식이 아닙니다.\n(' + e.message + ')');
        }
        const out = [];
        zip.forEach((path, entry) => { if (!entry.dir) out.push({ path, getBuffer: () => entry.async('arraybuffer') }); });
        return out;
    }
}

async function handleZipFile(file) {
    if (!file) return;

    importProgress = { phase: 'reading', done: 0, total: 0, found: 0, skipped: 0, error: null };
    renderCduContent();

    try {
        const rawEntries = await _readZipEntries(file);   // 실패하면 예외로 던진다

        // 차트 PDF만 필터링(메모리 절약 — blob 추출 X)
        const entries = [];
        rawEntries.forEach(e => {
            const meta = _parseChartPath(e.path);
            if (meta) entries.push({ getBuffer: e.getBuffer, ...meta });
        });

        if (entries.length === 0) {
            importProgress = null;
            renderCduContent();
            uiAlert('ZIP 파일 안에서 차트 PDF를 찾지 못했습니다.\nAIM Korea에서 받은 AIRAC ZIP 파일인지 확인해 주세요.\n(경로: .../AD/ICAO4/(번호) 차트명.pdf)');
            return;
        }

        await _saveChartEntries(entries);

    } catch(e) {
        console.error('ZIP import error:', e);
        uiAlert('ZIP 가져오기 중 오류가 발생했습니다:\n' + e.message);
        importProgress = null;
    }
    await refreshLocalPdfKeys();
}

// 선택한 파일들에서 그룹 공항코드(ICAO) 탐색
// 우선순위: ① 폴더 경로(AD/ICAO/), ② 모든 파일명의 ICAO 토큰, ③ txt 파일 내용
async function _detectGroupIcao(files) {
    // ① 폴더 경로에서
    for (const f of files) {
        const m = (f.webkitRelativePath || '').match(/AD[\/\\]([A-Z]{4})[\/\\]/i);
        if (m) return m[1].toUpperCase();
    }
    // ② 파일명(확장자 무관)에서 한국/동아시아 ICAO 토큰
    for (const f of files) {
        const name = (f.webkitRelativePath || f.name || '').toUpperCase();
        const m = name.match(/\b([RZ][A-Z]{3})\b/);
        if (m) return m[1];
    }
    // ③ txt 등 텍스트 보조 파일 내용에서 ICAO 탐색 (앞부분만 읽음)
    for (const f of files) {
        if (!/\.(txt|csv|json|xml|cfg|ini)$/i.test(f.name)) continue;
        try {
            const slice = f.slice ? f.slice(0, 65536) : f;
            const txt = (await slice.text()).toUpperCase();
            const m = txt.match(/\b([RZ][A-Z]{3})\b/);
            if (m) return m[1];
        } catch(e) { _swallow(e); }
    }
    return null;
}

// 압축 해제된 폴더에서 차트 가져오기 (JSZip 미사용 — 저메모리 기기용)
async function handleFolderImport(input) {
    const files = Array.from(input.files || []);
    input.value = '';
    if (!files.length) return;

    importProgress = { phase: 'reading', done: 0, total: 0, found: 0, skipped: 0, error: null };
    renderCduContent();

    try {
        // 선택한 파일들 중 공항코드 단서 탐색 (txt 등 보조 파일 포함)
        // 1) PDF 외 파일명에서 ICAO 토큰, 2) txt 파일 내용에서 ICAO
        let groupIcao = await _detectGroupIcao(files);

        // 1차 파싱 (경로/파일명에서 ICAO 추출, 없으면 그룹 ICAO 사용)
        const pdfFiles = files.filter(f => /\.pdf$/i.test(f.webkitRelativePath || f.name));
        let entries = [];
        for (const file of pdfFiles) {
            const path = file.webkitRelativePath || file.name;
            const meta = _parseChartPath(path, groupIcao);
            if (meta) entries.push({ getBuffer: () => file.arrayBuffer(), ...meta });
        }

        // 그래도 ICAO를 못 찾았으면 공항코드 입력 요청
        if (entries.length === 0 && pdfFiles.length > 0) {
            const hint = (await uiPrompt(
                'PDF 파일의 공항(ICAO 4코드)을 자동으로 찾지 못했습니다.\n' +
                '선택한 PDF들이 속한 공항코드를 입력해 주세요. (예: RKSI)\n' +
                '※ 한 번에 한 공항 폴더의 파일만 선택해 주세요.', ''
            ) || '').trim().toUpperCase();
            if (/^[A-Z]{4}$/.test(hint)) {
                for (const file of pdfFiles) {
                    const path = file.webkitRelativePath || file.name;
                    const meta = _parseChartPath(path, hint);
                    if (meta) entries.push({ getBuffer: () => file.arrayBuffer(), ...meta });
                }
            }
        }

        if (entries.length === 0) {
            importProgress = null;
            renderCduContent();
            uiAlert('선택한 항목에서 차트 PDF를 인식하지 못했습니다.\n\nPC: ZIP을 푼 상위 폴더를 선택\n아이패드/아이폰: 공항 폴더로 들어가 PDF들을 선택 후 공항코드 입력');
            return;
        }

        await _saveChartEntries(entries);

    } catch(e) {
        console.error('Folder import error:', e);
        uiAlert('폴더 가져오기 중 오류가 발생했습니다:\n' + e.message);
        importProgress = null;
    }
    await refreshLocalPdfKeys();
}

// ZIP/폴더 공용 저장 루프 — entries: [{ getBuffer:async()=>ArrayBuffer, icao, num, chartName }]
// opts.title — 진행 막대 제목(기본 '📂 ZIP 가져오기') · opts.head — 끝 알림 첫 줄(11c 차트 갱신)
async function _saveChartEntries(entries, opts) {
    importProgress = { phase: 'saving', done: 0, total: entries.length, found: 0, skipped: 0, error: null, title: opts && opts.title,
                       totalBytes: opts && opts.totalBytes != null ? opts.totalBytes : null, bytes: 0, cur: '' };
    renderCduContent();

    const safeAirac = getSafeAiracInfo();
    const today = new Date().toISOString().slice(0, 10);
    let saved = loadSavedCharts();
    let idbFailed = false;
    // 실패를 숫자로만 알리면 손쓸 방법이 없다. 사유별로 세어 함께 보여준다.
    const failReasons = new Map();
    let firstFailUrl = '';

    // 진행 중 부분 저장(크래시 복구용). 용량 초과 시 최근분만 보존.
    const persistSaved = () => {
        if (!lsSetJson('savedCharts', saved)) {
            console.warn('localStorage 용량 초과, 최근 50개만 보존');
            lsSetJson('savedCharts', saved.slice(-50));
        }
    };

    for (let i = 0; i < entries.length; i++) {
        const { getBuffer, icao, num, chartName, cat } = entries[i];
        try {
            // PDF를 ArrayBuffer로 추출 → IDB 저장 → 즉시 해제
            let buf = await getBuffer();
            let blob = new Blob([buf], { type: 'application/pdf' });
            buf = null; // ArrayBuffer 즉시 해제 → GC 유도

            if (!idbFailed) {
                try {
                    await idbPut(`${icao}|${num}`, blob);
                    importProgress.found++;
                } catch(idbErr) {
                    idbFailed = true;
                    console.warn('IndexedDB 저장 실패:', idbErr.message);
                }
            }
            blob = null; // Blob 참조 즉시 해제 → 저메모리 기기 GC 유도

            const alreadyIn = saved.find(s => s.icao === icao && s.chartNum === num);
            if (!alreadyIn) {
                const section = SECTION_GROUPS[icao];
                const airport = chartAirportList.find(a => a.icao === icao);
                const known = (airportSpecificCharts[icao] || []).find(c => c.num === num);
                saved.push({
                    icao, name: section ? section.name : (airport?.nameEn || icao),
                    chartNum: num, chartName: known?.name || chartName,
                    cat: cat || known?.cat || catFromChartName(chartName),
                    url: section ? '' : buildChartPdfUrl(safeAirac.startUrl, icao, num, known?.name || chartName),
                    airac: safeAirac.id, savedAt: today, status: 'unverified'
                });
            }
        } catch(e) {
            console.warn('항목 처리 실패:', icao, num, e.message);
            const why = e.name === 'AbortError' ? '응답 없음(시간 초과)' : (e.message || String(e));
            failReasons.set(why, (failReasons.get(why) || 0) + 1);
            if (!firstFailUrl) firstFailUrl = `${icao} (${num})`;
            importProgress.skipped++;
        }

        importProgress.done = i + 1;
        // 렌더 빈도 축소(매 8개) → 메인스레드/메모리 부담 감소
        if (i % 8 === 0 || (opts && opts.renderEach)) renderCduContent();
        // 증분 저장(매 10개) → 도중 리셋돼도 진행분 보존
        if (i % 10 === 9) persistSaved();
        // 매 10개마다 IndexedDB 연결을 닫아 버퍼된 쓰기를 디스크로 flush →
        // WebKit 메모리 회수. 이어서 긴 여유(300ms)로 flush/GC 시간 확보.
        if (i % 10 === 9) {
            idbClose();
            await new Promise(r => setTimeout(r, 300));
        } else {
            await new Promise(r => setTimeout(r, 20));
        }
    }

    // 최종 저장
    persistSaved();
    idbClose();

    // 완료 알림
    const msgs = [];
    if (opts && opts.head) msgs.push(opts.head);
    if (importProgress.found > 0) msgs.push(`✅ PDF 저장: ${importProgress.found}개`);
    if (idbFailed) msgs.push('⚠️ 일부 PDF는 저장 공간 부족으로 메타데이터만 저장됨\n(차트 목록에서 ↗ 외부 열기 가능)');
    if (importProgress.skipped > 0) {
        msgs.push(`⏭ 받지 못해 건너뜀: ${importProgress.skipped}개`);
        const top = [...failReasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
        if (top.length) {
            msgs.push('\n— 왜 실패했나 —');
            top.forEach(([why, n]) => msgs.push(`  · ${why} — ${n}개`));
            if (firstFailUrl) msgs.push(`  (처음 실패: ${firstFailUrl})`);
            // 가장 흔한 사유에 맞춰 다음에 할 일을 짚어 준다
            const w = top[0][0];
            if (/429|Too Many/i.test(w)) msgs.push('\n▸ 사이트가 요청 속도를 제한하고 있습니다.\n  잠시 뒤 공항 하나씩 [⤓ 받기] 로 나눠 받아 주세요.');
            else if (/HTTP 5(2[0-9]|0[24])/.test(w)) msgs.push('\n▸ 중계와 사이트 사이가 끊깁니다(522 등).\n  한꺼번에 많이 받으면 사이트가 한동안 막습니다.\n  10~30분 뒤 공항 하나씩 [⤓ 받기] 로 받아 주세요.');
            else if (/40[13]/.test(w)) msgs.push('\n▸ 접근이 거부됐습니다. 중계 코드가 eAIP 주소를 그대로\n  전달하는지 확인해 주세요.');
            else if (/시간 초과|Failed to fetch|Load failed/i.test(w)) msgs.push('\n▸ 연결이 끊깁니다. 통신 상태를 확인하고 공항 하나씩\n  [⤓ 받기] 로 나눠 받아 주세요.');
        }
    }
    if (msgs.length) await uiAlert(msgs.join('\n'));

    importProgress = null;
}

// --- PDF Viewer ---
let _pdfDoc = null, _pdfCurPage = 1;
let _pdfTx = 0, _pdfTy = 0, _pdfScale = 1;
let _pdfOx = 0, _pdfOy = 0;
let _pdfFitScale = 1, _pdfBaseW = 0, _pdfBaseH = 0;   // fit(=1배) 레이아웃
let _pdfRenderQ = 1;          // 현재 비트맵 품질 배율(선명도)
let _pdfRenderToken = 0;      // 렌더 경쟁 방지 토큰
let _pdfReqTimer = null;      // 품질 재렌더 디바운스
let _pdfResizeObs = null;     // CDU 창 크기 변화 감시(Full Screen 전환 대응)
let _pdfResizeT = null;       // 리사이즈 재렌더 디바운스

// ── 차트 위치 보정(다점 최소자승 아핀) + 항공기 위치 오버레이 ──
let _pdfChartKey = null;      // 현재 차트 키 (icao|chartNum)
let _pdfCalibration = null;   // { pts:[{fx,fy,lat,lon,name}], fit:{...} } — fx/fy는 페이지 비율(0~1)
let _pdfCalActive = false;    // 보정 수집 중 여부
let _pdfCalPts = [];          // 보정 수집 중 임시 점 목록
let _pdfAcTimer = null;       // 항공기 위치 갱신 타이머
let _pdfFixList = [];         // 현재 PDF에서 추출한 픽스 목록 [{name,lat,lon}]

// 직접 맞춘 위치는 쪽마다 따로 둔다('ICAO|번호#쪽'). 한 PDF 에 접근 절차 20여 장이 들어 있어
// 쪽마다 그림이 다르다 — 예전처럼 PDF 하나에 하나만 두면 3쪽에서 맞춘 것이 다른 쪽에도 덮여
// 엉뚱한 자리에 항공기가 그려졌다. 쪽 표시가 없는 예전 기록('ICAO|번호')은 쪽을 모르는 것으로 둔다.
function _loadChartCalib(key, page) {
    try {
        const m = lsJson('chartCalib', {});
        let cal = page != null ? m[`${key}#${page}`] : null;
        if (cal) cal.page = page;
        else { cal = m[key] || null; if (cal) cal.page = null; }
        if (!cal) return null;
        // 구버전({p1,p2}) 호환 → pts 배열로 변환
        if (!cal.pts && cal.p1 && cal.p2) cal.pts = [cal.p1, cal.p2];
        if (!cal.pts || cal.pts.length < 2) return null;
        cal.fit = _pdfFit(cal.pts);
        return cal;
    } catch(e) { return null; }
}
function _saveChartCalib(key, cal) {
    try {
        const m = lsJson('chartCalib', {});
        m[cal.page != null ? `${key}#${cal.page}` : key] = { pts: cal.pts };   // 원자료(점들)만 저장 — fit은 로드 시 재계산
        lsSetJson('chartCalib', m);
    } catch(e) { _swallow(e); }
}
function _pdfClearCalib() {
    try {
        const m = lsJson('chartCalib', {});
        const cal = _pdfCalibration;
        delete m[cal && cal.page != null ? `${_pdfChartKey}#${cal.page}` : _pdfChartKey];
        lsSetJson('chartCalib', m);
    } catch(e) { _swallow(e); }
    _pdfCalibration = _loadChartCalib(_pdfChartKey, _pdfCurPage); _pdfUpdateAcMarker();
}

// 위/경도 입력 파서 — 십진수(37.46) 또는 DMS(37 27 47 N / N37°27′) 허용
function _parseLatLonInput(s) {
    if (s == null) return null;
    s = ('' + s).trim(); if (!s) return null;
    if (/^[+-]?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
    const m = s.toUpperCase().match(/([NSEW])?\s*(\d+(?:\.\d+)?)[°\s]*(?:(\d+(?:\.\d+)?)['′\s]*)?(?:(\d+(?:\.\d+)?)["″\s]*)?([NSEW])?/);
    if (!m) return null;
    const hemi = m[1] || m[5];
    let v = parseFloat(m[2]) + (m[3] ? parseFloat(m[3]) / 60 : 0) + (m[4] ? parseFloat(m[4]) / 3600 : 0);
    if (isNaN(v)) return null;
    if (hemi === 'S' || hemi === 'W') v = -v;
    return v;
}

// 3×3 선형계 풀이(가우스 소거)
function _solve3(M, b) {
    const a = [[M[0][0], M[0][1], M[0][2], b[0]],
               [M[1][0], M[1][1], M[1][2], b[1]],
               [M[2][0], M[2][1], M[2][2], b[2]]];
    for (let i = 0; i < 3; i++) {
        let p = i;
        for (let r = i + 1; r < 3; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
        if (Math.abs(a[p][i]) < 1e-12) return null;
        [a[i], a[p]] = [a[p], a[i]];
        for (let r = 0; r < 3; r++) {
            if (r === i) continue;
            const f = a[r][i] / a[i][i];
            for (let c = i; c < 4; c++) a[r][c] -= f * a[i][c];
        }
    }
    return [a[0][3] / a[0][0], a[1][3] / a[1][1], a[2][3] / a[2][2]];
}

// 차트 보정용 작업 좌표 — 메르카토르(등각 투영).
// 종전에는 x = lon·cos(lat0), y = lat 의 정거원통(equirectangular)을 썼는데,
// 이 좌표계는 위도에 따라 동서 축척이 달라진다(cos(lat) 변화). 차트 범위가
// 위도로 0.5°만 되어도 동서 축척이 약 0.6% 어긋나, 40NM 차트에서 400m대의
// 계통 오차가 생긴다. 그 왜곡을 아핀의 비대칭 축척·전단이 억지로 흡수하면서
// 점이 적을 때 오차가 크게 튀었다.
// 메르카토르는 등각이라 국소적으로 축척이 등방(等方)이므로, 항공차트(LCC·
// 메르카토르 계열)를 회전+균일축척+평행이동(닮음변환)으로 정확히 모델링할 수 있다.
function _pdfGeoXY(lat, lon, lat0) {
    const φ = clamp(lat, -85, 85) * D2R;
    return { x: lon, y: Math.log(Math.tan(Math.PI / 4 + φ / 2)) * R2D };
}

// 닮음변환(회전·균일축척·평행이동, 4파라미터) 최소자승 — Helmert 변환.
// 점 3개면 방정식 6개 / 미지수 4개라 여유도가 2 → 클릭 오차가 평균되어 걸러진다.
//
// ★ 반전(mirror)을 반드시 함께 본다.
//   PDF 페이지 좌표는 fy 가 아래로 증가하는데 위도는 위로 증가하므로,
//   지리→페이지 변환에는 사실상 항상 거울반전이 들어간다(행렬식 < 0).
//   회전만 모델링하면 보정점 자체는 맞아도 그 밖의 영역이 좌우로 뒤집혀
//   차트 반대편에서 수십 km씩 어긋난다.
//   그래서 정회전/반전 두 가지를 모두 맞춰 보고 잔차가 작은 쪽을 쓴다.
function _pdfFitSimilarity(points, lat0) {
    const n = points.length;
    const toXY = p => _pdfGeoXY(p.lat, p.lon, lat0);
    let mx = 0, my = 0, mfx = 0, mfy = 0;
    points.forEach(p => { const q = toXY(p); mx += q.x; my += q.y; mfx += p.fx; mfy += p.fy; });
    mx /= n; my /= n; mfx /= n; mfy /= n;
    let sxx = 0, n1 = 0, n2 = 0, m1 = 0, m2 = 0;
    points.forEach(p => {
        const q = toXY(p);
        const dx = q.x - mx, dy = q.y - my, dfx = p.fx - mfx, dfy = p.fy - mfy;
        sxx += dx * dx + dy * dy;
        n1 += dx * dfx + dy * dfy;      // 정회전 ra
        n2 += dx * dfy - dy * dfx;      // 정회전 rb
        m1 += dx * dfx - dy * dfy;      // 반전 ra
        m2 += dy * dfx + dx * dfy;      // 반전 rb
    });
    if (sxx < 1e-18) return null;
    const base = { lat0, kind: 'similarity', P1: { x: mx, y: my, fx: mfx, fy: mfy }, n };
    const cand = [
        Object.assign({}, base, { mir: 0, ra: n1 / sxx, rb: n2 / sxx }),
        Object.assign({}, base, { mir: 1, ra: m1 / sxx, rb: m2 / sxx }),
    ];
    cand.forEach(f => { f.rms = _pdfResidRms(f, points); });
    // 보정점이 일직선에 가깝거나 2점뿐이면 두 해의 잔차가 사실상 같아져
    // 반전 판정이 부동소수점 잡음으로 갈린다(2점은 자유도가 같아 둘 다 정확히 맞는다).
    // 페이지 fy 는 아래로, 위도는 위로 증가하므로 반전이 물리적으로 정상 —
    // 반전이 충분히 잘 맞으면 그대로 쓰고, 정회전은 "확실히 더 잘 맞을 때"만 채택한다.
    if (cand[1].rms <= 1e-9) return cand[1];
    return (cand[0].rms < cand[1].rms * 0.5) ? cand[0] : cand[1];
}

// 아핀 최소자승(6파라미터) — 점이 4개 이상일 때만 쓴다.
// 3점이면 방정식이 정확히 6개라 항상 잔차 0으로 "완벽히" 맞지만, 그건 클릭
// 오차까지 그대로 재현한 것일 뿐이라 차트 다른 곳에서 크게 어긋난다.
function _pdfFitAffine(points, lat0) {
    let Sxx = 0, Sxy = 0, Sx = 0, Syy = 0, Sy = 0, Sn = 0;
    let bxFx = 0, byFx = 0, bnFx = 0, bxFy = 0, byFy = 0, bnFy = 0;
    points.forEach(p => {
        const { x, y } = _pdfGeoXY(p.lat, p.lon, lat0);
        Sxx += x * x; Sxy += x * y; Sx += x; Syy += y * y; Sy += y; Sn += 1;
        bxFx += x * p.fx; byFx += y * p.fx; bnFx += p.fx;
        bxFy += x * p.fy; byFy += y * p.fy; bnFy += p.fy;
    });
    const M = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, Sn]];
    const abc = _solve3(M, [bxFx, byFx, bnFx]);
    const def = _solve3(M, [bxFy, byFy, bnFy]);
    if (!abc || !def) return null;
    return { lat0, kind: 'affine', abc, def, n: points.length };
}

// 변환식으로 한 점을 페이지비율로 투영
function _pdfApply(f, lat, lon) {
    const { x, y } = _pdfGeoXY(lat, lon, f.lat0);
    if (f.kind === 'affine') {
        return { fx: f.abc[0] * x + f.abc[1] * y + f.abc[2],
                 fy: f.def[0] * x + f.def[1] * y + f.def[2] };
    }
    const dx = x - f.P1.x, dy = y - f.P1.y;
    return f.mir
        ? { fx: f.P1.fx + f.ra * dx + f.rb * dy, fy: f.P1.fy + f.rb * dx - f.ra * dy }
        : { fx: f.P1.fx + f.ra * dx - f.rb * dy, fy: f.P1.fy + f.rb * dx + f.ra * dy };
}
function _pdfResidRms(f, points) {
    let se = 0;
    points.forEach(p => {
        const e = _pdfApply(f, p.lat, p.lon);
        se += (e.fx - p.fx) ** 2 + (e.fy - p.fy) ** 2;
    });
    return Math.sqrt(se / points.length);
}
// leave-one-out 교차검증 — 한 점씩 빼고 맞춘 뒤 뺀 점을 얼마나 맞히는지.
// 3점 아핀처럼 "잔차 0"이 나오는 모델의 실제 정확도를 정직하게 재는 지표.
function _pdfLooRms(points, builder, lat0) {
    // 4점 미만이면 한 점을 빼는 순간 남은 점이 미지수와 같거나 적어져
    // (닮음 4파라미터 ↔ 2점 4방정식) 교차검증 값이 발산한다. 의미 없으므로 생략.
    if (points.length < 4) return null;
    let se = 0, cnt = 0;
    for (let i = 0; i < points.length; i++) {
        const sub = points.filter((_, j) => j !== i);
        const f = builder(sub, lat0);
        if (!f) return null;
        const e = _pdfApply(f, points[i].lat, points[i].lon);
        se += (e.fx - points[i].fx) ** 2 + (e.fy - points[i].fy) ** 2;
        cnt++;
    }
    return cnt ? Math.sqrt(se / cnt) : null;
}

// 보정점들로부터 좌표→페이지비율 변환식 계산
//  2~3점 : 닮음변환(회전·균일축척·평행이동) — 자유도가 낮아 클릭 오차에 강하다
//  4점 이상: 닮음/아핀 중 leave-one-out 교차검증 오차가 작은 쪽을 고른다
//            (차트에 실제 비대칭 축척이 있으면 아핀이, 아니면 닮음이 이긴다)
// 보정점 배치의 '펼침 정도' — 0에 가까울수록 일직선(변환이 불안정).
// 점들의 2차 모멘트 고윳값 비(작은쪽/큰쪽)의 제곱근.
function _pdfSpread(points, lat0) {
    const n = points.length; if (n < 3) return 0;
    let mx = 0, my = 0;
    const q = points.map(p => _pdfGeoXY(p.lat, p.lon, lat0));
    q.forEach(v => { mx += v.x; my += v.y; }); mx /= n; my /= n;
    let a = 0, b = 0, c = 0;
    q.forEach(v => { const dx = v.x - mx, dy = v.y - my; a += dx * dx; b += dx * dy; c += dy * dy; });
    const tr = a + c, det = a * c - b * b;
    const disc = Math.max(0, tr * tr / 4 - det);
    const l1 = tr / 2 + Math.sqrt(disc), l2 = tr / 2 - Math.sqrt(disc);
    return l1 > 1e-18 ? Math.sqrt(Math.max(0, l2) / l1) : 0;
}

function _pdfFit(points) {
    const lat0 = points.reduce((s, p) => s + p.lat, 0) / points.length;
    if (points.length < 2) return null;
    const sim = _pdfFitSimilarity(points, lat0);
    if (points.length < 4) {
        if (!sim) return null;
        sim.rms = _pdfResidRms(sim, points);
        sim.loo = _pdfLooRms(points, _pdfFitSimilarity, lat0);
        sim.spread = _pdfSpread(points, lat0);
        return sim;
    }
    const aff = _pdfFitAffine(points, lat0);
    const simLoo = _pdfLooRms(points, _pdfFitSimilarity, lat0);
    const affLoo = _pdfLooRms(points, _pdfFitAffine, lat0);
    let pick = aff || sim;
    if (aff && sim && simLoo != null && affLoo != null && simLoo <= affLoo) pick = sim;
    if (!pick) return null;
    pick.rms = _pdfResidRms(pick, points);
    pick.loo = (pick.kind === 'affine') ? affLoo : simLoo;
    pick.spread = _pdfSpread(points, lat0);
    return pick;
}

// 위경도 → 지금 쪽의 비율 자리 { fx, fy, inside } — 직접 맞춘 것 또는 차트 눈금 자동 맞춤(11d-chartgeo)
function _pdfLatLonToFrac(lat, lon) {
    const a = _pdfActiveGeo(); if (!a) return null;
    if (a.kind === 'auto') return chartGeoToFrac(a.g, lat, lon);
    const f = _pdfApply(a.cal.fit, lat, lon);
    return f ? Object.assign(f, { inside: true }) : null;
}

// 보정점 중 유난히 어긋난 점 찾기(4점 이상). 한 점을 잘못 찍으면 전체가 끌려간다.
// 잔차가 중앙값의 3배를 넘고 절대값도 의미 있게 클 때만 지목한다.
// 보정점끼리 모순되는지 검사.
// 각 쌍의 축척(지도상 거리 ÷ 페이지상 거리)은 모두 같아야 한다. 한 점의 좌표를
// 잘못 고르면 그 점이 낀 쌍의 축척만 어긋나므로 최대/최소 비가 커진다.
// 3점이면 어긋난 쌍이 둘이라 "누가 범인인지"는 특정할 수 없고 모순 여부만 알 수 있다.
function _pdfScaleCheck(points) {
    if (!points || points.length < 3) return null;
    const v = [];
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
        const fd = Math.hypot(points[i].fx - points[j].fx, points[i].fy - points[j].fy);
        const gd = distance(points[i].lat, points[i].lon, points[j].lat, points[j].lon) * NM2M;
        if (fd > 0.02 && gd > 50) v.push(gd / fd);      // 너무 가까운 쌍은 잡음이라 제외
    }
    if (v.length < 3) return null;
    v.sort((a, b) => a - b);
    return { ratio: v[v.length - 1] / v[0], med: v[Math.floor(v.length / 2)] };
}

// 잘못 찍은 점 찾기(4점 이상).
// 단순 잔차로는 못 잡는다 — 최소자승이 오차를 모든 점에 고르게 나눠 실어서
// 한 점이 크게 틀려도 개별 잔차는 비슷해진다.
// 진짜 신호는 "그 점을 빼면 나머지가 갑자기 잘 맞는가" 다.
// 점 i 를 뺀 부분집합의 잔차가 다른 경우들보다 뚜렷이 작고, 동시에 뺀 점 i 의
// 예측 오차가 크면 그 점을 잘못 찍은 것으로 본다.
function _pdfWorstPoint(fit, points) {
    if (!points || points.length < 4) return null;
    const lat0 = points.reduce((a, p) => a + p.lat, 0) / points.length;
    const st = [];
    for (let i = 0; i < points.length; i++) {
        const sub = points.filter((_, j) => j !== i);
        const f = _pdfFitSimilarity(sub, lat0);
        if (!f) return null;
        const e = _pdfApply(f, points[i].lat, points[i].lon);
        st.push({ i, sub: f.rms, loo: Math.hypot(e.fx - points[i].fx, e.fy - points[i].fy),
                  name: points[i].name });
    }
    const med = st.map(r => r.sub).slice().sort((a, b) => a - b)[Math.floor(st.length / 2)] || 0;
    const best = st.reduce((a, b) => (b.sub < a.sub ? b : a));
    if (med <= 1e-9) return null;                  // 전부 잘 맞음
    if (best.sub > med * 0.34) return null;        // 특별히 튀는 점 없음
    if (best.loo < 0.01) return null;              // 페이지 1% 미만이면 무시
    return { label: best.name || `${best.i + 1}번`, d: best.loo };
}

// 보정 RMS 잔차를 미터로 근사 (가장 멀리 떨어진 두 점의 지리거리/비율거리 사용)
function _pdfCalibRmsMeters(pts, rmsFrac) {
    if (!pts || pts.length < 2 || !rmsFrac) return null;
    let best = 0, mpp = null;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const fd = Math.hypot(pts[i].fx - pts[j].fx, pts[i].fy - pts[j].fy);
        if (fd > best) {
            best = fd;
            const gd = distance(pts[i].lat, pts[i].lon, pts[j].lat, pts[j].lon) * NM2M; // NM→m
            mpp = fd > 0 ? gd / fd : null;
        }
    }
    return mpp ? rmsFrac * mpp : null;
}

// 이름 오인식을 막기 위한 불용어(약어/단위/제목 등)
const _PDF_FIX_STOP = new Set([
    'STATION','CHART','APPROACH','INSTRUMENT','APPROACHES','ELEV','ELEVATION','ALT','ALTITUDE',
    'VAR','BRG','DIST','HOLDING','EMERG','EMERGENCY','MAX','MIN','MNM','RVR','VIS','CAT','APCH',
    'MSA','IAF','FAF','MAPT','RWY','RUNWAY','AIP','KOREA','REPUBLIC','TRANS','LEVEL','FEET',
    'INBD','OUTBD','TRACK','COURSE','RADIAL','ARC','THR','THRESHOLD','MISSED','CLIMB','TURN',
    'NORTH','SOUTH','EAST','WEST','AND','THE','FOR','WITH','FROM','NOTE','WARNING','CAUTION',
    // 좌표표(WGS-84 테이블) 헤더/열 이름
    'WPT','FIX','NAME','POINT','LAT','LATN','LONG','LON','WGS','IDENT','TYPE','REMARK','REMARKS',
    'SEQ','GEO','COORD','COORDS','DEG','MIN','SEC','FT','NM','MSL','AMSL','AGL','MHZ','KHZ','CH','FREQ',
    // 영문 문장 전치사/짧은 단어(이름 오인 방지)
    'TO','AT','ON','OR','BY','NO','OF','IN','IF','UNABLE','THEN','UNTIL','ABOVE','BELOW',
    // 관제기관/통신 약어
    'APP','DEP','TWR','GND','CTR','ATIS','CTAF','FREQ','CONTACT'
]);

// PDF 텍스트 조각들을 시각적 '행(row)'으로 재구성
//  pdf.js 텍스트 아이템의 transform에서 x(=t[4]), y(=t[5])를 얻어
//  같은 y(허용오차 내)끼리 묶고 x 순으로 정렬 → 표의 실제 행을 복원
function _pdfPageRows(tc) {
    const items = [];
    for (const it of tc.items) {
        const s = (it.str || '').trim();
        if (!s) continue;
        const t = it.transform || [1,0,0,1,0,0];
        const h = Math.abs(t[3]) || Math.abs(t[0]) || 8;   // 글자 높이(행 병합 허용오차 기준)
        items.push({ s: s.toUpperCase(), x: t[4], y: t[5], h });
    }
    // y 내림차순(페이지 위→아래) 정렬 후 같은 행끼리 묶기
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows = [];
    for (const it of items) {
        const tol = Math.max(3, it.h * 0.6);
        const row = rows.length ? rows[rows.length - 1] : null;
        if (row && Math.abs(row.y - it.y) <= tol) {
            row.items.push(it);
            row.y = (row.y * (row.items.length - 1) + it.y) / row.items.length; // 평균 y 유지
        } else {
            rows.push({ y: it.y, items: [it] });
        }
    }
    rows.forEach(r => {
        r.items.sort((a, b) => a.x - b.x);
        r.text = r.items.map(i => i.s).join(' ');
    });
    return rows;
}

// ── 위도/경도 토큰 스캐너 ──────────────────────────────
// 지원 표기(접미형·접두형 모두):
//   컴팩트: 355032.0N / N355032.0        구분자: 35°50'32.0"N / 35 50 32.0 N / 35-50-32.0N
//   도분:   3550.53N                      접두 구분자: N35°50'32.0"
function _pdfScanCoordTokens(T, isLon) {
    const H = isLon ? '[EW]' : '[NS]';
    const degLen = isLon ? 3 : 2;
    const dmsLen = isLon ? 7 : 6;         // 컴팩트 DDDMMSS / DDMMSS
    const dmLen  = isLon ? 5 : 4;         // 도분 DDDMM.m / DDMM.m
    const found = [];
    const push = (start, end, hemi, deg, mn, sc) => {
        if (mn >= 60 || sc >= 60) return;
        if (!isLon && deg > 90) return;
        if (isLon && deg > 180) return;
        let v = deg + mn / 60 + sc / 3600;
        if (hemi === 'S' || hemi === 'W') v = -v;
        found.push({ v, start, end });
    };
    let m, re;
    // ── 반구문자를 어느 좌표의 것으로 볼지가 이 함수의 핵심 ──
    // 접미형에서 반구문자 뒤에 숫자가 바로 오면 그건 "다음 좌표의 접두문자"일 수
    // 있다. 단 `375944N1284412E` 처럼 붙여 쓴 좌표쌍이면 진짜 접미문자다.
    // → 뒤가 숫자가 아니거나, 반대쪽 좌표 모양이 이어질 때만 접미로 인정한다.
    const OPP = isLon ? '\\d{6}(?:\\.\\d+)?[NS]' : '\\d{7}(?:\\.\\d+)?[EW]';
    const SUF = '(' + H + ')(?=$|[^\\d]|' + OPP + ')';
    // 공백을 사이에 둔 접미형용 — 반구문자 뒤 공백까지 건너뛰고 같은 판단을 한다
    const OPPS = isLon ? '\\d{6}(?:\\.\\d+)?\\s*[NS]' : '\\d{7}(?:\\.\\d+)?\\s*[EW]';
    // 주의: [^\\d] 만 쓰면 \\s* 가 0개 매칭될 때 공백 자체가 '비숫자'로 인정되어
    // `37°59'44" E 128°44'12"` 의 E 를 앞 숫자의 접미문자로 잘못 붙인다.
    // 공백을 모두 건너뛴 다음 글자가 공백도 숫자도 아닐 때만 접미로 본다.
    const SUFSP = '(' + H + ')(?=\\s*$|\\s*[^\\s\\d]|\\s*' + OPPS + ')';
    // 접두형에서는 반대로, 반구문자가 "앞 좌표의 꼬리"이면 안 된다.
    // 예) `128°44'12"E 38°03'48"N` 에서 경도를 찾을 때 앞 경도의 끝 E 를 집어
    //     뒤 위도 숫자와 짝지으면 38°E 라는 엉뚱한 경도가 만들어진다.
    const PRE = '(^|[^\\d"″\'′.])';

    // ① 컴팩트 접미형: DDMMSS(.s)H — 붙여쓴 경우
    re = new RegExp('(\\d{' + dmsLen + '}(?:\\.\\d+)?)' + SUF, 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index, re.lastIndex, m[2], +m[1].slice(0, degLen), +m[1].slice(degLen, degLen + 2), +m[1].slice(degLen + 2));
    // ①b 컴팩트 접미형(공백 있음) — 뒤에 숫자가 오면 접두문자이므로 제외
    re = new RegExp('(\\d{' + dmsLen + '}(?:\\.\\d+)?)\\s+' + SUFSP, 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index, re.lastIndex, m[2], +m[1].slice(0, degLen), +m[1].slice(degLen, degLen + 2), +m[1].slice(degLen + 2));

    // ② 컴팩트 접두형: HDDMMSS(.s)
    re = new RegExp(PRE + '(' + H + ')\\s*(\\d{' + dmsLen + '}(?:\\.\\d+)?)(?!\\d)', 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index + m[1].length, re.lastIndex, m[2], +m[3].slice(0, degLen), +m[3].slice(degLen, degLen + 2), +m[3].slice(degLen + 2));

    // ③ 구분자 접미형: DD°MM'SS(.s)"H (반구문자가 바로 붙은 경우)
    re = new RegExp('(\\d{1,' + degLen + '})[°\\s-]+(\\d{2})[\'′\\s-]+(\\d{2}(?:\\.\\d+)?)["″]*' + SUF, 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index, re.lastIndex, m[4], +m[1], +m[2], +m[3]);
    // ③b 구분자 접미형(공백으로 떨어진 경우) — 뒤에 숫자가 오면 접두문자이므로 제외
    re = new RegExp('(\\d{1,' + degLen + '})[°\\s-]+(\\d{2})[\'′\\s-]+(\\d{2}(?:\\.\\d+)?)["″]?\\s+' + SUFSP, 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index, re.lastIndex, m[4], +m[1], +m[2], +m[3]);

    // ④ 구분자 접두형: H DD°MM'SS(.s)"
    re = new RegExp(PRE + '(' + H + ')\\s*(\\d{1,' + degLen + '})[°\\s-]+(\\d{2})[\'′\\s-]+(\\d{2}(?:\\.\\d+)?)["″]?', 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index + m[1].length, re.lastIndex, m[2], +m[3], +m[4], +m[5]);

    // ⑤ 도분형: DDMM.mH / HDDMM.m
    re = new RegExp('(\\d{' + dmLen + '}\\.\\d+)\\s*' + SUF, 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index, re.lastIndex, m[2], Math.floor(+m[1] / 100), (+m[1]) % 100, 0);
    re = new RegExp(PRE + '(' + H + ')\\s*(\\d{' + dmLen + '}\\.\\d+)(?!\\d)', 'g');
    while ((m = re.exec(T)) !== null)
        push(m.index + m[1].length, re.lastIndex, m[2], Math.floor(+m[3] / 100), (+m[3]) % 100, 0);

    // 위치순 정렬 + 겹치는 매치 제거(같은 숫자를 여러 패턴이 잡는 경우)
    found.sort((a, b) => (a.start - b.start) || (a.end - b.end));
    const out = [];
    for (const f of found) {
        if (out.length && f.start < out[out.length - 1].end) continue;
        out.push(f);
    }
    return out;
}
function _pdfRowCoords(T) {
    const lats = _pdfScanCoordTokens(T, false);
    const lons = _pdfScanCoordTokens(T, true);
    const out = [];
    let li = 0;
    for (const la of lats) {
        while (li < lons.length && lons[li].end <= la.start) li++;   // 위도보다 앞의 경도는 건너뜀
        if (li >= lons.length) break;
        out.push({ lat: la.v, lon: lons[li].v, start: la.start });
        li++;
    }
    return out;
}

// 한 행에서 포인트 이름·종류 추출 (좌표 앞부분 토큰 우선 = 표의 이름 열)
function _pdfRowNameType(T, coordStart) {
    const before = T.slice(0, coordStart);
    // 이름 후보: 2~5자 대문자 토큰(불용어 제외). 표에서는 맨 왼쪽 열이 포인트명이므로
    // '좌표 앞 구간에서 가장 마지막이 아니라 첫 번째' 유효 토큰을 우선한다.
    const toks = before.match(/\b[A-Z]{2,5}\b/g) || [];
    let nm = '';
    for (const t of toks) { if (!_PDF_FIX_STOP.has(t) && t.length >= 3) { nm = t; break; } }
    // 없으면 2자(항법시설 IDENT 등)도 허용
    if (!nm) for (const t of toks) { if (!_PDF_FIX_STOP.has(t)) { nm = t; break; } }

    // 행에 표기된 DME 거리 추출: '12.5 DME' / 'DME 12.5' / 'D12.5'
    // (단, 'KUZ DME'처럼 시설명 뒤의 DME는 거리 아님 → 숫자 동반 시에만)
    let dme = '';
    // DME 뒤 숫자는 소수점 필수(좌표 도分 숫자 오인 방지: 'VOR/DME 35 54…')
    let dm = T.match(/\b(\d{1,3}(?:\.\d+)?)\s*DME\b/) || T.match(/\bDME\s*(\d{1,3}\.\d+)\b/) || T.match(/\bD(\d{1,3}\.\d+)\b/);
    if (dm) dme = dm[1];

    // 접근절차 핵심 픽스(IAF/FAF/IF)와 항법시설(VOR/DME 등)을 최우선 추출
    if (/\bFAF\b/.test(T)) return { name: nm, type: 'FAF', priority: 3, dme };
    if (/\bIAF\b/.test(T)) return { name: nm, type: 'IAF', priority: 3, dme };
    // IF(중간픽스): (IF), IF/, /IF 라벨은 항상 인정.
    // 단독 IF는 영문 문장("IF UNABLE" 등)과 혼동되므로 짧은 표 행에서만 인정
    const alphaWords = (T.match(/\b[A-Z]{2,}\b/g) || []).length;
    if (/\(IF\)|\bIF\s*\/|\/\s*IF\b/.test(T) || (alphaWords <= 4 && /(^|\s)IF(\s|$)/.test(T)))
        return { name: nm, type: 'IF', priority: 3, dme };
    const nav = T.match(/\b([A-Z]{2,4})\s+(VORTAC|VOR\/DME|VOR|DME|TACAN|NDB)\b/);
    if (nav && !_PDF_FIX_STOP.has(nav[1])) return { name: nav[1], type: nav[2] === 'VOR/DME' ? 'VOR/DME' : nav[2], priority: 3, dme };
    if (/\b(WPT|WAYPOINT|FIX)\b/.test(T) && nm) return { name: nm, type: '', priority: 2, dme };
    if (nm) return { name: nm, type: '', priority: 1, dme };
    return { name: '', type: '', priority: 0, dme };
}

// PDF 전체 페이지에서 픽스(이름+좌표) 자동 추출 — 행(표) 기반
let _pdfNoTextLayer = false;   // 스캔본(텍스트 레이어 없음) 감지 플래그
async function _pdfExtractFixes() {
    _pdfFixList = [];
    _pdfNoTextLayer = false;
    if (!_pdfDoc) return;
    const seen = new Set();
    let totalChars = 0;
    for (let pg = 1; pg <= _pdfDoc.numPages; pg++) {
        let rows;
        try {
            const p = await _pdfDoc.getPage(pg);
            rows = _pdfPageRows(await p.getTextContent());
        } catch(e) { continue; }
        rows.forEach(r => { totalChars += r.text.length; });
        for (let ri = 0; ri < rows.length; ri++) {
            const T = rows[ri].text;
            let coords = _pdfRowCoords(T);
            // 위도만 있고 경도가 없는 행(셀 세로 배치): 다음 행에서 경도를 찾아 짝짓기
            if (coords.length === 0 && ri + 1 < rows.length) {
                const lats = _pdfScanCoordTokens(T, false);
                if (lats.length && _pdfScanCoordTokens(T, true).length === 0) {
                    const lonsNext = _pdfScanCoordTokens(rows[ri + 1].text, true);
                    coords = lats.slice(0, lonsNext.length)
                        .map((la, i) => ({ lat: la.v, lon: lonsNext[i].v, start: la.start }));
                }
            }
            for (const c of coords) {
                let info = _pdfRowNameType(T, c.start);
                // 셀 줄바꿈 등으로 이름이 윗행에 있는 경우: 윗행에서 이름만 보충
                if (!info.name && ri > 0) {
                    const up = _pdfRowNameType(rows[ri - 1].text, rows[ri - 1].text.length);
                    if (up.name) info = { name: up.name, type: info.type || up.type, priority: Math.max(info.priority, up.priority, 1) };
                }
                _pdfAddFix(info, c.lat, c.lon, seen);
            }
        }
    }
    // 텍스트가 거의 없으면 스캔 이미지 PDF로 판단(자동 추출 불가 안내용)
    if (totalChars < 40) _pdfNoTextLayer = true;
    _pdfPruneFixes();
    // IAF/FAF → 항법시설/WPT표 → 명명픽스 → 무명 순 정렬(매칭 편의)
    _pdfFixList.sort((a, b) => (b.priority - a.priority) || ((b.named ? 1 : 0) - (a.named ? 1 : 0)) || a.name.localeCompare(b.name));
}

// 추출 결과 정제 — 차트 한 장에 실린 픽스들은 서로 가까이 모여 있다.
// 표를 세로로 읽거나 정규식이 엉뚱한 숫자를 물면 경도가 위도값으로 잘못
// 읽히는 등의 좌표가 섞이는데(예: 38°03'48"N 38°03'48"E), 그런 점 하나가
// 보정 목록에 남아 선택되면 전체 매핑이 망가진다. 여기서 미리 걸러낸다.
const _PDF_FIX_MAX_NM = 300;   // 기준점에서 이만큼 넘게 떨어지면 오인식으로 본다
function _pdfPruneFixes() {
    if (_pdfFixList.length < 2) return;
    // 기준점: 차트 ICAO 의 공항 위치를 우선 사용, 없으면 좌표 중앙값
    let cLat = null, cLon = null;
    try {
        const icao = (_pdfChartKey || '').split('|')[0];
        const ap = (typeof APT_LATLNG !== 'undefined') ? APT_LATLNG[icao] : null;
        if (ap) { cLat = ap[0]; cLon = ap[1]; }
    } catch(e) { _swallow(e); }
    if (cLat === null) {
        const med = arr => { const v = arr.slice().sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
        cLat = med(_pdfFixList.map(f => f.lat));
        cLon = med(_pdfFixList.map(f => f.lon));
    }
    const keep = _pdfFixList.filter(f => distance(f.lat, f.lon, cLat, cLon) <= _PDF_FIX_MAX_NM);
    // 전부 걸러지면(기준점이 잘못된 경우) 원본을 유지한다
    if (keep.length >= 2 && keep.length < _pdfFixList.length) {
        _pdfFixDropped = _pdfFixList.length - keep.length;
        _pdfFixList = keep;
    } else _pdfFixDropped = 0;
}
// (이어지는 부분은 js/11b-charts-pdf.js — 파일이 커서 나눴다 · 효율 19)
