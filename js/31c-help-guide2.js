'use strict';
// ══════════════════════════════════════════════════════
// 31c-help-guide2.js — ❓ 도움말 창의 📖 사용 안내 글 — 뒤 조각(4 PFD · HOVER PAGE ~ 11 흰수리 Cockpit · 교신)
//   앞 조각 · 읽는 법은 31b-help-guide.js 머리 글을 본다(관리 9 — 둘로 나눴다).
// ══════════════════════════════════════════════════════
(self.HELP_GUIDE_PARTS = self.HELP_GUIDE_PARTS || [])[1] = String.raw`<h3>4. PFD · HOVER PAGE</h3>
<ul>
  <li><b>PFD 배치</b>(실기 PFD 형식): 자세계 하늘·땅이 위쪽 전체를 덮고, 그 위에 <b>속도계</b>(왼쪽 · 아래 <b>GS</b> 칸)와
      <b>고도계 + 승강계</b>(오른쪽 · 위 <b>RA</b> 칸 — 2,500ft 위면 RA UP · 아래 <b>QNH</b> 칸)가 반투명으로 얹힙니다.
      아래쪽은 땅 빛이 이어진 위에 왼쪽 <b>엔진 파라미터</b>(TGT · NG · TQ1/TQ2 · NP1/NR/NP2), 가운데 HSI, 오른쪽 <b>레이더 고도계(CRHT)</b> 테이프가
      반투명으로 얹힙니다. <b>HSI 나침반 중심은 자세계 중심과 같은 세로선</b>이고, TAS · OAT · GS · ISA 는 HSI 왼쪽 아래에 한 줄에 하나씩 네 줄입니다.
      엔진 파라미터의 TQ 막대에는 HOV · Vy · MTA 선이 그대로 있고, TGT · NG · NP 값은 지금은 토크·NR·엔진 상태(AEO/OEI/IDLE)에서
      어림한 값입니다(엔진 모델은 차차 갖춥니다). 엔진이 돌면 <b>NP 는 거버너가 100% 를 지키고</b>, 레버를 내려 NR 이 넘치면
      바늘이 갈라져 NR 만 오릅니다(출력을 넘겨 당겨 NR 이 처지면 NP 도 함께 처짐). NR 막대 띠는 자동회전 RPM 수정표(녹 88~110 · 황 84~88/110~114 · 적)입니다.</li>
  <li><b>NAV SRC</b>(PFD 소프트키 <b>Active NAV</b> — FCP 버튼은 없앴습니다): VOR1(NAV1) → VOR2(NAV2) → FMS. NAV1·NAV2는 CDU에서 튜닝한 VOR을 따라갑니다.</li>
  <li><b>AIP 계기 접근 절차</b> — 비행계획 ＋ ADD APPROACH 에 AIP 차트(AD 2.24)의 접근이 공항마다 들어 있습니다
      (ILS · LOC · VOR · TACAN · RNP · IAF/IF → FAF → 시단 → 실패접근). 웨이포인트에는 차트 고도 제약(AT · 이상 · 이하)이 실리고,
      VNAV 를 켜면 그 고도를 따릅니다(저절로 켜지지는 않습니다). 같은 활주로에 IAF 가 여럿이면 이름 끝에 · IAF 를 붙여 나눴습니다.</li>
  <li><b>AIP 출발 절차(SID)</b> — 비행계획 IFR → DEP 에서 고릅니다. RNAV/RNP SID 는 코딩 표의 경유점 그대로, 재래식 SID 는 차트의 VOR/DME 점
      (예: <b>KWA R037 D10</b> — KWA 037° 방사선 10NM)을 이어 만들었습니다(바람 없이 계산한 선회점). 레이더 유도만 하는 RADAR 출발은 경유점이 없어 목록에 없습니다.</li>
  <li><b>접근절차 자동 튜닝</b> — 비행계획에서 접근절차를 불러오면(＋ ADD APPROACH) <b>NAV1 은 그 공항의 VOR</b>,
      <b>NAV2 는 그 활주로의 LOC</b> 주파수로 저절로 맞춥니다(알림으로 보여 줍니다). VOR 은 절차 경로에 든 VOR →
      비행장 자료의 VOR(공항 25NM 안 — 주파수가 같은 먼 국은 잡지 않습니다) → 공항에서 가장 가까운 VOR(30NM 안) 순으로,
      LOC 는 절차 이름의 활주로(RWY 36R) → 같은 방향 → 그 공항의 다른 LOC 순으로 고릅니다. 맞출 국이 없으면 그대로 둡니다.</li>
  <li><b>RNP</b>: FCP 아래 줄. <b>4 / 2 / 1 / 0.3</b> NM — CDI 최대편위(스케일)를 정합니다.</li>
  <li><b>MG (Slaved) / DG</b> — 방향 기준(MAS). <b>LOWER 창 AHRS 패널</b>에서 정합니다: <b>AHRS 노브</b>(1 · N · 2 · BACKUP)가 PFD 에 쓰는 AHRS 를 고르고
      (2 면 AHRS 2, 그 밖은 AHRS 1), 고른 AHRS 의 <b>TG/MG DG</b> 버튼이 들어가 있으면 DG · 나와 있으면 MG(Slaved) 입니다.
      DG 일 때 고른 AHRS 의 <b>HIQ</b> 노브를 돌리면 한 칸에 1° 씩 HSI 를 맞춥니다(노브는 다시 가운데로).
      3D 창(Cockpit Mode)의 MG/DG 버튼은 없앴습니다 — <b>기종마다 제 패널</b>에서 정합니다
      (팬더 하부 콘솔 DG 스위치 · CN-235 계기판 · KA-32 센터 콘솔 <b>HDG SYS MAG/GYRO</b> 스위치와 SET −/+ ·
      Bell 206 · R22 계기판 방향지시계 오른쪽 아래 <b>SLAVE/FREE</b> 스위치와 왼쪽 아래 노브 — 노브 왼쪽 반 −1° · 오른쪽 반 +1°).
      <b>MG (Slaved)</b> — 방향 자이로를 <b>지구 자기장</b>에 늘 맞춥니다: HSI 가 지도와 꼭 맞습니다(처음 상태).
      <b>DG</b> — <b>방향 자이로만</b>으로 방향을 정합니다: 지구 자전 등으로 <b>1시간에 약 6°</b> 씩 HSI 가 어긋나고
      (비행 중에만 · 배속이면 그만큼 빨리), 패널의 HIQ 노브 · <b>− / +</b> 로 HSI 를 <b>왼쪽 / 오른쪽 1°</b> 씩 맞춥니다.
      자기 나침반(스탠바이)과 견주어 맞추십시오.
      DG 이면 PFD 의 HDG 칸 왼쪽에 호박색 <b>DG</b> 가 뜹니다.<br>
      <b>HSI · HDG 칸 · HDG 유지(HDG 상위모드)</b>는 이 계기 헤딩을 따르므로, 오차가 쌓인 채 HDG 로 날면
      <b>실제 기수는 그만큼 비껴</b> 갑니다(예: 오차 −6° 면 HDG 090 으로 날아도 실제로는 096).
      <b>지도 · 3D · NAV(GPS 항법)</b>는 실제 기수를 쓰므로 그대로 맞습니다.
      <b>MG</b> 로 돌아오면 곧 다시 자기 헤딩에 맞습니다.</li>
  <li><b>SUSP</b>(PFD 소프트키 — 넘어갈지 정할 자리에서 OBS 칸이 SUSP 로 바뀝니다 · FCP 버튼은 없앴습니다): 켜지면 칸 아래 녹색 바. <b>시퀀싱 보류</b> — 켜져 있으면 활성 웨이포인트를 지나도
      <b>다음으로 넘어가지 않고</b> 그 구간의 코스를 계속 따라갑니다. <b>마지막 지점이어도 NAV 가
      풀리지 않아</b>, 홀딩이나 미스드어프로치를 계속 수행할 수 있습니다.
      비행계획에 <b>홀딩이 걸리면 저절로 켜지고</b>(버튼에 「자동」 표시), 그만하고 다음 절차로 가려면
      <b>SUSP 를 눌러 풀면</b> 곧바로 다음 지점으로 넘어갑니다. 손으로 켠 경우에는, 풀 때 지점을
      이미 지나쳤으면 다음 지점으로 넘기고 아직 앞이면 그대로 그 지점으로 갑니다.
      <b>RESET</b>·<b>CLR</b> 하면 풀립니다.</li>
  <li><b>SIM SPD</b>: <b>×1 / ×2 / ×4 / ×8</b> 배속(2×2 로 놓았습니다). 홀딩 한 바퀴 4분, 절차 하나 20분을 실시간으로
      기다리지 않아도 됩니다. <b>시뮬 시간만 빨리 흐르고 계산은 그대로</b>라 항적·진입·타이머가
      실시간과 같습니다(프레임을 건너뛰지 않습니다). <b>RESET</b> 하면 ×1 로 돌아옵니다.</li>
  <li><b>STOP WATCH</b>: 시뮬 시간으로 갑니다 — <b>배속에 비례</b>해 빨라지고 <b>시뮬을 멈추면 함께 멈춥니다</b>.
      그래서 배속을 걸어도 이걸로 <b>아웃바운드 1분·선회 시점</b>을 그대로 잴 수 있습니다
      (홀딩 레그 타이머와 같은 시간축). <b>GPS 모드</b>는 실제 비행이므로 실시간으로 갑니다.
      위쪽 <b>시각</b> 표시는 언제나 실제 현재 시각입니다.</li>
  <li><b>GSPD 작동 중에는 NAV·OBS 가 조향하지 못합니다.</b> GSPD 는 요/롤 축을 가져가
      (요 조작은 <b>ANTI-TORQUE PEDAL</b> 전용) 오토파일럿이 뱅크를 지령해도 기수가 돌지 않습니다.
      이때 NAV·OBS 버튼은 <b>빗금으로 흐리게</b> 표시되고 FMA 는 <b>GS·NAV대기</b>로 바뀝니다.
      GSPD 를 끄면 그대로 이어서 조향합니다(설정은 유지).</li>
  <li><b>NAV 오토파일럿</b>: 코스선을 선택한 각도로 인터셉트한 뒤 롤아웃해 추종합니다.
      NAV 옆 <b>45°</b> 버튼으로 인터셉트 각도를 <b>30 / 45 / 60°</b> 중에서 고릅니다.
      <b>FMS</b>는 실기처럼 그 각을 <b>끝까지 일정하게</b> 지키다가 표준선회로 코스에 눕습니다 — 웨이포인트 가까이서도 그 점으로 직행하지 않고,
      코스에 다 붙기 전에 웨이포인트 <b>옆(abeam)</b>을 지나면 다음 구간으로 넘어가 같은 각으로 이어 잡습니다.
      그 각보다 가파르게 다가오고 있으면(플라이바이 선회 · HDG 로 가로질러 오다 NAV) 표준선회 원호로 앞당겨 돌아 코스를 넘지 않습니다.
      <b>VOR/LOC</b>는 그 각으로 잡기에 국이 너무 가까우면 <b>국으로 직행</b>하며, 이때 FMA에 <b>NAV DIR</b>로 표시됩니다.
      <b>측풍에서는 편류수정각(WCA)</b>을 자동으로 넣어 기수를 바람 쪽으로 틀고 대지트랙을 코스에 맞춥니다.
      VOR/LOC 소스일 때는 편위를 거리(NM)가 아닌 <b>각도(최대편위 10°)</b>로 보아 실제 수신기처럼 동작합니다.</li>
  <li><b>홀딩 패턴</b>: CDU <b>Flight Plan</b>의 각 웨이포인트 행에 있는 <b>HOLD</b> 버튼으로 설정합니다.
      <b>선회방향(LEFT/RIGHT)</b>, <b>인바운드 코스(°M)</b>, <b>레그(TIME 30~180초 / DIST 1~20NM)</b>를 고르고 ENTER 하면
      지도에 노란 레이스트랙으로 그려집니다. <b>NAV 오토파일럿</b>이 그 웨이포인트를 활성으로 잡으면 자동 무장되고,
      FMA에는 <b>HOLD ARM</b> → 진입 후 <b>HOLD D/P/T</b>(진입 방식)로 표시됩니다.
      홀딩 중에는 웨이포인트 시퀀싱이 멈추며, 빠져나가려면 <b>DEL HOLD</b>로 홀딩을 지웁니다.</li>
  <li><b>진입 절차(Entry)</b> — 판정 기준은 <b>픽스 도달 시점의 기수</b>와 인바운드 코스의 각도 차이입니다.
      표준(우선회) 기준 상대각 <b>r = 기수 − 인바운드 코스</b>(좌선회는 좌우 대칭):
      <table style="margin:4px 0;border-collapse:collapse;font-size:11px;">
        <tr><th style="text-align:left;padding:2px 8px 2px 0;">구역</th>
            <th style="text-align:left;padding:2px 8px 2px 0;">범위</th>
            <th style="text-align:left;padding:2px 0;">절차</th></tr>
        <tr><td style="padding:2px 8px 2px 0;"><b>직진</b><br>Direct</td>
            <td style="padding:2px 8px 2px 0;">r 0~180°<br>(180°)</td>
            <td style="padding:2px 0;">픽스 통과 즉시 <b>그려진 홀딩 트랙을 그대로 따라</b> 선회·비행</td></tr>
        <tr><td style="padding:2px 8px 2px 0;"><b>평행</b><br>Parallel</td>
            <td style="padding:2px 8px 2px 0;">r 180~290°<br>(110°)</td>
            <td style="padding:2px 0;">픽스 통과 후 <b>지상항적이 인바운드 역방위각</b>이 되게 기수를 잡고 레그 시간(기본 1분) 비행 →
                <b>좌장주면 우선회 · 우장주면 좌선회</b> 후 인바운드 트래킹</td></tr>
        <tr><td style="padding:2px 8px 2px 0;"><b>눈물방울</b><br>Teardrop</td>
            <td style="padding:2px 8px 2px 0;">r 290~360°<br>(70°)</td>
            <td style="padding:2px 0;">픽스 통과 후 홀딩 패턴의 <b>3선회지점</b>(아웃바운드 레그 끝)으로 직행 →
                그 지점부터 홀딩 트랙 추종</td></tr>
      </table>
      진입이 끝나면 <b>지도에 그려진 레이스트랙 자체를 목표 경로로 추종</b>합니다(경로 추종 방식).
      패턴은 현재 대기속도의 <b>표준선회 반경</b>과 레그(시간·거리)로 그려지고, 항공기는 그 선을 따라 돕니다 —
      무풍에서 <b>패턴 이탈 평균 0.05NM</b>. 바람이 있으면 편류수정으로 대지항적을 패턴에 맞춥니다.
      합류 시 <b>CDI·코스선이 대기 인바운드 코스로 전환(Twist)</b>되고,
      홀딩이 걸린 웨이포인트에서는 <b>NAV 오토파일럿이 해제되지 않습니다</b>(픽스를 지나도 계속 홀딩).</li>
  <li><b>선회 선행</b>: 웨이포인트에서 다음 레그로 꺾을 때 <b>d = R·tan(θ/2)</b> 만큼 미리 선회를 시작합니다
      (R 은 지상속도·실제 뱅크 기준). VNAV 의 TOD 도 레그 방향 거리와 지상속도로 계산합니다.</li>
  <li><b>방위 표기는 모두 자북(°M)</b>입니다 — HDG·CRS·BRG·NAV SOURCE·지도 BRG 라벨·비행계획 구간방위·바람·선박 침로.
      지도의 선과 거리는 정확도를 위해 내부적으로 진북(대권) 기하로 계산하고, 화면 숫자와 입력만 자북으로 변환합니다
      (한국 자기편차 9°W 기준). 측정자는 <b>°T / °M</b>을 함께 표시합니다.</li>
  <li><b>NAV SOURCE 판독</b>(오른쪽 아래 칸 — CRHT 계기를 2/3 높이로 줄이고 그 밑에 둠, HSI 와 겹치지 않음): <b>FMS · NAV1 · NAV2</b> 세 소스가 각각 가리키는 지점의
      <b>명칭 · 방위 · 거리</b>를 소스마다 두 줄(윗줄 소스·명칭, 아랫줄 방위·거리)로 동시에 표시합니다. 현재 선택된 소스는 배경 강조로 구분되며,
      좌우의 <b>BRG1 · BRG2 판독을 모두 대신합니다</b> — 같은 값을 두 번 적지 않습니다.
      <b>나침반의 BRG1(파랑) · BRG2(녹색) 니들</b>은 그대로이고, 하단 <b>BRG</b> 버튼으로 켜고 끕니다.</li>
  <li><b>순서 바꾸기</b>: 비행계획 목록에서 각 줄 왼쪽의 <b>≡ 손잡이</b>를 <b>끌어서</b> 순서를 바꿉니다
      (터치·마우스 모두 됩니다). 놓으면 <b>번호가 1,2,3… 로 다시 매겨지고</b>, <b>활성 웨이포인트</b>는
      자리가 아니라 <b>그 지점</b>을 따라갑니다. 손잡이 밖을 누르면 종전대로
      웨이포인트 카드가 열립니다.</li>
  <li><b>CRS 라벨을 누르면 지금 자리로</b>: PFD 의 <b>CRS</b> 글자를 누르면 코스선이
      <b>지금 있는 자리를 지나도록</b> 다시 잡힙니다(FMS 는 활성 웨이포인트, VOR 은 그 국 기준).
      먼 거리에서 코스선이 항공기를 비켜 가던 것을 바로잡았습니다 — 대권의 방위는 양 끝에서
      다르므로(수렴각), 지점에서 잰 방위로 코스를 잡아야 선이 정확히 항공기를 지납니다
      (80NM 에서 약 1.1NM 어긋났습니다).</li>
  <li><b>Direct To 는 언제든 다시</b>: <b>이미 활성인 지점</b>이어도 버튼을 누르면 <b>지금 있는 자리에서</b>
      그 지점으로 코스를 다시 잡습니다(코스에서 밀려난 뒤 「여기서 다시 곧장」 이 필요한 때를 위해서입니다).
      이렇게 잡은 구간의 <b>레그 코스는 항공기를 따라 계속 다시 잡힙니다</b> — 카드에 <b>「레그 코스 · 현 위치」</b>
      로 적히고, 카드를 열어 둔 채 날면 값이 따라 움직입니다. 늘 현재 위치를 지나는 선이므로
      <b>이 구간에서는 CDI 편차가 0</b> 입니다(코스를 정해 두고 인터셉트하려면 왼쪽 <b>진입 코스</b>를 쓰거나
      FCP 의 <b>CRS</b> 로 코스를 정하십시오 — 그때는 코스가 굳고 편차가 살아납니다).
      비행계획을 따라 다음 지점으로 넘어가면 종전대로 <b>구간(leg) 코스</b>로 돌아갑니다.</li>
  <li><b>진입 코스</b>(웨이포인트 카드): <b>Direct To</b> 버튼이 반으로 나뉘어, <b>왼쪽</b>에서
      <b>그 지점으로 향해 들어갈 방위(°M)</b>를 직접 넣습니다 — <b>OBS 모드처럼</b> 접근 방향을
      골라서 들어갈 수 있습니다. 누르면 <b>아래 빈 자리에 숫자판</b>이 펴지고(값 칸은 그대로 보입니다),
      ENT 하면 그 지점이 활성이 되며 <b>CDI · 지도 코스선 · NAV 오토파일럿</b>이 모두 그 선을 씁니다.
      <b>비우고 ENT</b> 하면 해제되어 앞 지점에서 이어지는 레그 코스로 돌아갑니다.
      <b>오른쪽</b>은 종전 그대로 <b>➤ Direct To</b> — 지금 자리에서 곧장 그 지점으로 갑니다.</li>
  <li><b>웨이포인트 상세</b>: 비행계획 목록에서 <b>항목을 누르면</b> 카드가 열립니다.
      <b>이름 · 좌표</b>를 고치고, <b>VNAV 고도 / 오프셋</b>(지점보다 몇 NM 앞에서 그 고도에 닿을지)을 넣고,
      <b>HOLD</b> 설정과 <b>삭제</b>를 여기서 합니다.
      활성 웨이포인트로 잡으려면 카드 안의 <b>➤ Direct To</b> 를 누릅니다
      (종전에는 목록을 누르면 곧바로 활성이 돼 되돌릴 수가 없었습니다).
      VNAV 고도를 비우고 ENTER 하면 해제됩니다.</li>
  <li><b>웨이포인트 추가</b>(<b>Add WPT</b>): <b>입력 방법을 먼저</b> 고릅니다 —
      <b>LAT/LON</b>(좌표 직접) · <b>RAD/DIS</b>(기준점·방위·거리) ·
      <b>RAD/RAD</b>(두 기준점 방위의 교점) · <b>P.POS</b>(지금 있는 자리).
      그 아래에 <b>IDENT · IFR 절차 · 국내 공항</b> 프리셋이 있습니다.
      P.POS 로 만들면 곧바로 상세 카드가 열려 이름·좌표를 다듬을 수 있습니다.</li>
  <li><b>출발지(ORIGIN)를 넣어도 항공기는 옮기지 않습니다.</b> 다른 공항에서 시작하려면 3D 버튼 줄(Cockpit Mode 에서도)의
      <b>✈ 시작 위치</b>로 공항과 시작 자리(활주로 위 셋 · 활주로 끝에서 5NM · 1500ft 공중 여섯)를 고릅니다 — 처음 시작할 때와 같습니다.</li>
  <li><b>방위 · 거리 입력</b>: RAD/DIS · RAD/RAD 는 <b>값 칸 바로 아래에 숫자판이 함께</b> 있습니다.
      칸을 눌러 고르고 숫자판으로 칩니다 — <b>다른 화면으로 넘어가지 않아</b> 넣은 값과 결과 좌표를 같이 봅니다.
      <b>ENT</b> 를 누르면 다음 칸으로 저절로 옮겨 갑니다.
      범위를 벗어난 값(방위 0~360, 거리 0.1~400NM)은 알리고 <b>원래 값을 그대로 둡니다</b>.
      웨이포인트 카드의 <b>VNAV 고도 · 오프셋</b>, <b>홀딩 설정</b>의 <b>INBD CRS · 시간/거리</b>도 같은 방식입니다.
      홀딩 시간은 이제 <b>아무 값이나</b>(10~600초) 넣을 수 있습니다 — 종전에는 30·60·90·120·150·180초만 골랐습니다.</li>
  <li><b>PFD 소프트키</b>(PFD 바로 아래 12칸 — KUH-1CG FLM 그림 5~8 의 트리): 최상위 Map Range − · Map Range + · <b>PFD Map Settings ▸</b> · Traffic Map · <b>PFD Settings ▸</b> · <b>OBS</b> · <b>Active NAV</b> · <b>Sensors ▸</b> · <b>Hover Display</b> · <b>Hover Position</b> · CAS · <b>SIM</b>.
    <b>OBS</b> 는 지금 FCP 와 같고(NAV 로 날며 홀딩 지점 · 비행계획 마지막 지점(접근 끝 · 미스드어프로치)을 향하거나 보류 중이면 <b>SUSP</b> 로 바뀌어 옛 FCP 의 SUSP 처럼 다음 지점으로 넘어가지 않게 붙잡고, 다시 누르면 풀어 다음으로 — 걸려 있으면(손으로 켬 · 홀딩으로 저절로) 녹색 바), <b>Hover Display · Hover Position</b> 은 옛 FCP 의 HOVER PAGE · HOVER POS(FCP 버튼은 없앴습니다), <b>SIM</b> 은 옛 FCP 의 SIM 버튼(조종간으로 직접 모는 모드 — FCP 버튼은 없앴습니다), <b>Active NAV</b> 는 VOR1 → VOR2 → FMS 로 돌며, Map Range −/+ 는 지도 축척.
    ▸ 칸은 하위 메뉴 — PFD Map Settings(Map Layout ▸ · Detail · Traffic · Terrain · WX Overlay · Lightning) · PFD Settings(<b>Bearing1 · Bearing2</b> OFF → NAV1 → NAV2 → FMS · Other PFD Settings ▸ Altitude Units ▸ Meters · <b>IN · HPA</b>) · Sensors(RA Settings ▸ RA1 · RA2).
    <b>Back</b> 은 한 단계 위로, 45초 동안 누르지 않으면 최상위로 돌아갑니다. 켜진 기능은 칸 아래 녹색 바, 지금 쓸 수 없는 칸은 회색. Traffic · Terrain · WX · Detail · Map Layout · Meters · RA · CAS 는 아직 고른 상태만 기억합니다.</li>
  <li><b>FCP</b>(실기 AFCS 조작 패널 모양 — 옛 FCP 의 줄들과 SIMPLE/FULL 탭은 없앴습니다. 모든 버튼이 이 패널과 PFD 소프트키로 옮겨 왔습니다): 왼쪽은 실기 패널(IAS · HDG · VS · ALT.A · ALT · CR.HT / NAVD CPL · T-DOWN · T.D.HOV · H.HT | BARO · UPLIM / CRS · DH), <b>UPLIM 오른쪽 구분선 뒤</b>는 사용자 기능 — <b>WIND DIR · WIND SPD</b> 노브(위아래) · <b>RNP</b> · <b>SIM SPD</b> · <b>FORCE TRIM · G/A · GSPD</b>(윗줄) · <b>COLLECTIVE TRIM · 4-WAY TRIM · ANTI-TORQUE PEDAL</b>(아랫줄). PFD 창이 좁으면 오른쪽 영역은 아래 줄로 내려갑니다. 위 줄 <b>IAS · HDG · VS · ALT.A · ALT · CR.HT</b>, 아래 줄 <b>NAVD CPL · T-DOWN · T.D.HOV · H.HT</b>, 오른쪽 <b>BARO · UPLIM / CRS · DH</b>.
    노브는 왼쪽(‹) · 오른쪽(›)을 누르면 돌고(누르고 있으면 계속), 가운데를 누르면 PUSH — IAS · HDG · CRS 는 지금 FCP 의 이름 버튼, CR.HT 는 CRHT 유지, BARO 는 STD(1013).
    노브 아래 작은 숫자가 지금 기준값이고, 걸린 모드는 녹색으로 켜집니다. UPLIM · DH 와 빈 버튼 둘은 아직 자리만 있습니다.</li>
  <li><b>S-92 AFCS · MSP</b>(센터 페디스털 — 63g-s92afcs.js): <b>AFCS 판</b> FD COUPLE(축 하나라도 결합이면 초록 ON · 누르면 결합만 풀려 모드는 PFD 명령 막대로 남고 FMA 가 흰 글씨 · 다시 누르면 결합) ·
    FD SELECT(CFD 를 돌리는 FCC) · AP 1 · 2 · <b>ATT/SAS</b> 지시등(ATT = AP 하나 이상 · SAS 1 · 2 ON · PRI 하나 이상 · TRIM CYCLIC · YAW — 아니면 SAS 로 상위모드를 쓸 수 없습니다) ·
    SAS ON/OFF · PRI/SEC(SSAS 로는 이륙하지 않습니다 — 땅에서 CHECK AFCS MODE) · TRIM COLL(꺼지면 컬렉티브 유지 · 비퍼 없음) · RESET(1초 DGRD 지움 · 5초 웜 리부트) · 오버헤드 AP PWR RESET(콜드 리부트 · AUTOPILOT n FAIL · BIT 뒤 끊긴 FCC).
    <b>MSP</b> 위 IAS · ALT · HDG · SBY(모두 풀고 Decouple) · 아래 CRUS · APP · TEST · 화면 위아래 소프트키 넷씩 — CRUS(ALTP · RALT · VS · GA / NAV · VNAV · SAR) · SAR(ALTP · RALT · ATPT · GA / SRCH · APP1 · APP2 · MOT) ·
    APP(ALTP · RA · VS · GA / ILS · BC · VAP — FCC −111 이면 항법 소스대로 ILS · VAP 쪽으로 곧장) · TEST(땅에서만 — ACCL NULL · PFLT BIT 를 0.5~2초 눌렀다 놓기 · MAIN BIT). ARM 은 흰 · CAP · ON 은 초록.
    PFLT BIT 는 GND PUMP · AC · ROTOR BRAKE 가 있어야 하고 화면 안내(SET SAS 1 OFF …)를 10초 안에 따르면 저절로 넘어가며(넘으면 CONT TEST) 끝나면 두 FCC 가 끊깁니다 — AP PWR RESET 1 · 2.
    50 KIAS(Vmin) 아래는 RALT 만 걸립니다(SAR 모드 제외) · AP 0 · PSAS 하나면 AFCS Vne 120 KIAS. MFD UTIL ▸ AFCS 에서 AP · PSAS · FCC · MSP 고장을 넣고(잠김) · UTIL ▸ CONFIG ▸ AMS 에서 AMS 3.2(FD SELECT 쪽 MSP 만 · ALTP 500fpm) · 4.1 · 5.1 · FCC −111 을 고릅니다.</li>
  <li><b>SIM 항공역학 보완</b>(14d-simaero.js · 값은 00-params.js TUNE.aero · aeroAc): <b>무게</b>가 기준보다 무거우면 같은 속도에 기수가 들고, <b>무게중심</b>이 한계 폭 가운데 60% 밖이면 자세가 옮겨 갑니다(뒤 + 기수 듦) · AFCS 없이 날면 <b>장주기 피치 진동</b>(약 20초)이 생기고 빠를수록 기수가 듭니다(Bell 206 · R22 는 팬더 조종감에 맞춰 이 진동을 뺐습니다 — 대신 SAS 가 없어 늘 흰수리 AP OFF 의 20% 만큼 자세가 천천히 흘러갑니다) · <b>AP OFF</b>(흰수리 · S-92 · 팬더): AP1 · AP2(팬더 LANE)는 주 · 예비라 하나만 켜져 있어도 AFCS 를 다 쓰고, 둘 다 끄면 SAS 도 없어 자세가 제자리에 서지 않고 몇 초 안에 눈에 띄게 벗어나 커집니다(FMA OFF · 손으로 계속 잡아야 합니다 · 값은 TUNE.aeroAc unP · unR) · <b>사이클릭 여유</b> — 뒤 무게중심이면 VNE 아래에서도 전방 끝, 앞 무게중심 · 배풍이면 후진 끝에 닿아 속도가 더 늘지 않습니다(경고문은 띄우지 않습니다) · 경사 · 끌어올림의 <b>G</b>(PFD)가 늘면 후퇴익 실속 속도가 낮아집니다 · 페달로 만든 <b>옆미끄럼</b>은 항력 · 토크 · 상반각 경사를 낳습니다 · 쌍발 정지 뒤 <b>NR 처짐</b>은 기종 로터 관성대로이고 반응 시간 · 가장 낮은 NR 로 회복을 판정합니다(토스트 · 강평 기록) · NR 90% 아래면 <b>꼬리로터</b>가 약해집니다(KA-32 동축은 없음) · <b>자동회전</b> 중 PFD 에 최소 강하 · 최대 활공 속도 · 바람 8kt 넘으면 능선 <b>지형풍</b>(풍하측 하강 · 난류 · 풍상측 상승). 기종 자세 표 · 관성은 교범 자료가 없어 지은 연습 값입니다 — 흰수리 HUMS 맞춤(16,000~18,300lb · 가운데 무게중심)과 S-92 4축 AFCS 표는 그대로 둡니다.</li>
  <li><b>시뮬레이터 보완</b>(14e-simeng · 14f-simenv · 29c-sky · 69b-obst · 16b-sndfx · 03c-pfd-svs · 33c-tfcapt · 15d-outview · 값은 00-params.js TUNE.eng · engAc · wx): <b>엔진</b> — 토크는 FADEC 가속 한계로 따라가고, 빨리 올리면 NG 가 늦고 TGT 가 잠깐 넘칩니다 · <b>연료 좌우</b>가 쏠리면(S-92 · KA-32 · 팬더) 무거운 쪽으로 기울고 PFD 에 LAT CG · <b>HIFR</b>(⛵ SHIP 메뉴) — 비행갑판 옆에 함정과 같은 빠르기로 25초 머물면 호스 연결 · 급유, 자리를 벗어나면 BREAKAWAY · <b>윈드시어</b>(🎬 시나리오) — 마이크로버스트 속으로 들어가면 맞바람이 늘었다가 하강기류 · 뒷바람으로 WINDSHEAR · <b>후류</b> — 큰 기체 뒤 · 아래 60m 안 · <b>장애물</b> — 풍력 단지 · 바다 다리 주탑 · 항만 크레인 · 병원 헬기장(CDU Nearest → Helipad · Obstacle · 자리 · 높이는 대략이라 실제 운항은 기관 자료로) · <b>하늘</b> — METAR 구름 여러 층 · 별 · 달 · 도시 불빛 · 해 눈부심 · 바다 반짝임 · <b>소리</b> — BVI · 다른 항공기 좌우 · 도플러 · <b>SVS</b>(흰수리 PFD · ⚙ 설정) · <b>공항 이착륙 교통</b>(⚙ · 🎬 — TCAS 연습) · <b>게임패드 진동</b>(⚙ 조이스틱) · <b>바깥 창</b>(⚙ — 왼쪽 · 오른쪽 · 발밑 창을 새 창으로 띄워 다른 모니터에 · 팝업 허용).</li>
  <li><b>500MD Defender</b>(75-md500.js · 15e-heli3d-md500.js · 시작 화면 기종 500MD): 육군 단발 터빈 경헬기 — 비행 모델 · 엔진 시동 · 연료 · 무게는 Bell 206 갈래를 함께 쓰고 성능(VNE 152kt · 최대 3,000lb · 연료 64gal)은 공개 제원에 맞춘 근사값입니다. 3D 모형은 알 모양 동체 · T 꼬리 · 5날개 주로터 · 올리브 도색. <b>조종석</b>은 접이식 MFD 두 대(왼쪽 부조종사 · 오른쪽 기장) 가운데에 예비 아날로그 계기 — MFD 왼쪽 단추 PFD · ENG · NAV · SYS · SWAP, 오른쪽 단추 D/N(야간) · SYNC(헤딩 버그 맞춤) · RNG+ · RNG− · ACK(주의등 알았음), 아래 노브 BRT(밝기)와 HDG(헤딩 버그 5°) · NAV 화면에서는 RNG — 노브 왼쪽 반 −, 오른쪽 반 +. 위 가운데 <b>경첩 나사</b>를 누르면 MFD 를 접고 폅니다.</li>
  <li><b>S-92 AFCS 토크 한계</b>(63g-s92afcs.js · SIM): 컬렉티브가 AFCS 에 결합된 4축 운용(ALT · VS · RALT · GS …)에서 IAS 가 Vy(80kt) 이상이면 AFCS 가 거는 토크(계기 토크 · 꼬리로터 몫 포함)를 <b>86%</b> 에서 멈춥니다 — 높은 고도를 골라도 86% 로만 오르고, 모자라면 고도가 조금 빠집니다. Vy 아래 · OEI · 손 레버는 막지 않습니다. <b>4축 출렁임 줄임</b>: IAS 는 자세만 잡지 않고 속도 · 가감속을 보고 자세를 고치며(돌풍 · 손 떨림이 속도로 번지지 않게), ALT 는 S-92 의 느린 토크에 맞게 1ft 에 8fpm · 2.5초 앞을 보고, AFCS 가 피치를 쥐고 있으면 조종간 10% 까지는 무시합니다(멈춤쇠 — 더 밀면 fly-through).</li>
  <li><b>S-92 SAR AFCS</b>(63h-s92sar.js · SIM 에서 · FD 가 ATT 일 때): MSP SAR 쪽은 셋 — <b>SAR APP1</b>(ALTP · RALT · ATPT · GA / SRCH · APP1 · APP2 · MOT) ·
    <b>SAR APP2</b>(ALTP · RALT · ATPT · DPT / SRCH · VHLD · APP2 · MOT) · <b>SAR HOV</b>(PHLD · RALT · ATPT · DPT / CHOV · VHLD · APP2 · MOT) — 모드에 따라 저절로 넘어갑니다.
    접근은 <b>선(The Line)</b>을 따릅니다 — 높이 = 목표 높이 + 2.77ft × (속도 − 끝 속도). 선보다 높으면 속도를 지키고 500fpm(MOT 750ft · ATPT 500ft 위는 750fpm)으로 내려가고 ·
    낮으면 높이를 지키며 감속 · 선 위에서는 1.2kt/s(ATPT 1.8)로 감속하며 선을 따라 내려갑니다.
    <b>APP1</b> 80kt · 200ft 에서 끝(IAS · RALT) · <b>APP2</b> 지상속도 0 · 호버 높이(50~150ft)에서 VHLD — PLUNGE 를 눌러 두면 PHLD ·
    <b>MOT</b> 누른 자리를 표시하고 바람 아래로 80kt · 200ft 로 날다 왼쪽으로 돌아 바람을 안고 들어와 표적 50m 뒤 · 왼쪽에서 PHLD ·
    <b>ATPT</b> HOOK(MRK) 표적이나 FMS 다음 지점까지 감속해 표적 위에서 PHLD(너무 가까우면 걸리지 않음 · 감속할 때 선보다 높으면 중단).
    지상속도 50kt 아래면 PFD 가 HOV 화면(속도 벡터 · 가속 원 · 표적 별 · RA · VREF)으로 · 25kt 아래면 롤은 날개 수평.
    <b>VHLD</b> 지상속도 지킴(앞 50 · 뒤 25 · 옆 25kt · 사이클릭 트림 비프 한 번 1kt · 누르고 있으면 3.5kt/s) · <b>PHLD</b> 멈춘 자리(2kt 아래)를 지킴 ·
    <b>CHOV</b> 객실 승무원 호버 그립으로 ±15kt(CONTROL 창 CREW HOVER) · 사이클릭 <b>DPT/GA</b> — 호버에서 65kt 까지 2.5kt/s · 200fpm 상승 → GA 80 KIAS · 750fpm.
    사이클릭 트림 해제는 피치(속도)만, 컬렉티브 TRIM REL 은 높이만 조종사에게 넘기고 · 둘 다 넘기면 모드가 풀립니다.
    호버 모드에서 RA 30ft 아래 · 접근 중 목표 높이 절반 아래면 'HOVER ALTITUDE' 음성 경고 — 컬렉티브 VOICE CNCL 로 끕니다.</li>
  <li><b>BARO · 기압고도계</b>: 고도계(PFD 고도 테이프 · 아날로그 고도계 · S-92 둥근 고도계 · ISI)는 <b>BARO 에 맞춘 기압</b>으로 읽은 높이를 보입니다.
    공항 · 시작 자리를 고르면 가까운 공항(60NM 안) <b>METAR 의 QNH</b> 를 받아 BARO 를 맞추므로, 활주로 위에서는 고도계가 <b>그 공항 표고</b>를 가리킵니다(비행 중에는 5분마다 새 METAR 로 · 인터넷이 없으면 1013).
    BARO 노브를 돌리면 고도계가 함께 움직입니다(1 hPa ≈ 27ft · 0.01 inHg ≈ 9ft · 올리면 높게) — 한 번 돌리면 METAR 가 BARO 를 덮지 않으니, 실제 QNH 와 다르면 그만큼 틀린 고도를 보입니다(QNH 와 같게 맞추면 다시 METAR 를 따라갑니다).
    누르면 <b>STD</b>(1013.25 · 기압고도) ⇄ 앞의 QNH. ALT · ALT.A 기준 고도와 UPLIM · DH(BARO) · BARO 최저 고도는 이 계기 고도를 씁니다(BARO 를 돌리면 ALT 가 걸린 기체는 그 고도계 값을 지키려 오르내립니다).
    지형 · 전파고도(RA) · 3D 는 실제 높이 그대로 · 트랜스폰더 FL 과 성능의 기압고도는 BARO 와 상관없이 실제 기압에서 잽니다 · 관제가 불러 주는 altimeter 도 그 지역 QNH 입니다.</li>
  <li><b>스톱워치</b>(PFD HSI 오른쪽 아래 — 메시지 시현창 바로 아래 · FCP 의 STOP WATCH 는 없앴습니다): 평소에는 현재 시각(TIME), <b>STOP WATCH</b> 를 누르면 스톱워치 — <b>GO/STP</b> · <b>RST</b> · <b>TIME</b>(시각으로). 배속을 걸면 기체와 같은 시간으로 흐릅니다.</li>
  <li><b>메시지 시현창</b>(PFD HSI 오른쪽 위 바람 정보 아래 — 스톱워치 바로 위까지, HOCAS 가 있던 자리까지 넓혔습니다): <span style="color:#ffb000">PITOT HEAT</span>(PITOT HEAT OFF) ·
    <span style="color:#ffb000">1 / 2 GEN</span>(그 GEN 스위치 OFF, 또는 NR 이 84% 아래 — 흰수리 GEN 은 주 기어박스(MGB)에 물려 있어 한 엔진이 멎어도 NR 이 84% 이상이면 두 GEN 모두 정상) ·
    <span style="color:#22e022">PRK ON</span> · <span style="color:#22e022">1 / 2 ENG A/I ON</span>(그 엔진 ANTI ICE 스위치 ON, 또는 NgR 87.5 % 이하면 늘) ·
    <span style="color:#22e022">NLG LOCK</span>(NOSE WHEEL LOCK) · <span style="color:#22e022">EMER FLOATS ARMED</span>(FLOATS 스위치 ARMED). UPPER · LOWER 창 스위치를 따라 곧바로 바뀝니다.</li>
  <li><b>CAS(승무원 경고 · KUH-1CG CWS)</b>: 메시지는 <span style="color:#ff3030">경고(적)</span> &gt; <span style="color:#ffb000">주의(황)</span> &gt; <span style="color:#22e022">조언(녹)</span> 차례로, 같은 등급은 최근 것이 위에 섭니다.
      창에는 한 번에 최대 20줄 — 넘치면 맨 아래에 남은 수(<b>n↑ m↓</b>)가 보이고 소프트키 <b>CAS</b> → <b>CAS UP · DN</b> 으로 한 줄씩 넘깁니다. 경고는 넘기지 않고 늘 맨 위에 고정됩니다.
      새 경고 · 주의는 <b>점멸</b>하고, FMA 오른쪽 <b>MWP</b>(기장석 꼴 REV │ CAUT ◂▸ WARN — 소등 땐 빈 칸 · DISPLAY NIGHT/NVG 면 가르는 줄 · 화살표가 녹색) 램프가 켜지며, 소프트키 12 가 <b>WARN ACK · CAUT ACK</b> 로 깜박이고 음성이 나옵니다
      (교범 Aural 15개 · 우선순위 차례: MINIMUMS(LOW ALTITUDE · 한 번) · ENGINE 1 · 2 FIRE · APU FIRE · MGB FIRE · ENGINE 1 · 2 OUT · ROTOR LOW · AIRSPEED · STALL · AFCS FAIL · MGB PRESSURE · BLADE · CAUTION(그 밖의 주의) · BINGO — 3.5 초마다 되풀이).
      메시지 목록(교범 Visual — 경고 10 · 주의 68 · 조언 16 = 94 · SDS 31-50-04)과 시현 조건은 🎬 시나리오 → 🚨 비상절차 → <b>⚠ CAS 고장</b>에서 보고, 계통 고장(MGB · 유압 · 엔진 오일 · 칩 · 카울링 · 도어 …)을 넣어 연습합니다.
      <b>승인</b> — MWP 램프 · 소프트키 12 · 조이스틱에 배정한 <b>MEP/RST</b> · CDU Checklist &gt; CAS 의 ACK: 점멸 · 램프 · 음성이 멈추고, 메시지는 원인이 풀릴 때까지 남습니다. 조언은 점멸 · 음성이 없습니다.
      CDU <b>Checklist &gt; CAS</b> 에는 켜진 메시지가 모두(승인 전은 청색 테두리) 보입니다. 항전장비 자체 결함(CDU KEY STUCK 등)은 CAS 가 아니라 REV 옆 <b>MSG</b> 가 점멸합니다(누르면 내용).
      SIM 에서는 <span style="color:#ff3030">1 · 2 ENG OUT</span> · <span style="color:#ff3030">LOW ROTOR RPM</span> · <span style="color:#ffb000">IAS</span>(VNE 넘김)도 뜹니다.</li>
  <li><b>CDU 실기 메뉴</b>(흰수리 — 사용자 자료 'CDU 전체 메뉴 및 계층 트리' · FLM 7.15):
      <ul>
      <li><b>홈</b>: 실기 배열 4칸 × 4줄(Map · Traffic · Connext Weather · Terrain Proximity / Direct To · Flight Plan · PROC · Charts / Aircraft Systems · Checklist · Services · Utilities / PERF · Waypoint Info · Nearest) + <b>앱 도구</b>(실기에 없는 이 앱의 단추).
          홈 아래 <b>⇄ 확장 홈</b> · <b>⇄ 실기 홈</b>으로 배열을 바꿉니다(다른 기종은 확장 홈이 기본).</li>
      <li><b>Direct To</b>: 식별부호를 치거나 Flight Plan · Nearest · Recent 에서 고르고 <b>Activate</b>. VNAV 고도 · 오프셋 · 진입 코스(넣으면 그 코스로 들어감) · Hold(우선회 1분)도 함께.
          FPL 에 없는 점은 지금 갈 점 앞에 끼우고, Activate 만 했으면 지나간 뒤 저절로 빠집니다. <b>Activate and Insert in FPL</b> 은 그대로 둡니다.</li>
      <li><b>Nearest</b>: 200NM 안 가까운 25곳 — 고르면 D→ · Flight Plan 에 넣기 · Airport INFO · NAV1/COM1 STBY · METAR. Airspace 는 경계까지 거리(안이면 0). ARTCC 는 비행장 접근 관제(APP) 주파수(국내 ACC 구역 자료는 없음) · FSS 는 자료 없음.</li>
      <li><b>Connext Weather</b>: MFD 에 기상 그림, CDU 에 Settings(범위 10~50NM · 기준점 P.POS/Destination/Flight Plan/Waypoint · 자동 요청 · <b>Send Request</b> — 3초 뒤 받음 · 방향 · Sync to Nav Map · 겹쳐 보기).
          레이더 · 낙뢰는 🌙 환경의 뇌우, 바람은 지금 바람, METAR 는 받을 수 있을 때만 — IR 위성 · SIGMET · AIRMET · PIREP · TFR 는 자료가 없습니다.</li>
      <li><b>Terrain Proximity</b>: MFD 에 진로 위 지형(EGPWS 색 — 붉음 100ft · 노랑 1000ft · 초록 2000ft 안) · 범위 1 · 2 · 5 · 10 · 20NM(CDU 화면 또는 왼쪽 조이스틱 돌리기) · TAWS Inhibit.</li>
      <li><b>Services</b>: 위성 전화(Cockpit/Cabin · 번호 · Dial · Find · End Call) · Contacts(만들기 · 즐겨찾기 · 정렬) · SMS Text(Inbox · Drafts · Outbox · 160자) — <b>흉내만</b> 냅니다(실제로 걸거나 보내지 않음). 교관은 연습 착신 · 연습 문자 단추로 넣습니다.</li>
      <li><b>버튼 막대</b>: <b>INIT</b> — 켤 때 Initialization(Crew Profile · 시각 · DATABASE STATUS — AIRAC · 개정판)을 기장 · 부기장이 모두 Accept 하면 사라짐. <b>TEL</b> — 전화가 오면 깜빡이고 누르면 알림 창 Telephone(Answer · Ignore · End Call).</li>
      <li><b>MSG(알림 창)</b>: System(CAS · 계통) · Telephone · SMS · Connext · MPMDS 탭 — MPMDS 는 지상에서 보낸 비행계획 편집을 <b>Accept</b> 로 Flight Plan 에 넣습니다(교관 연습 단추).</li>
      <li><b>Map Selection</b>(홈 Map): 지도 열기 · 차트 VFR / IFR Low(항로 · 픽스를 켬) / IFR High(자료 없음) · 바탕 Satellite / Street · Map Settings.
          <b>Map Settings</b> — Orientation North Up · Track Up(TRK↑) · Heading Up(HDG↑) · Map Detail Most · DCLTR1 · DCLTR2 · Least(Least 는 NOTAM · 거리 원을 끔) · Map Sync(PFD 지도와 같게) ·
          Sensor 탭(Traffic · Terrain ABS/REL · Lightning · Connext 겹쳐 보기) · Aviation 탭(항로 · 픽스 · NOTAM · 거리 원) · Land 탭(비) · Other 탭(Track Vector · Fuel Range · Wind).
          연료 범위는 지금 연료 · 연료 흐름 · 지면 속도로 셈한 원(초록 = 전체, 노랑 점선 = 예비 남김).</li>
      <li><b>Flight Plan 옵션</b>: 웨이포인트를 누르면 Insert Before · After · Airway(그 점이 들어 있는 항로를 고름) · Along Track(앞뒤 NM 에 새 점 — 'BBB+2') · Fly Over(FO 표시 · 지나서 돈다) · Remove(여기부터 고른 점까지 한꺼번에).
          FPL 옵션 — 이름 바꾸기 · Store(Catalog 에 99개까지) · Catalog(Activate · Standby · .fpl 내보내기 · 지우기) · Closest Point(지도 포인터 또는 P.POS 에서 가장 가까운 항로 위 점 CLSnn) ·
          TEMP COMP(저온 보정 — 비행장 온도를 넣으면 접근 점 VNAV 고도를 ICAO Doc 8168 식으로 올림 · 끄면 원래대로) · Standby 보기. 비행계획은 100점까지입니다.</li>
      <li><b>PROC</b>: 출발 · 도착 · 접근 고른 뒤 <b>Chart</b>(저장한 차트 가운데 맞는 것 · 없으면 CHARTS 목록) · <b>Map</b>(지도에 보기) · <b>Activate Approach</b>(첫 접근 점으로 D→).
          비행장 정보는 <b>Info · Weather(METAR) · Charts · Proc · NOTAMs</b> 탭으로 나뉩니다.</li>
      <li><b>User Waypoint</b>(Waypoint Info → User): LAT/LON · RAD/DIS(기준 점에서 방위 · 거리) · RAD/RAD(두 기준 점의 방위가 만나는 곳) · P.POS 로 만들고(이름을 비우면 USR001…), 가까운 순 목록에서 D→ · FPL · ✕(지우기). Track &amp; Point 'USER WPT' 폴더에 1,000개까지 저장됩니다.</li>
      <li><b>Checklist</b>: 위 탭 <b>CAS · EMER · NORMAL · SPECIAL</b>. 오른쪽 <b>큰 노브</b>를 돌리면 청록 테가 항목을 옮기고 <b>누르면</b> 체크합니다(체크하면 다음 항목으로). 다 끝나면 하늘색 <b>Go to Next Checklist?</b>(마지막이면 CHECKLIST COMPLETE) · <b>☰ Options</b> 에서 다음 점검표 묻기를 끄거나 모든 체크를 지웁니다. 교범(FLM)이 우선입니다.</li>
      <li><b>Audio · Intercom</b>: Audio 의 <b>ICS</b> 줄로 기내 통화 감청 · 음량을 바꾸고 누르면 Intercom 창. Intercom 아래 <b>ACP1 · 2 · 3</b>(기장 · 부기장 · 승무원)으로 이 CDU 가 다루는 음향 제어반을 고릅니다. CNS 막대 COM 은 대기(STBY)가 위 · 활성이 아래입니다.</li>
      <li><b>Aircraft Status · Engines</b>: 연료 셀 · SOV · 부스트 펌프 · 이송 · 피토 히터 · 엔진 방빙을 UPPER 스위치 그대로 보입니다. 흰수리 Engines 에는 <b>ETF</b>(엔진 토크 계수 · PERF MTA 에 곱함) − ＋ 가 있습니다.</li>
      <li><b>W&amp;B FOB</b>(흰수리 PERF → W/B): 연료를 ± 100 lb 로 넣으면 그 값으로 무게중심을 셈합니다 — FQMS 와 50 lb 넘게 다르면 <b>FOB SYNC NEEDED</b>, <b>FOB SYNC</b> 로 FQMS 값에 맞춥니다. PERF TQ-L 은 D30M · D10M · MCP · S10M · S2.5M.</li>
      <li><b>Utilities</b>(홈 Utilities): 실기 14칸 — <b>Trip Statistics</b>(오도미터는 꺼도 남음 · 이번 비행 거리 · 비행 · 이동 시간 · 평균 · 최고 GS — Reset) · <b>Trip Planning</b>(Trip Route: 비행계획 다리마다 거리 · ETE · ETA · 연료 / Manual Entry: 거리 · GS · 연료 흐름 · FOB · 고도 · 기압 · 온도를 ±로 넣으면 ETE · ETA · 필요 · 남는 연료 · 체공 · 항속 · 밀도 고도) ·
          <b>W&amp;B</b>(PERF) · <b>Fuel</b>(END) · <b>Minimums</b>(BARO · RA · OFF — PFD 최저 고도와 같다 · 목적지 온도를 넣으면 ISA 보다 10°C 낮을 때마다 4% 올린 값도 보임) · <b>Timer</b>(올리기 · 내리기 — 내리기가 0 이 되면 TIMER EXPIRED 와 소리, 그 뒤 올려 센다) ·
          <b>Scheduled Messages</b>(연료 점검 · 위치 보고 등 — 한 번 · 되풀이, 때가 되면 MSG 알림) · <b>Crew Profile</b>(시각 · 단위 · 막대 · 소리 설정 묶음 — 이름으로 저장 · 고르기, Initialization 에 이름이 보임) · <b>GPS Status</b>(GPS1 · GPS2 위성 하늘 그림 · 신호 막대 · 3D SBAS NAV / LOI / NO SIGNAL — 위성 번호 · 세기는 흉내) ·
          <b>Backlight</b>(AUTO · DAY · NVIS · 밝기 — 조명 계통과 같다) · <b>Screen Cleaning</b>(검은 화면 · 노브 · 단추가 듣지 않음 · 2초 누르거나 작은 노브 누름으로 끝) · <b>Setup</b> · <b>Initialization</b>. 아래쪽에는 예전 단위 · 계산기가 그대로 있습니다.</li>
      <li><b>Avionics Settings</b>(Utilities &gt; Setup): <b>System</b>(시각 UTC · 지역 12/24시 · 시차 · 비행 시작 기준 · 도착 알림 거리 — 비행계획 끝 점에 그만큼 다가오면 ARRIVING AT) · <b>Units</b> · <b>Alerts</b>(접근 속도 경고 등) · <b>MFD Fields</b>(데이터 막대 네 칸 — 12 가지에서 고름 · 흰수리 MFD 머리는 고정이라 CDU 아래에 보임) · <b>Audio</b>(경고음 · 음량 · COM 25/8.33kHz 간격).
          <b>Avionics Status</b>는 LRU Info(장비 · 판 · 일련번호 — 흉내) · Airframe · Database(AIRAC · 개정판 · Sync) · Data Link.</li>
      <li><b>FMS Sensors</b>(GPS Status 안): EPE(추정 위치 오차) · RNP(ENR 2 · TERM 1 · APPR 0.3) · 비행 단계. GPS 를 잃어 추측 항법(DR)이 되면 오차가 커지고 EPE 가 RNP 를 넘으면 UNABLE RNP — <b>VOR/DME</b>(60NM 안) · <b>웨이포인트 위</b>(1NM 안) · <b>LAT/LON</b> 으로 위치를 갱신하면 오차가 줄어듭니다.</li>
      <li><b>Config Mode</b>(흰수리 정비 — SYSTEM 창 MAINT): 쪽마다 항목 · 값이 보이고 큰 노브로 고른 뒤 누르면 <b>▸</b> 항목이 바뀝니다 — Fan Control(AUTO · FAN 1 · 2) · Database Status(AIRAC) · Restart Options &gt; Normal(Config Mode 끝) · ◀ Back. 값은 흉내입니다.</li>
      </ul></li>
  <li><b>CDU Aircraft Systems — 계통 화면 넷</b>(SYSTEM 창에도 같은 내용):
      <ul>
      <li><b>RA Self Test</b>: <b>Allow</b>(처음) · <b>Inhibit</b>. 전원을 넣으면 한 번, Allow 면 250ft AGL 위에서 60초마다(2,550ft 넘음 · 피치 30° · 롤 45° 넘으면 곧바로) BITE.
          외부 장착물(슬링)을 단 채 Allow 면 BITE 가 <b>GRA1 · GRA2 SERVICE</b>(PFL — MSG)를 냅니다. 슬링 운용 때는 Inhibit.</li>
      <li><b>System Tests</b>: FQMS 1 · 2 · Engine 1 · 2(EPAC — 지상 20초 Done, 공중(흰수리 EPAC)은 29.92 · AIR SOUR · ECS · ENG ANTI ICE OFF · 80~160 KIAS · 상위모드 해제여야 시작하고, 도는 동안 ±20 kt · 고도 300 ft 안 · 승강 ±500fpm · 경사 10° 안이면 Completed 아니면 Abort) ·
          CVFDR(Pass, 두 PCD OFF 면 CVFDR FDR Maintenance) · <b>Lamp Test</b>(MWP · MSG · 콘솔 램프 모두 켬 — 다시 누르면 끔) · TCAS(8초 시험).</li>
      <li><b>Lighting Config</b>: CDU DAY · NVIS · AUTO(광센서 — ENV 시간대) · RMT, 수동 밝기 ± · MFD DAY · NVIS · REMOTE(상부 콘솔 DISPLAY DAY · NIGHT · NVG). 콘솔 조명 전압(8~28V)도 보입니다.</li>
      <li><b>Maintenance</b>: 비밀번호(처음 ADMIN) → System Maintenance → CMC Logs → Faults List → 폴더를 누르면 SYSTEM 창에 <b>CMC Log Viewer</b> — 이번 비행의 PFL 이 생기고 풀릴 때마다 SET · CLEARED 로 쌓입니다(맨 아래가 최근).</li>
      </ul></li>
  <li><b>TCAS II(GTS 8000)</b>: 전파고도로 감도 단계(SL 2 — 1,000ft 아래 RA 없음 · SL 3 · SL 4)를 고르고, 수평 · 수직 tau 와 DMOD · ZTHR 로 PT · TA · RA 를 정합니다.
      RA 는 상승 · 강하 · 예방(Monitor vertical speed) — Crossing · Increase · NOW(뒤집힘) 음성, 풀리면 Clear of conflict.
      PFD 에는 FMA 아래 <b>TRAFFIC</b>(TA 황 · RA 적, 처음 5초 점멸)과 RA 때 자세계 피치 띠 · 승강계 띠(붉은 칸 금지 · 초록 칸 목표)가 뜹니다. TRAFFIC 은 CAS 메시지가 아닙니다.</li>
  <li><b>T700 엔진 시동 · FADEC</b>(흰수리 — TQS PCD): PCD 를 OFF 에서 IDLE/FLY 로 올리면 시동 — 공압원(APU, 또는 건너편 엔진 FLY · TQ 60% · NR 99.5%)이 있어야 합니다.
      NG 12% 에서 점화 · 연료, <b>NG 54%</b> 에서 시동기 분리(시동 중 <span style="color:#22e022">n ENG STRT</span>). 지상에서 TGT <b>963℃</b> 넘으면 HSP 자동 중지(ENGn H-START S-DOWN · n ENG FAULT),
      TGT 927℃ · 18초 TGT · 30초 EOP · NP 가 오르지 않으면 시동 중지 알림. 시동기는 연속 2회(15℃ 넘음) · 4회, 시동마다 60초 식힘 · 모터링 2분 · 점화 2분.
      NG 90% 이하로 2분 식히지 않고 끄면 5분 안에 다시 시동하거나 4시간 기다려야 합니다. 건너편이 멎으면 TGT 한계가 951 → 974℃ 로 넓어집니다.
      SYSTEM 창 Engine 화면 맨 아래에 FADEC 단계가 보입니다.</li>
  <li><b>시동 중 START</b>: 시동 중인 엔진(CRANK · 점화)은 PFD · SYSTEM 의 NG 계기 옆에 세로로 <b>START</b> 가 보입니다.</li>
  <li><b>CDU 노브 — 더</b>:
      <ul>
      <li><b>COM 채널 간격</b>(CDU Setting): 25 kHz(XXX.XX 로 시현 — .025 → .02) · 8.33 kHz(XXX.XXX · .005 · .010 · .015 … 136.990 까지).</li>
      <li><b>Flight ID 입력</b>(TCAS → Transponder 의 Flight ID 를 누르면 청록 Datafield): 오른쪽 작은 노브 K~Z → 0~9 → A~J, 큰 노브 커서, 누르면 Enter.</li>
      <li><b>Push:Radar</b>: SYSTEM 창 Video 채널이 RADAR 일 때 CDU 조이스틱을 누르면 레이더 제어(거리 · RDR TX · FREEZE · TILT −15~+15° · GAIN 0~32) — 다시 누르면 닫힘.</li>
      <li><b>Config Mode</b>: Maintenance → System Maintenance → Restart Options → System to Config Mode. 오른쪽 큰 노브 장 · 작은 노브 항목 · 누름 들어감/나옴(Knobs 장은 노브 입력을 보입니다).</li>
      </ul></li>
  <li><b>NAV 예비 주파수</b>(Audio &amp; Radios NAV 탭): 활성 아래 <b>STBY</b> · <b>↕</b> 교환 · <b>DME HOLD</b>(다시 튜닝해도 잡아 둔 국의 거리 — PFD 에 ident 뒤 H).
      새 활성이 들어오면(입력 · 접근 자동 튜닝) 앞 활성은 예비로 내려갑니다. NAV 탭에서 오른쪽 노브는 예비를 맞추고 1.5초 누르면 교환.
      ILS/LOC 접근은 CDI 가 FMS 인 채로 15NM 안에서 LOC 진로에 들면 LOC 를 맞춘 NAV 로 자동 전환합니다.</li>
  <li><b>HOCAS 스위치</b>(조이스틱 배정 — HOCAS 묶음): <b>MEP CTL</b> 4방향으로 DOI(청록 테두리 — PFD → SYSTEM → 지도) · <b>DMS</b> 4방향 + 누름(지도: DIR · VIEW · QUICK · SETUP, VIEW 누르면 2D ⇄ 3D / SYSTEM: 계통 화면 · HALF 판 / PFD: CAS 넘기기) ·
      컬렉티브 <b>CURSOR</b> X/Y(누르는 동안) · PUSH(기체 자리로) · ENABLE · ▲ 길게(FREEZE). SYSTEM HOCAS 표 Pilot 칸에 지금 값이 보입니다.</li>
  <li><b>전기 버스</b>: GCU 보호(저 · 과전압 4.5초 · 저주파 4초 · 고주파 2초 — GEN 스위치 OFF→ON 으로 다시), 발전기 하나면 AC-BTC 로 반대 버스까지,
      두 발전기 없이 APU GEN 만이면 AC · DC NON-ESSENTIAL 차단, TRU 하나 고장이면 DC BTC(<span style="color:#ffb000">n TRU</span>), 둘 다 없으면 <b>배터리 단독</b>(80% 에서 약 50분 · <span style="color:#ffb000">BATT LOW</span>).
      APU GEN 단독에 비상 유압 펌프 · 윈드실드 · 흡입구 방빙을 함께 2분 넘게 쓰면 경고. SYSTEM Electrical 화면 아래에 버스 상태 · 배터리 남은 시간.</li>
  <li><b>AFCS P FLT TEST</b>: 땅 위 · 유압 · DC 와 함께 <b>AP1 · AP2 OFF</b>(조이스틱이 있으면 사이클릭 · 페달 가운데)여야 시작합니다. 시험 중 다시 누르면 중단.
      결과 — OK · 사소한 결함(한쪽 APM · SEMA2 — 기능 저하 운용) · 중요 결함(두 APM · 한 축 SEMA 둘 — 운용 불가). 결함이 5회면 AFCS 사용 불가(AFCS FAIL).
      AFCS FAIL 이면 130 KIAS 넘으면 IAS 주의.</li>
  <li><b>PERF(Helicopter PERF — FLM 4.9)</b>: CDU PERF 위쪽 <b>Config · Hover · Cruise · W/B</b> 탭 · <b>MFD 보기</b>(SYSTEM 창 Helicopter Performance).
      <ul>
      <li><b>Config</b>: Gross WT(지금 총중량 — 넣은 무게(흰수리 기본 이륙중량 18,300 lb · 그때 실은 연료 기준)에서 탄 연료를 뺀 값 · Hover 의 GROSS WT 아래 NOW · 연료 RESET 이면 넣은 무게로 · 12,240 ~ 19,200 lb 밖이면 황색) · ENG ANTI ICE(−14%) · ECS-H(−4% · 둘 다 −18%) · TQ-L(D30M · S10M · S2.5M — AEO 는 <b>MGB 114%</b>(5분)에서 묶인다) · <b>ATF/ETF</b>(엔진 점검 계수 → TQ RATIO · 35°C 아래 · SIM 가용 토크도 준다) · <b>IAS CORR 7-18</b>(켜면 SIM PFD 속도계가 교범 속도 수정 — 상승은 낮게 · 자동회전은 높게 읽는다) · Exterior(<b>E-AUX</b> = EAFT 외부 보조연료탱크 — CDU 연료 장착과 하나 · 806lb · 연료 최대 1,158lb · <b>VNE 130 KIAS</b> · 착빙 비행 금지 알림 · SRCH LT · EFS · E.HOIST — 흰수리는 <b>항력 ΔF(sq ft)</b>: E-AUX +4.2 · SRCH +1.79 · HOIST +3.01 · EFS/FLIR/CMDS OFF 는 뗀 몫 −) · 흰수리 <b>ICING</b>(호버 +4% · 순항 ×1.16) · <b>WHEEL HT</b>(IGE 바퀴 높이 2 ~ 60ft) · <b>HEADWIND</b>(항속 맞바람) · TQ-L <b>S10M · S2.5M 은 한 엔진 정격</b>(MTA 10 · 2.5분은 교범 표의 30분 대비 비 — 호버 요구 토크 ×2 와 견준다 · SIM OEI 도 같은 비) · <b>Use Defaults</b>(지금 고도 · 외기).</li>
      <li><b>Hover</b>: 가용 토크(MTA) · IGE/OGE 요구 토크(MTA 를 넘으면 적색) · Go/No-Go · MAX Gross WT IGE/OGE(AEO · OEI — 지금 무게 이하면 황색 · 흰수리 OEI 는 한 엔진 정격의 반 · W/B 외부 하중이면 19,700) · 흰수리 <b>MAX HOVER HT</b>(그 가용 토크로 설 수 있는 바퀴 높이 — OGE · ft · NO HOVER) · 호버 토크 ↔ 총중량 도표(IGE · OGE · MTA · 지금 무게).</li>
      <li><b>Cruise</b>: 흰수리는 20kt ~ VNE 를 1kt 씩 훑은 <b>순항 토크 도표</b>(지금 꾸밈 · BASIC · MCP · OEI ÷ 2 · END · RNG · Vh · VNE)와 <b>VNE ON / OFF</b>(교범 식 — 밀도고도 · 총중량 · SIM VNE 도 같다) · <b>Vh</b>(두 엔진 연속 100% 로 낼 수 있는 속도) · <b>OEI SPD MIN – MAX</b>(ETF 0.85 엔진으로 수평 비행 — 안 되면 NO OEI LEVEL FLT) · <b>MAX ROC AEO / OEI</b> · 연료 흐름(HUMS 식 × 기압고도 · 외기 · 방빙 +100 · 히터 +12 pph) · VNE · MAX END(최소동력 속도) · MAX Range(예비 340 lb 제외 — 흰수리는 그 속도의 수평 토크에서 HUMS 연료 흐름으로) · OEI MAX(120kt 까지) · OEI MIN · MAX ROC · <b>AUTO MIN ROD</b>(교범 3.2 — 75kt) · <b>AUTO MAX GLIDE</b>(100kt · NM/1,000ft) · <b>BLADE STALL 30° · 45° · 60°</b>(블레이드 실속 시작 속도 — 무게 · 밀도고도 · 경사로 · SIM 은 경사 10° 넘으면 이 속도부터 후퇴익 실속). (OEI · 순항 · 실속은 교범 도표가 그림이라 근사)</li>
      <li><b>W/B</b>(흰수리): 기본 중량 · 팔 · 조종사 · 승무원 · 2~5열 · 화물 D/E/F · 호이스트 하중을 −/+ 로 넣으면 연료(지금 탱크 · E-AUX)와 함께 <b>종 · 횡 무게중심</b>과 한계 도표(12,240 ~ 19,200lb · 외부 하중 19,700lb · 횡 ±3.15in 넘으면 CAUTION)를 그립니다 — <b>PERF GW ←</b> 로 그 총중량을 PERF 에 넣습니다(MFD 에도 CG 줄).</li>
      <li><b>H-V 선도</b>(MFD — 한 엔진 고장 · OEI 2.5분, 19,200 lb): 해면 ISA 0kt 25~210ft → 22kt 25~45ft, 4,000ft ISA+20 은 465ft · 37.5kt 까지(밀도고도로 잇는다). 지금 IAS · 바퀴 높이 점이 회피영역 안이면 적색.</li>
      </ul></li>
  <li><b>자리 · CDU1/CDU2 · MFD1~4</b>(CDU Setting 의 '자리'): 기장 — CDU2 · MFD2(PFD) · MFD4(SYSTEM) / 부기장 — CDU1 · MFD1 · MFD3. SYSTEM 창은 지상 전원을 넣으면 <b>HALF</b> 로 시작합니다(EIS 는 늘 왼쪽).
      <b>MFD 고장</b>: MWP <b>REV</b> 램프 — 누르면 2초, 안 누르면 8초 뒤 대체 모드(SYSTEM 고장 → PFD 가 PFD/EIS · PFD 고장 → SYSTEM 창이 PFD 백업). 고장이 풀리면 약 17.5초 뒤 정상.
      <b>배터리 단독</b>이면 MFD3 · CDU2 가 꺼집니다 — 기장 자리면 CDU 가, 부기장 자리면 SYSTEM 창이 꺼지고 PFD 가 EIS 대체 모드.</li>
  <li><b>HOCAS</b>(CDU <b>Aircraft Systems → HOCAS</b>): 누르면 <b>SYSTEM 창</b>에 HOCAS 화면(<b>Cyclic Stick Position</b> 원 · Co-Pilot/Pilot 의 Cyclic · Collective · Push to talk 표)이 떠 <b>사이클릭(전후·좌우)과 페달</b>이 가운데(중립)인지,
      한쪽으로 얼마나 치우쳤는지 보입니다 — <b>●</b> 지금 조종간 자리(가운데면 초록 · 치우치면 호박색, F/A·L/R %),
      <b>○</b> SIM 에서 트림이 잡고 있는 자리, 아래 막대는 페달입니다.
      왼쪽 세로 막대는 <b>컬렉티브</b>(아래 0 · 위 끝, SIM 은 레버가 요구하는 토크 % · 흰 눈금은 호버 토크)입니다.
      HOCAS 는 반쪽 크기 화면이라 <b>HALF</b> 면 다른 쪽에 <b>TCAS</b>(교통) 화면이 함께 뜹니다.
      손을 뗐는데도 가운데가 아니면 같은 칸의 <b>CTR</b> 을 누르십시오 — 지금 자리가 가운데(중립)가 되고 <b>이 장치에 저장</b>되어,
      다음에 열거나 다시 꽂아도 그대로 씁니다(저장한 가운데가 있으면 SIM 을 켤 때도 바꾸지 않습니다).
      <b>DEFAULT</b> 는 저장한 가운데를 지우고 기본값(손을 뗀 지금 자리)으로 돌립니다. 칸 아래에 조종 장치 · 저장 여부 · 지금 CYC · PEDAL · COLLECTIVE 값이 보입니다.
      (FCP 의 HOCAS · CTR 버튼은 이 칸으로 옮겼고, FCP 는 HOVER 글씨로 돌아왔습니다.)</li>
  <li><b>SYSTEM 창 FULL/HALF</b>(CDU Aircraft Systems 아래 <b>FULL/HALF</b> 단추): FULL 은 큰 칸 하나, HALF 는 왼쪽 · 오른쪽 반쪽 둘(고른 쪽은 청록 테두리 — 다음에 고른 계통 화면이 그쪽에 들어갑니다).</li>
  <li><b>CDU 아래 노브 셋</b>(KUH-1CG FLM 7.15 · 7.16) — 노브 옆 <b>라벨 바</b>에 노브마다 지금 맡은 일이 보입니다.
      화면에서는 <b>바깥 고리</b>를 끌거나(오른쪽 · 위 = 시계 방향) 휠을 굴리거나 고리의 왼쪽 · 오른쪽 반을 톡 치면 한 칸 돌고, <b>가운데</b>를 누르면 누름입니다.
      <ul>
      <li><b>왼쪽 조이스틱</b>: 돌리면 지도 범위(− Range +). 누르면 <b>지도 포인터</b>(깜박이는 십자)가 켜지고, 가운데를 끌면 8방향으로 움직입니다 —
          가장자리에 닿으면 지도를 밀고, 공항 · VOR · 픽스 위에 놓이면 그 ID 와 기체에서의 방위 · 거리 · 위경도가 보입니다. 다시 누르면 꺼지고 지도가 기체로 돌아옵니다.
          포인터가 꺼져 있을 때 좌 · 우로 기울이면 SYSTEM HALF 의 왼쪽 · 오른쪽 판을 고릅니다(←☐→ Pane).</li>
      <li><b>가운데 노브</b>: 돌리면 고른 무전기(MIC) 볼륨 5 % 씩. 누르면 그 COM 의 스켈치 ON/OFF — Audio & Radios 의 NAV 탭에서는 NAV ID(모르스) 듣기를 켜고 끕니다(활성 주파수 옆 흰 <b>ID</b>).</li>
      <li><b>오른쪽 이중 노브</b>: 바깥(큰 노브)은 COM 대기 주파수 1 MHz, 가운데(작은 노브)는 25 kHz — 돌린 대기 주파수는 위 막대에서 옅은 청색으로 빛납니다.
          작은 노브를 누르면 COM1 ⇄ COM2(Push:1-2), <b>1.5 초 누르고 있으면</b> 대기 ⇄ 활성(Hold:↕). NAV 탭에서는 NAV1 · NAV2 주파수(1 MHz · 50 kHz)를 바로 맞춥니다.
          COM 대기 · PERF · XPDR 코드 입력 화면에서는 <b>Data Entry</b> — 큰 노브 커서, 작은 노브 숫자, 누르면 Enter.</li>
      <li>노브를 누른 채 10 초가 넘으면 PFD 에 <b>CDU KEY STUCK</b>(키 고착).</li>
      </ul></li>
  <li><b>HOVER PAGE</b>(80kt 미만): 호버 속도·위치 지시. 좌측 HOVER 그룹의 <b>HOVER PAGE / HOVER POS</b> 사각 버튼으로 켜고,
      기준 속도는 트림 옆 원형 <b>GSPD</b> 버튼으로 잡습니다(실제 조종간 배치에 맞춘 위치).
      SIM 에서 GSPD 가 걸려 있을 때 <b>트림을 거슬러 조종간을 밀면(against trim)</b> 그쪽으로
      지상속도가 붙습니다 — 끝까지 밀면 <b>초당 10.5kt</b>(종전의 세 배). 놓으면 기준속도로 돌아가고,
      FORCE TRIM 을 누르면 그 순간의 속도가 새 기준이 됩니다.</li>
  <li><b>G/A</b>(FORCE TRIM 아래, SIM 모드): 누르면 FMA 컬렉티브·피치 축이 <b>GA</b> — 두 단계로 갑니다.
      ① <b>40kt 미만</b>이면 기수를 <b>지금 자세에서 7.5° 숙여</b> 증속하고, 컬렉티브는 <b>고도가 떨어지지 않게만</b> 씁니다.
      ② <b>40kt 를 넘으면</b>(넘어서 눌렀으면 곧바로) <b>선택 상승률(기본 1000fpm, VS ▲▼ 로 최저 300fpm)</b>로 오르며 속도는
      <b>Vy 로 수렴</b>합니다(Vy~VNE 면 지금 속도 유지, VNE 초과면 VNE). 상승률은 8초에 걸쳐 붙고 속도가 목표에 다가갈수록 늘어납니다.
      목표 속도에 닿고 상승률이 다 붙으면 컬렉티브 <b>VS</b> · 피치 <b>IAS</b> 로 넘어갑니다. 어느 단계든 누른 고도 아래로는 내려가지 않습니다.
      롤 축은 커플되지 않으므로 뱅크는 그대로 — 기수 유지가 필요하면 조종사가 HDG 를 겁니다.</li>
  <li>HOVER PAGE에는 <b>SHIP</b>(청록)과 <b>비행계획 활성 웨이포인트</b>(빨강 삼각형)가 함께 표시됩니다.
      반경 50 ft 이내면 실제 축척 위치에, 밖이면 방향 니들과 점선으로 나타납니다.</li>
  <li><b>ANTI-TORQUE PEDAL ◀▶</b>(GSPD 우측): 뱅크 없이 기수만 즉시 회전(홀드 시 약 12°/s).
      <b>GSPD 작동 중에는 HDG 화살표가 기수와 분리</b>되므로 요 조작은 이 페달로 합니다.</li>
  <li><b>COLLECTIVE TRIM ▲▼</b>(4-way 트림 좌측): 현재는 VS ▲▼와 같은 동작(±100 fpm)입니다.
      4-way 트림은 <b>사이클릭</b>, 페달은 <b>요</b>, 컬렉티브는 <b>파워</b>를 맡는 수동 조작 구성으로
      확장하기 위한 배치입니다.</li>
  <li>지도에 SHIP이 켜져 있으면 호버 페이지에 <b>선박 상대위치</b>가 표시됩니다(멀면 니들, 50ft 이내면 실제 위치).</li>
  <li><b>T-CUT</b>: 전방 20NM 지형 단면. 현재 고도가 화면 중앙에 오고 지형이 상대적으로 움직입니다.</li>
  <li><b>⟳ HOLD</b>: 홀딩 진입 판정 레이어. 홀딩 픽스를 중심으로 <b>직진 / 평행 / 눈물방울</b> 구역을
      자북 기준으로 칠하고, <b>픽스에서 본 항공기 방위</b>(어느 방향에서 들어오는가)가 어느 구역에 있는지
      항공기 기호로 표시합니다. 판정·방위·픽스까지 거리·기수와 <b>바람 보정 기수</b>(인바운드/아웃바운드)를 함께 읽어 줍니다.
      비행계획에 홀딩이 <b>아직 활성이 아니어도</b>(예정) 미리 볼 수 있습니다.
      홀딩은 <b>FPL → 웨이포인트 → HOLD</b> 에서 넣습니다.</li>
</ul>

<h3>5. CDU 홈 (20개 기능)</h3>
<ul>
  <li><b>배열</b>(4칸씩): MAP · Aircraft Systems · PERF · Charts / Flight Plan · PROC · VNAV · Waypoint Info / NOTAM · Track &amp; Point · Services · Utilities / SkyVector · Tide forecast · ER availability · Wildfire status / Weather · Checklist · <b>Airport INFO</b> · <b>조종장치</b>.
    <b>Waypoint Info</b>를 누르면 실기처럼 3칸씩 <b>Airport · INT · VOR / NDB · VRP · User Waypoint / Create Waypoint</b>가 나옵니다. <b>Airport INFO</b>(홈 맨 아랫줄)는 비행장 정보(Back 은 홈으로), <b>조종장치</b>는 조이스틱 · 게임패드 사용 · 버튼/축 배정 · 키보드 단축키(아래 10항), <b>Create Waypoint</b>는 Flight Plan 의 <b>Add WPT</b> 와 같은 ADD WAYPOINT 화면을 엽니다. <b>Airport</b> · <b>INT</b> · <b>VOR</b> · <b>NDB</b>는 ICAO 비행장(28곳) · Fix(146곳) · VOR(41곳) · ADF/NDB(113곳) 목록을 보입니다(지금 자리에서 방위·거리, <b>거리순/이름순</b> 버튼). 줄을 누르면 그 시설을 Flight Plan 끝에 넣고 Flight Plan 을 엽니다. 나머지는 차차 갖춥니다(지금은 준비 중 화면).</li>
  <li><b>기상</b>: 홈의 <b>Weather</b> 버튼을 누르면 <b>Windy · 저고도 날씨 · CCTV · METAR/TAF</b> 네 버튼이 나옵니다(CCTV 의 Back 은 Weather 로). Tide forecast 는 홈에 그대로 있습니다.</li>
  <li><b>Aircraft Systems</b>(홈 둘째 버튼): 누르면 <b>AFCS · Aircraft Status · Electrical · Engines · Fuel · RA Self Test · HOCAS · System Tests · Lighting Config · Video · Maintenance</b>
      버튼이 나옵니다. 누른 버튼이 <b>SYSTEM 창</b>(창 탭의 SYSTEM)의 화면도 고릅니다. Back 은 Aircraft Systems 로 돌아옵니다.</li>
  <li><b>SYSTEM 창</b>(창 탭 — CDU · MAP · 3D · UPPER 옆, 제일 왼쪽 PFD 창의 탭에도 있어 PFD 자리에 띄울 수 있습니다 — PFD 탭으로 돌아옵니다): 실기 MFD 계통 화면. 왼쪽 띠에 TGT · NG · EOT · EOP · MGB · Fuel F · Fuel P · HYD P ·
      Fuel QTY · Battery · ACCP, 위 줄에 END(남은 연료 ÷ 연료 흐름) · FLT(비행 시간) · DNALT. 지금 갖춘 화면은 <b>Fuel</b> —
      Left · Total · Right · AUX, 탱크(FWD · FT1 · FT2 · AFT · F5)의 양과 채움, 엔진마다 PPH · 연료 압력, 경고 칸(PRESS LOW · FUEL LOW ·
      FUEL IMBALANCE 는 걸리면 호박색). 연료는 시뮬 시계가 돌 때 엔진 토크를 따라 줄고(배속 반영 · 흰수리는 실기 HUMS FF1 · FF2 에 맞춘
      엔진마다 <b>192 + 4.76 × 토크 pph</b> · IDLE 135 — 토크 75% 면 두 엔진 약 1,100pph · 강평 HUMS 다시 보기는 기록한 값), 집합 탱크(FT1 · FT2)는 주 탱크에서
      채워 둡니다. <b>흰수리 셀 용량</b>(교범 7.4.1.1 · 5.24): 오른쪽 무리 FWD 864 + FT2 413 = 1,277 · 왼쪽 무리 FT1 400 + AFT 547 + F5 347 = 1,294 · 합 2,571 lbs.
      그 가운데 <b>불가용 연료</b> 오른쪽 48 · 왼쪽 61(합 109)은 엔진으로 보낼 수 없어 집합 탱크(FT1 · FT2) 바닥에 남깁니다 — <b>연료량 값은 모두 가용 연료</b>(가득 L 1,233 · R 1,229 · 합 2,462)이고
      0 이면 불가용 연료만 남은 것입니다(엔진이 멎습니다). FT1 · FT2 칸도 가용 값(가득 339 · 365)이고, FUEL 1 · 2 LOW 는 그 값이 156 · 163 아래일 때 켜집니다. W/B 도 가용 연료로 셉니다.
      <b>AUX 탱크</b>(EAFT — EXT AUX1 왼쪽 · EXT AUX2 오른쪽)는 CDU Fuel Configuration 의 <b>E-AUX Refuel</b> 로 급유 방식을 고릅니다 —
      <b>PRESS</b>(압력식 · 동체 후방 급유구) 1기 576 lbs · <b>GRAV</b>(중력식 · 상부 점검창) 595 lbs, 1기 불가용 16 lbs 라 가용은 560 · 579(2기 1,120 · 1,158 · 총 가용 3,582 · 3,620).
      탱크 458.6 + 지지대 · 페어링 347.4 = 806 lbs 가 STA 252.0 에 더해지고, VNE 130 · <b>무동력 110 KIAS</b>(FLM 1.2.1 그림 1 적색 파선 — SIM 에서 토크 10% 아래 자동회전이면 이 값으로 IAS · VNE 경고) · 착빙 조건 비행 금지.
      압력식 급유는 최대 50 psi · 배유 −10 psi 이내이고, 전원이 들어온 채(Hot Refuel 포함) 압력식으로 EAFT 를 채울 때는 하부 콘솔 <b>AUX1 · AUX2 XFER 를 OFF</b> 로 둡니다
      (RESET 을 누를 때 OFF 가 아니면 알려 줍니다). EAFT 연료는 LOWER 창 FUEL 패널의 <b>AUX1/AUX2 XFER</b> 로
      주 탱크에 보냅니다 — <b>AUTO</b>: 그쪽 주 탱크가 100 lbs 넘게 비면 이송 펌프가 저절로 돌고 거의 차면 멈춤 · <b>ON</b>: 주 탱크가 찰 때까지 늘 · <b>OFF</b>: 안 보냄.
      펌프가 돌 때만 Fuel 화면에 <b>TP</b> 심벌(AUX1 칸 · AUX2 의 TP1/TP2)이 나오고 이송 배관이 녹색이 됩니다.
      <b>가용 토크(MTA)</b>: UPPER 창 ECS 노브 <b>HEAT</b> 면 #1·#2 엔진 모두 4% 씩(계기 MTA −4%), <b>ENG ANTI ICE</b> 를 켠 엔진마다 14%(둘 다 −14% · 하나 −7%)가 줄어
      TQ 막대의 MTA 선과 SIM 에서 낼 수 있는 토크가 함께 낮아집니다.
      CDU 의 <b>Aircraft Systems → Fuel</b> 에서 −100 · +100 · 기내 가용 합계 정하기(1000 · 1500 · 2000 · 2462) · RESET(가득 — 기내 가용 2,462 + EAFT) 로 연료를 조정합니다.
      <b>Electrical</b> — GEN 1·2 · APU GEN · AC GPU → AC 1·2 Primary Bus(DIC · ESS · N-ESS) → TRU 1·2 → DC 1·2 Primary Bus(SEC · ESS · N-ESS) · BATT · BATT BUS.
      UPPER 창의 스위치를 따릅니다: GEN n(엔진이 돌 때) · APU CONTR + APU GEN · TRU n · BATT. 발전기 하나가 멎으면 남은 발전기가 두 AC 버스를
      맡고(가운데 연결선), TRU 가 다 없으면 배터리가 DC 를 맡아 방전합니다.
      <b>주 발전기(GEN 1·2)가 하나라도 살아 있으면 APU GEN · AC GPU 는 돌고 있어도 버스에서 떨어집니다</b>(원 표시는 녹색 · 아래로 가는 선은 회색 = 대기).
      주 발전기가 없을 때 APU GEN 이 붙으면 AC 1·2 를 맡고, 불필요한 전기를 줄이려고 <b>DC 쪽 N-ESS 는 끊습니다</b>(회색). 전기가 오는 선·버스는 녹색, 안 오면 회색.
      (UPPER 창의 GEN · TRU · BATT 는 정상 비행 구성인 ON 이 처음 값입니다.) CDU 의 Electrical 칸에는 전원 상태가 줄로 나옵니다.
      <b>AFCS</b> — AP1 · AP2 레인(SEMA1 · SEMA2 · TRIM)과 AFCS MAINTENANCE MODE. CDU 의 AFCS 칸에서 <b>AFCS TEST</b> 를 누르거나 LOWER 창 AFCAU 의 <b>P FLT TST</b> 를 누르면
      두 AP 가 함께 시험(C · YR · P 액추에이터가 붉게)을 시작해 AP2 TEST OK → AP1 TEST OK 뒤 AFCS TEST OK 화면이 됩니다(약 10초 · 이때는 AFCS MAINTENANCE MODE · NOM DEF 를 지운다).
      <b>Engine</b> — 엔진마다 EHC 자료(Anti-Ice · T45 Margin · T2 · PS3 · P0 · LDS · PCD Position 등)와 MGB · IGB · TGB 온도. 엔진이 멎으면 값이 노란 X.
      <b>Aircraft Status</b> — 유압 1·2(PSI · °C · Liters), 연료 FQMS 표(탱크별 · L/R · Total), Feed PRESS · MFSOV 상태, 이송 펌프,
      화재 탐지(FIRE DETECTOR 노브로 시험) · 화재 소화(TQS T HANDLE ARM → ENG CMD · APU T-핸들 · RESERVE), ADS 가열(PITOT HEAT), ACC PRESS, 방빙(ENG ANTI ICE).
      나머지 화면은 '준비 중'입니다.</li>
  <li><b>정보</b>: CCTV · Charts · NOTAM · <b>INFO</b>(비행장) · Services · SkyVector · ER availability · Wildfire status</li>
  <li><b>항법</b>: Flight Plan · PROC · <b>VNAV</b> · Track &amp; Point · MAP</li>
  <li><b>운영</b>: PERF · Checklist · Utilities · Setting</li>
  <li>하단 공통 버튼: <b>Home · Full/Half · Setting · Back</b> (홈 화면에는 <b>UBIKAIS</b> 바로가기)</li>
</ul>

<h3>6. 주요 기능</h3>
<ul>
  <li><b>INFO</b>: 비행장별 TWR·APP·GND 주파수, VOR/ATIS, ILS, RWY, 표고. <b>주파수를 탭하면 COM1/2·NAV1/2에 바로 튜닝</b>됩니다. 상단 <b>ALL</b>은 코드 입력 시 전체 공개(기본은 AIP 공개 공항만).</li>
  <li><b>VNAV</b>: 타깃 고도와 강하각(−3° 등)을 넣으면 요구고도·편차·수직속도·TOD를 실시간 계산하고, T-CUT에 강하선을 그립니다. <b>강하 10초 전</b>과 <b>Begin Descent</b> 알림 제공.</li>
  <li><b>TAS / IAS</b> (UTIL → True / Indicated Airspeed): <b>기압고도·외기온도</b>를 넣고
      <b>IAS 를 넣으면 TAS 가</b>, <b>TAS 를 넣으면 IAS 가</b> 나옵니다.
      <b>✈ 현재 비행상태 사용</b> 을 누르면 지금 고도·속도·외기온도가 그대로 들어갑니다.
      ISA 편차·밀도고도·배율을 함께 보여 주므로 원판 계산기로 검산할 수 있습니다.
      (밀도비 환산 TAS = IAS × √(ρ₀/ρ) — 압축성 보정 없음)</li>
  <li><b>Utilities</b>: 길이·속도·온도·중량·압력·연료 환산, Time/Speed/Distance, <b>Fuel Endurance</b>, <b>Wind Component</b>, <b>Sunrise/Sunset</b>, <b>True↔Magnetic</b>, 밀도고도, 좌표 변환.</li>
  <li><b>Track &amp; Point</b>: 포인트·항적을 기기에 저장, 폴더·아이콘 관리, GPX/KML 내보내기·가져오기. 지도 포인트를 탭하면 <b>숨기기·플랜 추가·Direct</b> 선택.</li>
  <li><b>Checklist</b>: KUH-1CG 정상·특수·비상 절차(계통별), 이전/다음 이동.</li>
  <li><b>웨이포인트 좌표 산출</b>(Flight Plan → <b>Add WPT</b>):
      <b>BRG / DIST</b>는 참조점에서 지정한 <b>자북 방위(라디얼)</b>로 지정 거리만큼 나아간 지점을,
      <b>BRG / BRG</b>는 두 참조점의 방위선이 <b>만나는 지점</b>을 대권 기하로 계산해 웨이포인트로 만듭니다.
      참조점은 <b>VOR · AIP 픽스 · 공항 · 현재 비행계획 WP</b> 중에서 고르며(카테고리 필터 + 이름 검색,
      현 위치에서 가까운 순), 산출 좌표는 확정 전에 <b>DMS·십진수·현 위치 기준 방위/거리</b>로 미리 보여줍니다.
      이름은 <b>SEL270/20</b>, <b>SEL/TGU</b> 처럼 자동으로 붙습니다.
      BRG/BRG 는 교차각이 10° 미만이면 거부하고 30° 미만이면 경고합니다
      (얕은 각도에서는 방위 1°가 좌표를 크게 흔듭니다).</li>
</ul>

<h3>7. GPS 모드 (실비행)</h3>
<ul>
  <li>GPS 버튼을 켜면 실제 위치·속도·고도로 계기가 움직입니다. 앱을 열면 GPS 는 꺼져 있습니다.</li>
  <li>헤딩: <b>10kt 미만은 기기 나침반</b>, 10kt 이상은 항적 기준(첫 실행 시 나침반 권한 허용).</li>
  <li>신호가 잠시 끊겨도 GPS는 꺼지지 않고 자동으로 재개됩니다.</li>
</ul>

<h3>8. 설정 (하단 Setting)</h3>
<ul>
  <li><b>단위</b>: 고도 ft/m · 거리 NM/km · 속도 kt/km·h · 온도 °C/°F — PFD 계기까지 함께 전환됩니다.</li>
  <li>야간 모드, 레인지 링, 자동 METAR, 공역·HTAWS 경보 on/off.</li>
  <li><b>조종 장치</b>(조이스틱 · 게임패드 · 버튼 배정 · 키보드 단축키)는 <b>CDU 홈 맨 아랫줄의 조종장치</b>로 옮겼습니다(설정에서도 한 줄로 갑니다).</li>
  <li>홈 화면에 추가(PWA 설치), 주변 지도 캐시 저장, 사용 안내 다시 보기.</li>
</ul>

<h3>9. 키보드 조작</h3>
<table>
  <tr><td><b>1 / 2</b></td><td>IAS −1 / +1 kt</td><td><b>- / =</b></td><td>CRHT −10 / +10 ft</td></tr>
  <tr><td><b>3 / 4</b></td><td>HDG 좌 / 우 1°</td><td><b>Space</b></td><td>FLY / PAUSE</td></tr>
  <tr><td><b>5 / 6</b></td><td>CRS 좌 / 우 1°</td><td><b>Enter</b></td><td>Force Trim Release</td></tr>
  <tr><td><b>7 / 8</b></td><td>VS −10 / +10 fpm</td><td><b>우측 Shift</b></td><td>GSPD 켜기/끄기</td></tr>
  <tr><td><b>9 / 0</b></td><td>ALT −10 / +10 ft</td><td><b>← → ↑ ↓</b></td><td>트림 좌/우/전/후</td></tr>
</table>
<h3>10. 조이스틱 / 게임패드</h3>
<ul>
  <li>USB·블루투스로 연결한 뒤 <b>이 창을 클릭해 앞으로 가져오고</b>, <b>아무 버튼이나 한 번</b>
      누르면 인식됩니다(브라우저는 첫 입력이 있어야 장치를 알려 줍니다).</li>
  <li><b>인식이 안 될 때</b>: ① 장치의 <b>X-input / D-input 모드 스위치</b>를 <b>D-input</b> 으로 —
      X-input 은 윈도우 전용이라 맥에서는 값이 올라오지 않는 기종이 많습니다(PXN 계열 등).
      ② 창을 클릭해 <b>포커스</b>를 준 뒤 버튼을 누릅니다.
      ③ 아래 <b>입력 진단</b>에 장치 이름이 뜨는지 확인합니다 — 이름이 뜨는데 값이 안 움직이면 ①번입니다.</li>
  <li>스틱 하나가 <b>여러 대로 잡히는</b> 기종(복합 HID)에서는 <b>값을 내는 장치</b>로 자동으로 옮겨 붙습니다.
      진단에 연결된 장치가 모두 나오고 사용 중인 것에 <b>←사용</b> 이 붙습니다.</li>
  <li><b>CDU 홈 → 조종장치 → 버튼 · 축 배정</b>에서 동작을 누르면 <b>입력 대기</b>가 되고,
      그때 누른 버튼이 그 동작에 잡힙니다. 배정은 기기에 저장되어 다음에도 그대로입니다.</li>
  <li>배정할 수 있는 동작: <b>FLY/PAUSE · FORCE TRIM · G/S·GSPD(지상속도) · HOVER POSITION</b>,
      <b>트림 ▲▼◀▶ · 페달</b>, <b>HDG · IAS · ALT · CRHT · VS · CRS</b> 증감,
      <b>ALT/CRHT 유지 · NAV · SUSP · OBS</b>, <b>HOVER PAGE</b>,
      지도 <b>추종 · HDG↑/N↑ · 확대/축소</b>, <b>PTT</b>,
      흰수리 <b>컬렉티브 · 사이클릭</b>(COLL TRIM · SRCH LT · SRCH CTR · LDG LT ON/EXT/RET · AP CUT · OEI HI/LOW).</li>
  <li>동작 성격에 따라 <b>누르는 순간 한 번</b>(FLY/PAUSE 등), <b>누르는 동안 유지</b>(트림),
      <b>누르고 있으면 연속</b>(HDG·IAS 등, 화면 버튼과 같은 리듬)으로 동작합니다.</li>
  <li><b>햇(HAT) 스위치</b>: 8방향 햇을 <b>축 하나</b>로 올려 보내는 기종(대개 축 9)은
      <b>▲▶▼◀ 네 방향</b>으로 풀어 각각 배정합니다. 쉬는 자리가 범위 밖(3.2857)인 기종은 물론,
      <b>0 에서 쉬는 기종</b>도 8등분 격자값으로 알아봅니다. <b>대각</b>은 이웃한 두 방향이 함께 걸립니다
      (예: ▲▶ 를 밀면 전방 트림 + 우 트림). 화면에는 <b>햇 9 ▲</b> 처럼 표시됩니다.</li>
  <li>일반 아날로그 축은 <b>＋/−</b> 방향별로 잡을 수 있고, 쉬는 자리가 0 이 아닌 장치(정지 상태 −1 등)도
      연결 시점 값을 중립으로 잡아 오작동하지 않습니다.</li>
  <li>장치를 뽑거나 창이 뒤로 가면 누르고 있던 동작은 자동으로 풀립니다.</li>
  <li><b>안드로이드</b>: 조종 장치의 버튼을 게임패드 버튼이 아니라 <b>키</b>로 넘기는 기종이 많습니다
      (축·햇만 잡히고 버튼은 조용한 증상). 그런 버튼도 그대로 배정할 수 있고
      <b>키 F13</b> 처럼 표시됩니다. 배정한 키만 듣기 때문에 기존 키보드 단축키와 다투지 않습니다.</li>
  <li><b>아이패드 · 아이폰</b>: 이 기기는 브라우저 이름과 상관없이 <b>모두 사파리(WebKit) 엔진</b>이라
      크롬을 깔아도 <b>직접 연결(WebHID)이 없습니다</b>. 여기서는 <b>게임패드로 인식되는 컨트롤러</b>
      (Xbox · PS · MFi)를 쓰거나, <b>키보드처럼 잡히는 장치</b>를 키로 배정해 쓰십시오.
      같은 장치라도 맥 · 윈도우 · 안드로이드의 크롬에서는 직접 연결이 됩니다.</li>
  <li><b>맥에서 게임패드로 아예 안 잡힐 때</b>: 배정 화면의 <b>🔌 장치 직접 연결(WebHID)</b> 을 누르고
      목록에서 장치를 고르십시오. 브라우저가 게임패드로 보여 주지 않는 장치도 직접 열어 씁니다
      (Chrome · Edge. 한 번 허락하면 다음부터 자동으로 다시 연결됩니다).</li>
  <li><b>입력 진단</b>: 배정 화면 아래에 지금 들어오는 <b>버튼 번호와 축 값</b>이 그대로 나옵니다.
      잡히지 않는 입력이 무엇으로 올라오는지 여기서 확인할 수 있습니다
      (<b>HAT</b> 로 표시된 축은 8방향 햇으로 풀어 씁니다).</li>
</ul>
<div class="help-note">※ SIM 모드에서는 사이클릭 · 컬렉티브 · 페달의 <b>아날로그 축</b>도 배정해 직접 조종합니다(버튼 · 축 배정 화면).</div>

<div class="help-note">※ 숫자·트림 키는 누르고 있으면 연속 조작됩니다. 입력창 타이핑 중에는 동작하지 않습니다.<br>
※ DeX·데스크톱에서 물리 키보드로 입력할 때 계기가 움직이면 <b>CDU 홈 → 조종장치 → 키보드 단축키</b>를 끄십시오.</div>

<h3>11. 흰수리 Cockpit · 교신</h3>
<ul>
  <li><b>교범 한계(🧰 → 📖 교범 한계 · 초과 기록)</b>: 계기 띠가 교범대로 — TQ(AEO 70 KIAS 위는 100% 넘으면 곧 빨강 · 아래는 100~114 노랑 · OEI 145/165 · 훈련 127/145 · 한 엔진이면 눈금 180) ·
      TGT(AEO · OEI HI/LO · 훈련 HI/LO) · NG · NP · NR(동력 96~104 · NR 이 NP 보다 2% 넘게 높으면 무동력 88~110) · EOT · EOP · MGB · HYD P.
      노랑 띠의 시간(TQ 5분 · 20초 · OEI 2.5분 · 12초 · TGT 30분 · 10분 · NP 12초 · NR 20초)을 넘기거나 빨강에 들면 <b>초과 기록</b>에 넘은 때 · 길이 · 최고값 · 허용을 넘긴 시간이 남고 강평 사건에도 적힙니다(CSV 저장).
      속도 · 운용 한계(OEI · 착빙 VNE 120 · 측방/후진 35 kt · 탐조등 110 · 착륙등 130 · 와이퍼 110 · 80 KIAS 위 급한 페달 · 피치 30° · 롤 60°(착빙 30°) · 기압고도 · 외기 · 총중량)도 함께 봅니다.
      '교범 한계 · 출처' 탭 · 📖 DB 탭에서 값마다 교범 절 · 쪽 · 개정(FLM Rev.006 · CL Rev.006 · AWL/SDS)과 개정 이력을 봅니다.</li>
  <li><b>계통 고장(🎬 시나리오 → 🚨 비상절차 → 🛠 흰수리 계통 고장)</b>: 교관이 엔진 · 유압 · MGB · 꼬리로터 고장을 넣습니다.
      <b>연소 정지</b>는 EECU 가 3초 안에 다시 붙이지만, 출력이 낮아 NG 가 50% 아래로 먼저 내려가면 중단되어 수동 재시동(EMER APU START → AIR SOURCE APU → 그 PCD OFF → FLY)을 해야 합니다 — 땅 위는 NG 63% 아래면 정지 · PMA 고장은 자동 재점화가 없습니다.
      <b>구동축 절단</b>은 TQ 0 · NP 가 119% 로 올라 OS S-DOWN, 다시 시동해도 막힙니다. <b>NG 과속</b>은 108.5% 를 넘으면 연료를 끊고 내려오면 다시 점화하기를 되풀이합니다(PCD OFF 로 끝).
      <b>유압</b> — 공중에서 1번 주 펌프가 고장 나면 E-PUMP(AUTO)가 저절로 켜지고, 비상 펌프 혼자 1번을 맡으면 조종을 크게 할 때 압력이 처집니다. 저장조 누출이면 그 계통이 0, 둘 다 잃으면 조종이 무거워지고, 유압 고장 중에는 경사 30° 를 넘으면 초과 기록에 남습니다.
      <b>MGB 오일 상실</b>은 메인 → 비상 → 전체 압력 차례로 떨어집니다(MGB MAIN P · EM P · TOT P — TOT P 면 75 KIAS · LAND AS SOON AS POSSIBLE).
      <b>바람</b> 탭 — 로터 시동 · 정지는 정풍 45 · 측풍 30 · 배풍 25 kt 까지, 강풍 A 영역(상대풍 260~295° · 15~35 kt)에서 제자리비행하면 좌측 피토가 40 kt 넘게 읽어 기수가 좌로 돕니다 — AHRS 패널 ADC 를 2 로 둡니다.
      <b>전기 버스</b> 탭에서 버스마다 전원과 장비(FLM 7.12)를 봅니다.</li>
  <li><b>계통 3(🎬 시나리오 → 🚨 비상절차 → 🛟 흰수리 방빙 · 비상부주 · 호이스트 · AFCS 보호)</b>:
      <b>방빙</b> — 착빙 강도 T · L · M · H(0.25 · 0.5 · 1.0 g/m³) · 엔진 · 흡입구 · 블레이드 · 피토 · 윈드실드 · 전선 절단기 6계통이 모두 돌아야 M 까지 날고, 하나라도 안 되면 1분 넘게 머물 때 초과 기록에 남습니다. H 착빙 · 어는 비(비 + 외기 0°C 이하)는 곧바로 기록. 비행 중 외기 15°C 초과나 T1 13°C 이상이면 FADEC 가 엔진 방빙을 끊고(스위치는 ON 그대로), 엔진 TQ 10% 이하에서는 방빙이 다 되지 않으며, 지상 점검은 1분 안에 OFF. 블레이드 제빙으로 얼음이 떨어지면 10~30초 약한 2/REV 진동. 피토 히터 AUTO 는 지상 50 · 공중 100%.
      <b>자동회전</b> — 무동력으로 내려앉으면 활공 속도(75 최소 강하율 · 100 최대 활공) · NR(88~110%) · 플레어 높이(100 ft)를 강평합니다.
      <b>착수 · 비상부주</b> — 30 KIAS · 300 fpm · 수평 ~ 5°(SIM) · 정풍. 입수 감지기 넷 가운데 인접한 둘이 젖으면 저절로 펴지고, 교관이 감지기를 고장 내 대각선 둘만 남으면 안 펴집니다 — 5초 안에 하부 콘솔 FLOAT 를 손으로 누르지 않으면 전복. 수동 전개는 400 ft AGL 이하 제자리비행에서만, 우발 팽창 · 팽창 뒤 지상 활주 · 착수 뒤 재이륙은 기록. 실린더 압력은 외기별 표(−40 · +20 · +60°C)로.
      <b>AFCS 보호</b> — VS · ALT.A 강하는 RA 150 ft, ILS GS 강하는 RA 80 ft 에서 ALT 로 바뀌고, HDG · NAV 경사는 22° 까지, CR.HT 기준이 230 ft 이상인데 200 ft 아래면 FLY-UP, 한 엔진이 서면 G/A 가 풀립니다.
      <b>호이스트</b> — 250 ft · PILOT OVERRIDE 100 fpm(가장 먼저) · 펜던트 0~325(▲▼ 는 보통 250) · 240 ft 넘게 풀렸거나 10 ft 안이면 감속 · AC-ESS BUS 2 · 케이블 고착(CBL/TEMP) · 호이스트 중 총중량 19,200 lb · 강하율 1,000 fpm.
      <b>성능</b> — OEI 상한 고도(PERF 의 OEI 상승률이 0 이 되는 높이) · 지상 연료(표 4.8-1 · 외기 · 방빙 · 히터) · MAX END.</li>
  <li><b>훈련 · 평가(🎬 시나리오 → 🚨 비상절차 → 🎯 흰수리 EP 연습 · 채점 / 📏 표준화 평가 · 🗒 비행 전 브리핑)</b>:
      <b>EP 연습</b> — 절차(한 엔진 고장 · 재점화 · 엔진 화재 · MGB 오일 · 1번 유압 · 연료 압력 · 연료 필터)를 고르면 고장이 들어가고, 오버헤드 · 하부 콘솔 스위치를 움직일 때마다 시각과 함께 적어 채점합니다 —
      순서(맞게 한 차례) · 빠뜨림(즉시 조치 −25 · 뒤 단계 −10) · 절차에 없는 엔진 쪽 스위치(−5) · 반응 시간(첫 조작 · 즉시 조치 20초 · 모두 90초) · 유지 항목(NR · 한 엔진 속도 — 머문 시간 80% 아래면 감점).
      정상 엔진의 PCD IDLE/OFF · FIRE 레버 · BP OFF · 연료 차단은 곧바로 <b>불합격</b>입니다. 등급은 우수 90 · 만족 75 · 보통 60 · 미흡 · 불합격, 기록은 이 기기에 30개까지 남습니다.
      즉시 조치의 나눔 · 감점 · 시간 기준은 교범에 없어 교관이 정한 값입니다(기관 기준이 있으면 바꿉니다).
      <b>조건부 고장</b> — AGL · IAS · TQ · 제자리 시간 · 외기 · 구름 속 · 지상 · 고도 · 승강률 · 이륙 뒤 시간을 모두(AND) 만족하면 고장을 넣습니다(통과 · 지속 초 · 지연 초 · 한 번 / 되풀이).
      기본 넷(이륙 뒤 AGL 300 ft 통과 → 1번 엔진 정지 · 저속 제자리 3분 → 꼬리로터 구동 · 외기 2°C 이하 구름 속 → 착빙 3 · 이륙 5초 뒤 → FAIL FIX)에 교관 규칙(JSON)을 더하고 파일로 주고받습니다.
      <b>표준화 평가</b> — 호버(RA · 위치 · 기수) · 순항(속도 · 고도 · 기수) · ILS(속도 · LOC · GS 점) · 자동회전(속도 · NR) 항목마다 허용 범위 안에 머문 시간 비율로 S · A · B · Re-check 를 매기고 가장 낮은 항목이 전체 등급입니다.
      지금 비행을 재거나, 강평에서 고른 구간(a~b)으로 매깁니다(RA · LOC · GS 는 기록에 없어 지금 비행에서만). 기준은 '평가 기준' 탭에서 JSON 으로 바꿉니다.
      <b>비행 전 브리핑</b> — 기상(기압 고도 · 외기 · 밀도 고도 · 정풍 · 측풍) · W/B(총중량 · CG · 무연료 중량) · 성능(MTA · IGE · OGE · VNE · Vy · 상승률) · 연료(BINGO · 예비 340 lb · 체공 · 항속)를 한 장으로 보고 인쇄 · 저장합니다.</li>
  <li><b>교범 보완 A</b>: <b>무동력 VNE</b>(토크 10% 아래 — 자동회전)는 FLM 1.2.1 그림 1 대로 기압고도 · 외기에 따라 낮아집니다(기본 120 · E-AUX 110 KIAS 가 위 한도 · 10,000 ft · −10°C 면 약 117 — 그림의 두 예에서 다시 그린 선이라 TUNE.kuhFlm.off 로 고칩니다).
      <b>MGB EM P</b> — 주 압력이 정상(50 psi 위)이면 32 psi, 주 압력이 낮으면 14.5 psi 이하에서 켜집니다(FLM 3.1 CAS Rev.006). 자동회전 급강하(−1,500 fpm 아래) 중에는 주 압력이 잠깐 50 아래로 떨어질 수 있고 MGB T · TOT P 가 정상이면 비행을 계속합니다(떨어지는 양 18 psi 는 교범에 없어 정한 값).
      <b>1/2 F/L PRES</b>(승압 펌프 멈춤)이면 경사 30° · 기압고도 5,000 ft 를, <b>1/2 FUEL LOW</b> 면 착륙(100 ft 아래) 피치 10° 를 넘을 때 초과 기록에 남습니다.
      <b>AUX-C</b> — E-AUX 를 달고 주 연료(AUX 제외) 1,800 lb 이하인데 보조탱크에 100 lb 이상 남은 채 30초가 넘으면 주의 — LOWER 창 AUX1 · AUX2 XFER 를 ON 으로.</li>
  <li><b>교범 보완 B</b>: CDU <b>CHECK LIST → 비상 및 고장 조치</b>에서 교범 3.1.2 의 <b>밑줄 항목(Memory Items)</b>은 밑줄과 <span style="color:#ff5555">MEM</span> 표가 붙습니다(제 1 절 끝에 매크로 줄 — EMER ENG SHUTDOWN = PCD OFF → FUEL SYS CLOSE → BP OFF · EMER APU START = APU CONTR ON → APU GEN).
      🎯 EP 채점의 즉시 조치(❗)도 이 밑줄 항목만입니다 — 화재는 BP OFF 까지, 연료 압력 · 유압 펌프 · 재시동은 즉시 조치가 없습니다. 새 절차: 두 엔진 고장(NR 88~110 · 75~100 KIAS) · 꼬리로터 추력 상실(비행 — 75 KIAS · AUTOROTATE / 제자리 — 컬렉티브 감소 · PCD OFF) · AFCS FAIL(130 KIAS) · 전기 · APU · 지상 화재 · BATT TEMP · FAIL FIX · 구동축 · 연기 · 불시착수.
      <b>꼬리로터</b>(SIM · 🛠 흰수리 계통 고장 창): 좌 페달 고정(낮은 피치 — 출력을 올리면 기수 좌) · 우 페달 고정(높은 피치) · T/R CABLE(25~110 KIAS 기수 우 · 25 아래와 125 위는 좌 · 사이는 이어짐 · 기울기 값은 TUNE.trFail 로 고칩니다).
      <b>AFCS</b>: 같은 창의 AFCS 단추로 APM · SEMA · COLL LINK 고장을 넣습니다. 두 APM 이면 FMA 세 칸이 OFF 적색으로 10초 깜빡인 뒤 황색, 한 축 SEMA 둘 · COLL LINK 면 그 칸 SAS 가 적색 → 황색 · 130 KIAS. COLL LINK 는 AP2 를 OFF 했다 ON 하면 풀리고 '지속'은 남습니다.
      <b>전기 버스</b>: 배터리 단독(GEN1 · GEN2 · APU 모두 또는 TRU 둘 고장)이면 DC-DIRECT 만 남고(80% 로 약 50분) DC-ESS · DC-SEC · DC-NON ESS 는 끊깁니다. APU GEN 단독이면 AC · DC NON-ESS 차단(로터 제빙 TEST 만 · 방빙 동시 2분).</li>
  <li><b>교범 보완 C(🎬 시나리오 → 🚨 비상절차 → 🧭 흰수리 시동 · APU · HIT/EPAC · EGPWS · 도어)</b>:
      <b>성능</b> — PERF 의 OEI 상승률은 FLM 4.4.3 그림 1 대로 한 엔진이 더 낼 수 있는 토크(ΔTQ)로 셉니다(18,000 lb 에서 +28% 당 +1,000 fpm · 무게에 반비례 · 위 끝 1,500 · 모자라면 음수).
      Category A 도표는 교범에 없어 표준 프로파일(10 ft 호버 → 40 KIAS → 50 KIAS 로 50 ft)의 이륙 370±50 m · 착륙 440±50 m 와 H-V 회피 영역에 머문 시간을 재 알려 줍니다.
      <b>시동</b> — 모터링 2분 – 5분 – 2분 – 30분 · 1분 미만 모터링이나 시동 중 PCD OFF 도 60초 냉각 · 연속 시동(외기 15°C 이하 4회 · 16°C 이상 2회) 뒤에는 매번 30분 ·
      외기 0°C 이하 무점화(NG 증가 뒤 18초 안 TGT 안 오름)는 PCD OFF → BP ON → VAPOR VENT ON 3초면 풀립니다.
      <b>APU</b> — 배터리 전압(외기 −18°C 미만 24 V · 이상 25 V · 최소 23 V)이 모자라면 느리게 돌고 23 V 아래면 걸립니다. ESU 5%(연료 · 점화) → 60%(시동모터 OFF) → 95%(점화 OFF) ·
      EGT 987°C · 오일 30 psi 이하 · 163°C 초과 · 5% 뒤 8초 안 +70°C 미달 · 40초 안 90% 미달이면 <span style="color:#ffb000">APU FAIL</span> — CONTR OFF 뒤 2분이 지나야 다시 됩니다.
      <b>HIT</b>(지상) — ECS · ENG ANTI ICE · AIR SOUR OFF · NR 100 · 다른 엔진 PCD IDLE · TQ 60% 를 30초 지킨 뒤 CDU System Tests → Engine # 이 끝나면 T45 Margin 이 기록되고
      기준선 ±20 · 최근 10회 평균 ±10 을 넘으면 재수행(3회 → 정비). AIR SOUR ENG · ENG ANTI ICE ON 이 TGT 를 올린 만큼 T45 Margin 이 줄어듭니다(밸브 점검).
      <b>EPAC</b>(공중) — 위 조건이 아니면 Engine # 이 곧바로 Abort · 최대 동력 점검은 다른 엔진을 TRAINING(TRNG)으로 두고 컬렉티브를 올려 NR −2% · TGT 951±5 · NG 멈춤에서 끝 → ETF 가 PIP EPAC 에 들어갑니다.
      <b>EGPWS</b> — 모드 1(SINK RATE · PULL UP) · 3(DON'T SINK) · 5(GLIDE SLOPE) · 6(감도별 고도 호창 — NORM 300 필수 · LOW-SENS 100 · TACTICAL 20) · SENS 단추에 TACTICAL · OBST ONLY ·
      MUTE 2초 누르고 있으면 TAWS INHIBIT · MINS 는 RA · BARO(TEMP COMP)로 'Minimums, minimums'(150 ft 위로 오르면 다시).
      <b>야간 · NVG</b> — WICS LED · CONS LT 5 V · 탐조등 VIS 는 'NVG 벗음 확인' 뒤에만 경고 없이 켜집니다(IR 250 W · 110 KIAS).
      <b>객실 문</b> — CLOSED · OPEN · LOCKED(60 KIAS 이하에서 여닫음 · 열림 60 · 활짝 잠금 140 KIAS 초과는 초과 기록) · 교관 '비행 중 열림' · <span style="color:#ffb000">CABIN DOOR OPEN LH/RH</span> ·
      호이스트 횡 팔은 교범 그림대로 +56.4 in(W/B 횡 CG). 프로파일 판정 · APU 단계 시간 · 밸브 점검 상승 크기 · TACTICAL 감도 · GS 1.3 dot 은 교범에 수치가 없어 이 앱이 정한 값입니다.</li>
  <li><b>교범 보완 Part A(🎬 시나리오 → 🚨 비상절차 → 🛠 흰수리 ADC · MFD/MC · 실속 · 진동 · 윈드실드 · 냉방)</b>:
      <b>ADC · AHRS</b>(FLM 3.8.1 · 7.5 · 7.15 표 11) — 센서마다 '고장'(신호 없음)과 '어긋남'을 넣습니다. 노브 N 이면 부조종사석 PFD 는 1번 · 기장석 PFD 는 2번 센서를 씁니다.
      어긋나면 두 PFD 에 <span style="color:#ffcc00">황색 비교 상자</span>(ALT 60 ft · 8,000 ft 위로 100 ft 까지 · IAS 둘 다 40 kt 이상에서 6 kt · HDG 5° · PIT 5° · ROL 6°) —
      ISI(자세 · 속도 · 고도) · 대기 나침반(기수)과 견주어 맞는 쪽으로 노브를 돌리면 "BOTH on ADC#" 이 뜹니다. 한쪽이 고장이면 흰색 상자 · 그 센서를 쓰는 PFD 에 적색 X.
      ADC 둘 다 고장이면 <span style="color:#ffb000">IAS</span> 주의 · AFCS ALT · IAS 가 풀리고, 노브 BACKUP 이면 "ADC on BU"(AFCS 는 ISI 자료 · MFD 에는 ISI 값이 안 보임) · 130 KIAS · 경사 30°.
      <b>MFD · CDU · MC</b>(3.8.2 · 3.8.3 · 3.12.10) — 한 MFD 는 🧰 계통 창(REV 2초 · 약 8초 자동) · 3개 이상 MFD · 2 CDU 는 MFD/CDU 회로차단기 Out → In(교관이 살아남/안 살아남을 고름) ·
      2 CDU 면 FMS 비행계획 입력 · 수동 무선 조정 · PERF 를 쓸 수 없습니다. MC 1 · 2 고장이면 PFD 의 AFCS 상태 · 자세계 · HSI 기수 창 · EIS TQ(대체 모드 EIS 의 MGB · FUEL P · HYD P · ACCP)에 적색 X,
      CAS 는 화재 경고만 남고 AFCS 상위모드를 걸 수 없습니다 — ISI · 대기 나침반 · 130 KIAS · 경사 30°.
      <b>엔진</b>(3.2.13 · 3.2.14) — 압축기 실속(쾅 소리 · 요 · TGT 오름 · NG/TQ/NP 출렁)은 컬렉티브 감소로 사라지는 것 · PCD IDLE 까지 가야 하는 것 · FLY 로 돌리면 재발해 EMER ENG SHUTDOWN 해야 하는 것 셋 ·
      비정상 엔진 소음(FOD)은 NG 를 따라 높낮이가 바뀌는 고주파 — 컬렉티브 감소 · LAND AS SOON AS PRACTICABLE.
      <b>진동</b> — 메인로터 RTB 수준 1 · 2 · 3(1/R 0.2~0.3 · 0.3~0.4 · 0.4 ips 이상 — PIP MAN VIB RTB 값 · 수준 3 은 PIP EXCEEDANCE) · 조종계통 되먹임 · 걸림 · 뻑뻑 · 헐거움(3.3.4) · 블레이드 실속은 STALL 주의 때 4/rev 떨림.
      <b>윈드실드 · 낙뢰</b> — 윈드실드 파손(3.12.8)은 75 KIAS · 피치 −5° 위(넘으면 한계 기록) · 낙뢰는 번쩍임과 함께 ADC1 · AHRS2 · MFD3 · 1 FADEC 가운데 하나가 잠시 고장 나고, 착륙 뒤 AWL 05-20-01 · 05-50-00 점검 19곳을 체크합니다.
      <b>냉방</b>(5.27 · 3.12.11) — ECS A/C HI · LOW 에서 압축기가 돌면 TQ +0.5% · 연료 약 +5 lb/hr · 증발기 출구 4°C 아래면 멈췄다 8°C 에서 다시 · 냉매 2.0 bar 이하면 멈췄다 2.5 bar 에서 다시.
      냉매가 새거나 압력이 이상하면 냉방장치 주의등 → ECS VENT 또는 OFF · 1 · 2 GEN 주의면 ECS OFF. 창 아래 '조치 확인'에 고장을 넣은 뒤 맞는 조치까지 걸린 초가 남습니다.
      <b>CAS 94</b> — SDS 31-50-04 경고 10 · 주의 68 · 조언 16(HOOK 두 줄은 뺐습니다) · 음성 · 되풀이 · 교범과 SDS 의 다른 점(LOW ALTITUDE "Minimums" · 1 GEN 띄어쓰기 · CABIN DOOR 오타)을 📋 CAS 94 탭에서 봅니다.
      DEV 크기 · 실속 간격 · 소음 높낮이 · 진동 세기 · 냉매 정상 압력 · 냉각 빠르기 · 낙뢰 뒤 일시 고장 시간은 교범에 수치가 없어 시뮬레이터가 정했습니다.</li>
  <li><b>교범 보완 Part B(🎬 시나리오 → 🚨 비상절차 → 🚪 흰수리 착수 뒤 탈출 · 구명보트 · ELT · HEELS)</b>:
      <b>착수 뒤 탈출</b>(FLM 3.13) — 착수 판정이 나면 창이 저절로 열립니다. 부주가 펴져 있으면 객실 문 대신 비상창(손잡이 → 밀기)으로 나갑니다.
      <b>구명보트</b>(5.25) — 끈 묶기 → 꺼내기 → 펼치기(5~10초 · 펼치는 동안 타지 않음) → 타기(10인승 · 15명까지) → 끈 끊기 순서 · 개인 S-ELT 는 A 형상 1 · B 형상 2.
      <b>AD-ELT</b>(5.29) — 5 G 이상 충격 또는 물 3 ft 아래면 저절로 떨어져 송신 · CPI 의 ARM 으로 손으로 펴기 · XMIT · TX TEST · RESET · 배터리 24시간(S-ELT 48시간).
      <b>HEELS</b>(5.30) — ARM 이면 4 G 또는 침수 센서 두 곳이 다 젖을 때 켜집니다(한 곳만은 켜지지 않음) · −15 °C 아래면 5분 예열 · 배터리로 10분 넘게 · 엔진 전원을 잃어도 켜집니다.
      <b>패스트로프 FAD</b>(5.26) — 📋 FAD 탭에서 좌 · 우 설치 · 로프 인원(한쪽 2명 · 557 lb)을 넣으면 W/B 에 들어가고, 한쪽만 쓰면 횡 CG 를 봅니다. 분리는 정한 순서를 지켜야 합니다.
      <b>PA</b>(5.23) — 회로차단기 AMP · CONT · VOL 과 DC NON-ESS 전원이 있어야 소리가 나고 SIREN · TRILL · PLAY 는 한 번 눌러 켜고 다시 눌러 끕니다(하나만). MIC 를 PA 로 두고 PTT 를 누르면 객실 방송 ·
      AUX-REC 를 누른 뒤 4초 안에 말하면 녹음되어 PLAY 로 다시 들립니다. 지상에서 크게 틀면 알림이 뜹니다.
      <b>객실 바닥 · 목차</b>(5.24 · 5장) — 바닥 하중 200 lb/sq.ft · 테이블 6.3 lb · 구급함 2개 · 5장 장비 목차는 A · B 형상에 따라 있는 장비가 다릅니다(AIS · Seaspray 는 A · Osprey · PS-LTE 는 B).
      호이스트 인양 하중 팔은 교범 5.23 6절대로 STA 164.6 · BL +56.4 in 로 고쳤습니다. 하강 속도(ft/min → G) · 가라앉는 빠르기 · HEELS 켜진 시간 · 탈출 인원은 교범에 수치가 없어 시뮬레이터가 정했습니다.</li>
  <li><b>교범 보완 Part C(🎬 시나리오 → 🚨 비상절차 → 🛫 흰수리 시운전 · 저속 속도계 · 환경 · 지상 운용)</b>:
      <b>시운전 점검</b>(FLM 2.3.3 · 2.3.4 · 2.5.2 · 2.8.3 · 7.9) — 지상 아이들(PCD IDLE) NG 약 68%(두 엔진 3% 안) · EOP 23~100 psi · MGB P 6 psi 이상 · HYD 2,700~3,200 psi,
      Runup(PCD FLY) NR · NP 96~104% · TQ 차 5% 안 · LOW ROTOR RPM 점멸 뒤 소등, TRAINING 엔진 NP 약 95% · ENG TRAIN HI · NORM 으로 돌리면 약 15초에 걸쳐 돌아옵니다. AFCS PBIT 는 지상에서 NR 이 오르면 저절로 돕니다.
      칸마다 ✓ · ✗ 로 기대값과 견주고, 최대 동력 점검(EPAC) 단추로 🛩 계통 4 의 점검을 겁니다.
      <b>저속 속도계</b>(4.6.1 · 7.15) — 이륙 때 40 KIAS · 높은 동력 상승 때 50 KIAS 아래에서 PFD 속도가 하향풍으로 흔들리고 20 KIAS 아래는 숫자가 사라집니다. 그 구간에 머물면 PFL 에 APM1 LOCAL FAIL 이 잠깐 뜨고 벗어나면 사라집니다. ISI 는 오를 때 20 kt 에서 켜지고 내릴 때 18 kt 에서 0 이 됩니다.
      <b>4장 목차</b> — 4.1 ~ 4.10 과 시뮬레이터에서 쓰는 곳.
      <b>저온 · 고온 · 해상</b>(2.11 · 2.2 · 1.1.6 · AWL) — 0 °C 이하에서 30분 넘게 멎었던 엔진의 첫 시동은 EOP 가 201 psi 를 넘어도 2분까지 황색으로 두고, 5분 안에 정상 범위로 돌아오지 않으면 알립니다. 배터리 전압 · SATCOM 예열(−20 °C) · HEELS 난방 · 환기구 커버(15 · 40 °C) · 지상 NGR 87% · 해상 비행 요건(구명조끼 · 보트 2척 · ELT)을 봅니다.
      <b>세척 · 건조</b>(AMM 12-20-06) — 세척 · 헹굼 · 건조 가동을 단계마다 시간을 재며 안내합니다(시동기 2분 · 세척 뒤 2시간 안 건조).
      <b>지상 운용</b>(1.6.3 · 1.3.1 · 2.4.1 · 2.7.1 · 1.4.4) — 로터 브레이크는 엔진 정지 뒤 NR 50% 아래가 정상 · 50~70% 는 긴급(그 뒤 비행 불가) · 70% 이상과 엔진이 FLY 로 도는 동안은 금지 · 1차 → 2차 5분 · 그 뒤 15분 간격 · 걸려 있으면 CAS RTR BRK ON.
      후진 지상 활주 · 등이 나온 채 활주(31 cm) · NOSE WHEEL LOCK 이 풀린 채 PCD 를 바꾸면 기록하고, 화물실 결박고리 강도를 방향마다 견줍니다.
      2번 엔진 아이들 NG · PBIT 시간 · 속도 요동 크기 · 저온 EOP 식 · 브레이크 감속은 교범에 수치가 없어 시뮬레이터가 정했습니다. 전 속도 IAS → CAS 표 · 고도계 위치오차 도표 · 함상 고박 절차는 교범 발췌본에 없습니다.</li>
  <li><b>AFCS 축</b>: 시작할 때 ALT 는 꺼져 있습니다. ALT 단독은 Vy 이상에서 피치 축(FMA 오른쪽 칸), Vy−5kt 아래로 내려오면 컬렉티브 축 — 옮겨 갈 때 받는 칸이 깜빡이고 풀림 경보는 울리지 않습니다. CRHT 는 늘 컬렉티브 축이고 바다 물결 · 갑판 가장자리의 전파고도 출렁임은 걸러 씁니다. VRS 에 들면 PFD 에 VORTEX RING · 음성 경고.</li>
  <li><b>CAS 쪽넘김</b>: PFD 메시지가 5줄을 넘으면 소프트키 <b>CAS</b> 가 살아나고, 누르면 <b>CAS UP · CAS DN</b> 으로 쪽을 넘깁니다.</li>
  <li><b>CDU TCAS</b>(홈의 Checklist 자리 · Checklist 는 Aircraft Systems 안으로 옮겼습니다) — KUH-1CG FLM 의 Traffic Settings: XPDR/TCAS MODE(Auto — 지상 · AGL 1,000ft 아래 TA Only, 위 TA/RA · TA Only · ALT Reporting · On · Standby — 뒤 셋은 TCAS 대기) · Altitude Display(Relative · Absolute · Altitude Range Normal · Above · Below · Unrestricted — 범위 밖 비위협 교통은 숨기고 TA · RA 는 늘 시현) · ADS-B(Traffic Display · Motion Vector · VECT Duration) · Transponder(Active XPDR · ADS-B TX · Flight ID · Code) · System Test(8초 시험 그림 뒤 "TCAS two system test passed").</li>
  <li><b>결빙</b>: 🌙 ENV '지면 기온'(METAR · 15 · 5 · 0 · −5 · −15°C)으로 외기를 고릅니다. 외기 5°C 이하에서 구름 속 · 비 · 짙은 안개에 들면 PFD 에 ICE DETECTED — 착빙이 쌓이면 SIM 필요 토크가 늘고(최대 8%), 엔진 방빙(NO1 · NO2 ENG A/I)이 꺼진 엔진은 n ENG ICING · 낼 수 있는 토크가 줄며, 피토 히트 OFF 면 PITOT ICING · 속도계가 굳습니다.</li>
  <li><b>공항 주기 기체</b>: 가까운 공항(12km 안) 활주로 옆 주기장에 S-92 · KA-32 · 흰수리 · Bell 206 · R22 · 팬더 · CN-235 일곱 기종이 차례로(로터 · 프로펠러를 멈춘 채) 서 있습니다(🌙 ENV 에서 끔).</li>
  <li><b>CDU 연료</b>: 연료 흐름 · END 아래에 예비(Return Fuel) 도달 시각 · 그때까지 갈 거리(지상속도) · 바닥까지 시간.</li>
  <li><b>교통 · 착함</b>: 🌙 ENV 의 교통 기종 · 장주비행 몫 · 3D 꼬리표(기종 · 상대고도 · NM) · 장주 위치 보고(무전). 함정 0.5NM · 500ft 안에서는 착함 신호(LSO — 좋음 · ▲▼ · ◀▶ · WAVE OFF · 착함)가 3D 위에 뜹니다.</li>
  <li><b>Cockpit</b>: 팝아웃 창 막대의 − · + 로 크기(50~100%) · 서치라이트가 켜지면 차양 위에 방향 지시기 · ⚙ 설정의 STICK 감도 · 데드존 · EXT 카메라 자리는 기억합니다.</li>
  <li><b>STICK(절차 훈련판)</b>: Cockpit Mode 화면의 STICK 으로 화면 조종간을 띄웁니다. 켜는 동안은 종합판(shinesong)과 똑같은 SIM 비행 모델로 조종합니다(컬렉티브 = 토크 · 사이클릭 = 자세 · 페달 = 요). 끄거나 Cockpit Mode 를 나가면 AFCS 비행으로 돌아갑니다.</li>
  <li><b>교통(🌙 ENV 교통량 1 · 3 · 5대)</b>: 흰수리 · Bell 206 이 번갈아 뜨고, 3D 화면에는 실제 모형(로터가 돌고 선회하면 기운다)으로 보입니다. 셋에 하나는 가까운 공항(15NM 안)에서 <b>장주비행</b>(왼쪽 장주 · 1,000ft AGL · 접지 후 이륙), 나머지는 <b>항로비행</b>(곧게 · 일부는 내 쪽으로 다가와 TCAS 연습). 낮에는 4km 밖이면 점으로, 밤에는 충돌방지등으로 보입니다.</li>
  <li><b>HEELS 등</b>(상부 콘솔 HEELS): OFF 꺼짐 · ON 켜짐 · ARM 이면 배터리가 연결된 채 주 발전기 둘이 모두 끊기거나 NR 84% 미만일 때 켜집니다 — Cockpit 모드에서 좌우 문 기둥(문이 있는 곳)에 녹색 띠로 켜집니다.</li>
  <li><b>Cockpit Mode</b>: 조종석 그림의 화면 · 콘솔 · CDU · <b>컬렉티브</b>(CDU 오른쪽) · <b>사이클릭</b>(좌우)을 누르면 크게 뜹니다(바깥을 누르면 닫힘).
      컬렉티브 — LDG LT(ON/OFF — 접혀 있으면 켜는 대로 펼쳐 전방 30° 를 비추고, 펼쳐 둔 자리는 그대로 켜고 끈다 · EXT 더 앞으로 · RET 접는 쪽으로 · 서치라이트보다 밝고 두 배 멀리) · 상부 콘솔 STOW SEL(3방향 · 놓으면 가운데 — LDG/SRCH 쪽으로 젖히면 그 등을 끄고 원위치로) · SRCH CTR(서치라이트 방향) · COLL TRIM · SRCH LT(누르면 ON/OFF · 위아래 광도) · OEI(한 엔진일 때 HI 2.5분 ↔ LOW 10분).
      사이클릭 — DISENGAG · AP CUT(빨간 단추) · 4-WAY BEEP · 손잡이 앞 PTT · FORCE TRIM RELEASE · G/SPEED.</li>
  <li><b>교신</b>: CDU AUDIO 에서 MIC(COM1 · COM2 · U/VHF)를 고르고 <b>🎙 PTT</b>(또는 사이클릭 · 조이스틱 PTT)를 누르는 동안 송신합니다.
      놓으면 그 주파수의 TWR · GND · APP 또는 Watchman(125.3 · 278.4)이 답하고, 화면에 조종사가 할 말(🎙 PILOT)이 뜹니다.
      관제 목소리 · 콜사인 · 임무(Sea patrol · MEDEVAC · SAR)는 🧰 도구 → ⚙ 설정에서 고릅니다.</li>
</ul>
`;
