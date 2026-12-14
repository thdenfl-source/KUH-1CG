// ─────────────────────────────────────────────────────────────
// data/helipads.js — 병원 헬기장(권역외상센터 · 거점 병원 옥상 · 지상 헬기장) — 환자 이송 연습용
//   자리는 공개 지도에서 본 병원 건물 가운데의 대략 값(수십 m 어긋날 수 있다) — 확인 필요 · 실제 운항은 병원 · 관할 기관 자료로 확인한다
//   h  : 착륙면 높이(ft · 해면 위 — 옥상이면 건물 높이를 더한 대략 값 · 모르면 0)
//   roof: 옥상(true) · 지상(false)   ·   trauma: 권역외상센터
//   교범 · AIP 자료가 아니다 — 연습 화면(📍 Nearest → Helipad · 3D 지도 H 표지)에만 쓴다
// ─────────────────────────────────────────────────────────────
const HELIPADS = [
  { id: 'H-AJOU',  name: '아주대병원(수원)',          lat: 37.2795, lon: 127.0466, h: 330, roof: true,  trauma: true },
  { id: 'H-GIL',   name: '가천대 길병원(인천)',        lat: 37.4524, lon: 126.7072, h: 300, roof: true,  trauma: true },
  { id: 'H-UIJ',   name: '의정부성모병원',             lat: 37.7586, lon: 127.0778, h: 350, roof: true,  trauma: true },
  { id: 'H-NMC',   name: '국립중앙의료원(서울)',        lat: 37.5671, lon: 127.0050, h: 200, roof: true,  trauma: true },
  { id: 'H-WONJ',  name: '원주세브란스기독병원',        lat: 37.3489, lon: 127.9466, h: 560, roof: true,  trauma: true },
  { id: 'H-GNA',   name: '강릉아산병원',               lat: 37.8180, lon: 128.9068, h: 120, roof: false, trauma: true },
  { id: 'H-DKU',   name: '단국대병원(천안)',           lat: 36.8424, lon: 127.1720, h: 380, roof: true,  trauma: true },
  { id: 'H-CBNU',  name: '충북대병원(청주)',           lat: 36.6229, lon: 127.4612, h: 330, roof: true,  trauma: true },
  { id: 'H-EULJ',  name: '을지대병원(대전)',           lat: 36.3554, lon: 127.3809, h: 400, roof: true,  trauma: true },
  { id: 'H-WKU',   name: '원광대병원(익산)',           lat: 35.9657, lon: 126.9586, h: 200, roof: true,  trauma: true },
  { id: 'H-JBNU',  name: '전북대병원(전주)',           lat: 35.8471, lon: 127.1406, h: 300, roof: true,  trauma: true },
  { id: 'H-CNU',   name: '전남대병원(광주)',           lat: 35.1424, lon: 126.9213, h: 320, roof: true,  trauma: true },
  { id: 'H-MPKH',  name: '목포한국병원',               lat: 34.7972, lon: 126.4310, h: 150, roof: true,  trauma: true },
  { id: 'H-KNU',   name: '경북대병원(대구)',           lat: 35.8664, lon: 128.6047, h: 350, roof: true,  trauma: true },
  { id: 'H-ADH',   name: '안동병원',                  lat: 36.5651, lon: 128.7120, h: 450, roof: true,  trauma: true },
  { id: 'H-UUH',   name: '울산대병원',                 lat: 35.5254, lon: 129.4311, h: 200, roof: true,  trauma: true },
  { id: 'H-PNUH',  name: '부산대병원',                 lat: 35.1005, lon: 129.0173, h: 250, roof: true,  trauma: true },
  { id: 'H-GNUH',  name: '경상국립대병원(진주)',        lat: 35.1762, lon: 128.0956, h: 260, roof: true,  trauma: true },
  { id: 'H-HALLA', name: '제주한라병원',               lat: 33.4895, lon: 126.4848, h: 300, roof: true,  trauma: true },
  { id: 'H-SNUBH', name: '서울대병원(서울)',           lat: 37.5796, lon: 126.9990, h: 330, roof: true,  trauma: false },
  { id: 'H-PSH',   name: '포항(거점 병원 · 남구)',      lat: 36.0190, lon: 129.3430, h: 150, roof: true,  trauma: false },
  { id: 'H-YSH',   name: '여수(거점 병원)',            lat: 34.7600, lon: 127.6620, h: 150, roof: true,  trauma: false },
  { id: 'H-TYH',   name: '통영(거점 병원)',            lat: 34.8540, lon: 128.4300, h: 120, roof: true,  trauma: false },
];
