'use strict';
// ═══════════════════════════════════════
// 09e-cdu-util.js — CDU Utilities(단위 환산기 · TAS · 일출/일몰 · 밀도고도 · VNAV 등)
//   09b-cdu-screens.js(클로저)에서 떼어 냈다(관리 19 — 그 파일이 195KB 로 커서).
//   09b 보다 먼저 읽힌다 — 09b 가 읽히며 util* 를 액션으로 등록하므로 여기서 window 에 내놓는다.
//   09b 에 기대는 것은 switchMode(window)뿐이고 누를 때(실행 중)만 부른다.
// ═══════════════════════════════════════
(function () {
    let utilTab    = 'MENU'; // 현재 페이지: MENU | DIST | COORD | WEIGHT | PRESS | FUEL | DENSALT
    let utilActive = 'm';    // focused field key for numpad input
    let utilInput  = '';     // numpad buffer
    // 항공유 유종별 밀도(lb/US gal). Jet A를 기본값으로.
    const _FUELS = [
      { name:'Jet A',        d:6.8 },
      { name:'Jet A-1',      d:6.7 },
      { name:'Avgas 100LL',  d:6.0 },
      { name:'Jet B',        d:6.4 },
    ];
    let fuelTypeIdx = 0;              // 현재 유종(_FUELS 인덱스)
    let fuelLbGal   = _FUELS[0].d;    // 현재 밀도(lb/US gal)
    const _UF = {
      m:    { label:'미터',       unit:'m',   neg:false, dec:3 },
      ft:   { label:'피트',       unit:'ft',  neg:false, dec:3 },
      km:   { label:'킬로미터',   unit:'km',  neg:false, dec:4 },
      nm:   { label:'해상마일',   unit:'NM',  neg:false, dec:4 },
      sm:   { label:'법정마일',   unit:'SM',  neg:false, dec:4 },
      dd:   { label:'십진도 DD',  unit:'°',   neg:true,  dec:6 },
      dmd:  { label:'DM 도',      unit:'°',   neg:true,  dec:0 },
      dmm:  { label:'DM 분',      unit:"'",   neg:false, dec:4 },
      dmsd: { label:'DMS 도',     unit:'°',   neg:true,  dec:0 },
      dmsm: { label:'DMS 분',     unit:"'",   neg:false, dec:0 },
      dmss: { label:'DMS 초',     unit:'"',   neg:false, dec:2 },
      // Weight / Mass
      wkg:  { label:'kilograms',        unit:'kg',  neg:false, dec:2 },
      wlb:  { label:'pounds',           unit:'lb',  neg:false, dec:2 },
      wg:   { label:'grams',            unit:'g',   neg:false, dec:0 },
      woz:  { label:'ounce',            unit:'oz',  neg:false, dec:2 },
      wmt:  { label:'metric ton',       unit:'t',   neg:false, dec:4 },
      // Pressure
      phpa: { label:'hectopascal / mbar', unit:'hPa',  neg:false, dec:2 },
      pinhg:{ label:'inch mercury',       unit:'inHg', neg:false, dec:2 },
      pkpa: { label:'kilopascal',         unit:'kPa',  neg:false, dec:2 },
      ppsi: { label:'pounds/sq inch',     unit:'psi',  neg:false, dec:2 },
      pmmhg:{ label:'millimeter mercury', unit:'mmHg', neg:false, dec:2 },
      patm: { label:'atmosphere',         unit:'atm',  neg:false, dec:4 },
      // Fuel
      flb:  { label:'pounds',        unit:'lb',  neg:false, dec:1 },
      fkg:  { label:'kilograms',     unit:'kg',  neg:false, dec:1 },
      fusgal:{ label:'US gallons',   unit:'gal', neg:false, dec:2 },
      fltr: { label:'litres',        unit:'L',   neg:false, dec:2 },
      // Density Altitude
      daIA: { label:'Indicated Alt',    unit:'ft',   neg:true,  dec:0 },
      daAS: { label:'Altimeter Setting',unit:'inHg', neg:false, dec:2 },
      daOAT:{ label:'Outside Air Temp', unit:'°C',   neg:true,  dec:0 },
      daOut:{ label:'Density Altitude', unit:'ft',   neg:true,  dec:0 },
      // VNAV
      vnavAlt:{ label:'타깃 고도',  unit:'ft',  neg:false, dec:0 },
      vnavAng:{ label:'강하/상승 각', unit:'°', neg:true,  dec:1 },
      // Speed
      skt:  { label:'노트',          unit:'kt',   neg:false, dec:2 },
      skmh: { label:'킬로미터/시',   unit:'km/h', neg:false, dec:2 },
      smph: { label:'마일/시',       unit:'mph',  neg:false, dec:2 },
      sms:  { label:'미터/초',       unit:'m/s',  neg:false, dec:3 },
      // Temperature
      tc:   { label:'섭씨',          unit:'°C',   neg:true,  dec:1 },
      tf:   { label:'화씨',          unit:'°F',   neg:true,  dec:1 },
      tk:   { label:'켈빈',          unit:'K',    neg:false, dec:1 },
      // Time / Speed / Distance
      tsdGs:   { label:'지상속도 GS', unit:'kt',  neg:false, dec:0 },
      tsdDist: { label:'거리',        unit:'NM',  neg:false, dec:1 },
      tsdTime: { label:'소요시간',    unit:'min', neg:false, dec:1 },
      // Fuel Endurance
      feQty:  { label:'잔여 연료',      unit:'lb',    neg:false, dec:0 },
      feFlow: { label:'연료 소모율',    unit:'lb/hr', neg:false, dec:0 },
      feGs:   { label:'지상속도 GS',    unit:'kt',    neg:false, dec:0 },
      feRsv:  { label:'예비연료(시간)', unit:'min',   neg:false, dec:0 },
      feEnd:  { label:'총 잔여시간',    unit:'min',   neg:false, dec:0 },
      feUse:  { label:'예비 제외 가용', unit:'min',   neg:false, dec:0 },
      feRange:{ label:'항속거리',       unit:'NM',    neg:false, dec:0 },
      // Wind Component
      wcCrs:  { label:'코스/활주로 방향', unit:'°',  neg:false, dec:0 },
      wcDir:  { label:'풍향 (from)',      unit:'°',  neg:false, dec:0 },
      wcSpd:  { label:'풍속',             unit:'kt', neg:false, dec:0 },
      wcHead: { label:'정풍(+) / 배풍(−)', unit:'kt', neg:true, dec:1 },
      wcCross:{ label:'측풍 (+우 / −좌)',  unit:'kt', neg:true, dec:1 },
      wcAng:  { label:'상대각',           unit:'°',  neg:true,  dec:0 },
      // True ↔ Magnetic
      mvTrue: { label:'진방위 TRUE',       unit:'°', neg:false, dec:0 },
      mvVar:  { label:'자기편차 (E+ / W−)', unit:'°', neg:true,  dec:1 },
      mvMag:  { label:'자방위 MAG',        unit:'°', neg:false, dec:0 },
      // Sunrise / Sunset
      sunLat: { label:'위도',  unit:'°', neg:true, dec:4 },
      sunLon: { label:'경도',  unit:'°', neg:true, dec:4 },
      // True ↔ Indicated Airspeed
      tasPA:  { label:'기압고도 PA',      unit:'ft', neg:true,  dec:0 },
      tasOAT: { label:'외기온도 OAT',     unit:'°C', neg:true,  dec:0 },
      tasIAS: { label:'지시대기속도 IAS', unit:'kt', neg:false, dec:1 },
      tasTAS: { label:'진대기속도 TAS',   unit:'kt', neg:false, dec:1 },
    };
    const _UV = { m:0, ft:0, km:0, nm:0, sm:0, dd:0, dmd:0, dmm:0, dmsd:0, dmsm:0, dmss:0,
      wkg:0, wlb:0, wg:0, woz:0, wmt:0,
      phpa:1013.25, pinhg:29.92, pkpa:101.325, ppsi:14.696, pmmhg:760.0, patm:1,
      flb:0, fkg:0, fusgal:0, fltr:0,
      daIA:0, daAS:29.92, daOAT:15, daOut:0,
      vnavAlt:0, vnavAng:-3,
      skt:0, skmh:0, smph:0, sms:0,
      tc:15, tf:59, tk:288.2,
      tsdGs:80, tsdDist:0, tsdTime:0,
      feQty:0, feFlow:600, feGs:80, feRsv:20, feEnd:0, feUse:0, feRange:0,
      wcCrs:0, wcDir:0, wcSpd:0, wcHead:0, wcCross:0, wcAng:0,
      mvTrue:0, mvVar:-8, mvMag:8,
      sunLat:37.5665, sunLon:126.9780,
      tasPA:0, tasOAT:15, tasIAS:100, tasTAS:100 };

    // ── Utilities: Unit Converter (numpad-driven) ────────────────────────────

    // 페이지 정의 (메뉴에서 선택)
    const _UPAGES = {
      DIST:    { title:'Length / Distance', fields:['m','ft','km','nm','sm'] },
      SPEED:   { title:'Speed', fields:['skt','skmh','smph','sms'] },
      TEMP:    { title:'Temperature', fields:['tc','tf','tk'] },
      TSD:     { title:'Time / Speed / Distance', fields:['tsdGs','tsdDist','tsdTime'] },
      FUELEND: { title:'Fuel Endurance', inputs:['feQty','feFlow','feGs','feRsv'], answers:['feEnd','feUse','feRange'] },
      WIND:    { title:'Wind Component', inputs:['wcCrs','wcDir','wcSpd'], answers:['wcHead','wcCross','wcAng'] },
      SUN:     { title:'Sunrise / Sunset', sun:true },
      MAGVAR:  { title:'True ↔ Magnetic', fields:['mvTrue','mvVar','mvMag'] },
      COORD:   { title:'GPS Coordinates', coord:true },
      WEIGHT:  { title:'Weight / Mass', fields:['wkg','wlb','wg','woz','wmt'] },
      PRESS:   { title:'Pressure', fields:['phpa','pinhg','pkpa','ppsi','pmmhg','patm'] },
      FUEL:    { title:'Fuel Conversion', fields:['flb','fkg','fusgal','fltr'], fuel:true },
      DENSALT: { title:'Density Altitude', densalt:true },
      TAS:     { title:'True / Indicated Airspeed', fields:['tasPA','tasOAT','tasIAS','tasTAS'], tas:true },
      VNAV:    { title:'VNAV', fields:['vnavAlt','vnavAng'], vnav:true },
    };
    const _UMENU = [
      { id:'DIST',    name:'Length / Distance', sub:'m · ft · km · NM · SM' },
      { id:'SPEED',   name:'Speed',             sub:'kt · km/h · mph · m/s' },
      { id:'TEMP',    name:'Temperature',       sub:'°C · °F · K' },
      { id:'TSD',     name:'Time / Speed / Distance', sub:'GS · 거리 ↔ 소요시간' },
      { id:'FUELEND', name:'Fuel Endurance',    sub:'잔여연료 · 소모율 → 잔여시간 · 항속거리' },
      { id:'WIND',    name:'Wind Component',    sub:'코스 · 풍향풍속 → 정풍 · 측풍' },
      { id:'SUN',     name:'Sunrise / Sunset',  sub:'일출 · 일몰 · 시민박명' },
      { id:'MAGVAR',  name:'True ↔ Magnetic',   sub:'진방위 ↔ 자방위 (자기편차)' },
      { id:'COORD',   name:'GPS Coordinates',   sub:'DD · DM · DMS' },
      { id:'WEIGHT',  name:'Weight / Mass',     sub:'kg · lb · g · oz · ton' },
      { id:'PRESS',   name:'Pressure',          sub:'inHg · hPa · kPa · psi · mmHg · atm' },
      { id:'FUEL',    name:'Fuel Conversion',   sub:'gal · L · lb · kg' },
      { id:'DENSALT', name:'Density Altitude',  sub:'IA · Alt setting · OAT → DA' },
      { id:'TAS',     name:'True / Indicated Airspeed', sub:'PA · OAT → IAS ↔ TAS' },
      { id:'SETUP',   name:'Setup — Avionics Settings', sub:'System · COM Channel Spacing (25 · 8.33 kHz)' },
    ];

    function utilOpen(id) {
      if (id === 'SETTINGS') { switchMode('SETTINGS'); return; }
      if (id === 'SETUP') { switchMode('AVSET'); return; }   // FLM 7.15 — Utilities > Setup > Avionics Settings(09b)
      utilTab   = id;
      utilInput = '';
      if (id !== 'MENU') {
        const p = _UPAGES[id];
        utilActive = p.coord ? 'dd' : p.densalt ? 'daIA' : p.sun ? 'sunLat'
                   : (p.inputs ? p.inputs[0] : p.fields[0]);
      }
      switchMode('UTIL');
    }

    // 기압고도(ft)에서의 정압(hPa) — ISA 대류권 식
    function _tasPressHpa(ft) {
      return 1013.25 * Math.pow(1 - 6.87535e-6 * clamp(ft, -2000, 36089), 5.2558797);
    }
    // TAS / IAS 배율 = √(ρ0/ρ)
    function _tasRatio() {
      const T = _UV.tasOAT + 273.15;
      if (T <= 0) return 1;
      const rho = _tasPressHpa(_UV.tasPA) * 100 / (287.05287 * T);
      return rho > 0 ? Math.sqrt(1.225 / rho) : 1;
    }
    // 근거가 되는 값들을 같이 보여 준다 — 숫자 하나만 던지면 검산할 수가 없다
    function _tasNoteHtml() {
      const isa  = 15 - 1.98 * (_UV.tasPA / 1000);
      const dev  = _UV.tasOAT - isa;
      const da   = Math.round((_UV.tasPA + 120 * dev) / 10) * 10;
      const r    = _tasRatio();
      // 계산기 안에서 검산이 되도록 근거를 한 줄로 붙인다 — 화면을 길게 쓰면
      // 숫자판이 밀려 내려가므로 두 줄 안에 담는다.
      const line = (k, v) => `<span style="color:#556;">${k}</span> ` +
        `<span style="color:#8fb8bf;">${v}</span>`;
      return `<div style="font-size:9px;line-height:1.7;font-family:-apple-system,BlinkMacSystemFont,` +
        `Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;border-top:1px solid #1a2a30;` +
        `margin-top:8px;padding-top:5px;">` +
        `<div>` + line('ISA', isa.toFixed(1) + '°C · ' + (dev >= 0 ? '+' : '') + dev.toFixed(1) + '°C') +
        ` &nbsp;·&nbsp; ` + line('밀도고도', da.toLocaleString() + ' ft') +
        ` &nbsp;·&nbsp; ` + line('배율', '×' + r.toFixed(4)) + `</div>` +
        `<div style="color:#445;">밀도비 환산 (TAS = IAS × √(ρ₀/ρ)) · 압축성 보정 없음</div>` +
        `</div>`;
    }
    // 지금 비행 상태를 그대로 넣는다
    function utilTasHere() {
      try {
        _UV.tasPA  = Math.round(S.alt);
        _UV.tasOAT = Math.round(_oatSurfaceC - 1.98 * S.alt / 1000);
        _UV.tasIAS = +S.spd.toFixed(1);
        _utilConvert('tasIAS', _UV.tasIAS);
      } catch (e) { _swallow(e); }
      utilInput = '';
      switchMode('UTIL');
    }

    function utilFocus(fld) {
      utilActive = fld;
      utilInput  = '';
      switchMode('UTIL');
    }

    // ── Sunrise/Sunset: 현재 위치 채우기 + 결과 렌더 ──
    function utilSunHere() {
      try { _UV.sunLat = +S.lat.toFixed(4); _UV.sunLon = +S.lon.toFixed(4); } catch(e) { _swallow(e); }
      utilInput = '';
      switchMode('UTIL');
    }
    function _sunReadoutHtml() {
      let t = null;
      try { t = _sunTimes(_UV.sunLat, _UV.sunLon, new Date()); } catch(e) { _swallow(e); }
      if (!t) return `<div style="color:#e8a;font-size:11px;padding:8px 4px;">계산할 수 없습니다.</div>`;
      const hm = d => d ? String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0') : '--:--';
      const R = (l, v, c) => `<div style="display:flex;justify-content:space-between;padding:4px 6px;border-bottom:1px solid #12212c;">` +
        `<span style="color:#6a8494;font-size:10px;">${l}</span>` +
        `<span style="color:${c||'#dfeaf2'};font-size:13px;font-weight:bold;">${v}</span></div>`;
      let dayTxt = '--';
      if (t.rise && t.set) {
        const mins = Math.round((t.set - t.rise) / 60000);
        dayTxt = Math.floor(mins/60) + 'h ' + String(mins%60).padStart(2,'0') + 'm';
      }
      const today = new Date();
      const dstr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
      return `<div style="border:1px solid #223a4a;border-radius:6px;background:#08131c;padding:2px 6px;">` +
        R('날짜 (현지)', dstr, '#00e5ff') +
        R('시민박명 시작', hm(t.dawn), '#ffd54f') +
        R('일출', hm(t.rise), '#ffb74d') +
        R('일몰', hm(t.set), '#ff8a65') +
        R('시민박명 종료', hm(t.dusk), '#ba9bff') +
        R('주간 길이', dayTxt) +
        `</div>` +
        `<div style="color:#4a6274;font-size:9px;margin-top:5px;line-height:1.4;">※ 기기 현지시각 기준 · 오차 약 ±2분<br>야간비행 판단은 박명 시각을 기준으로 하십시오.</div>`;
    }

    function utilFuelDensity() {
      fuelTypeIdx = (fuelTypeIdx + 1) % _FUELS.length;   // 유종 순환
      fuelLbGal   = _FUELS[fuelTypeIdx].d;
      _utilConvert('flb', _UV.flb);      // 현재 값 기준 재환산
      switchMode('UTIL');
    }

    function utilNumKey(k) {
      const cfg = _UF[utilActive];
      if (!cfg) return;
      if (k === 'CLR') {
        utilInput = utilInput.slice(0, -1);
      } else if (k === 'ENT') {
        const v = parseFloat(utilInput);
        if (!isNaN(v)) { _UV[utilActive] = v; _utilConvert(utilActive, v); }
        utilInput = '';
        switchMode('UTIL');
        return;
      } else if (k === '±') {
        if (!cfg.neg) return;
        utilInput = utilInput.startsWith('-') ? utilInput.slice(1) : (utilInput ? '-' + utilInput : '-');
      } else if (k === '.') {
        if (!utilInput.includes('.')) utilInput += '.';
      } else {
        if (utilInput.length < 12) utilInput += k;
      }
      const disp = document.getElementById('unp-disp');
      if (disp) disp.textContent = utilInput || _UV[utilActive].toFixed(cfg.dec);
    }

    function _utilConvert(src, v) {
      _UV[src] = v;
      // ── Length / Distance (base 미터) — m·ft·km·nm·sm 상호 변환 ──
      if (['m','ft','km','nm','sm'].includes(src)) {
        const meters = src==='m'?v : src==='ft'?v*FT2M : src==='km'?v*1000 : src==='nm'?v*NM2M : v*1609.344;
        _UV.m  = +meters.toFixed(3);        _UV.ft = +(meters/FT2M).toFixed(3);
        _UV.km = +(meters/1000).toFixed(4); _UV.nm = +(meters/NM2M).toFixed(4);
        _UV.sm = +(meters/1609.344).toFixed(4);
      }
      else if (src === 'dd') { _utilDDtoAll(v); }
      else if (src === 'dmd' || src === 'dmm') {
        const sgn = _UV.dmd < 0 ? -1 : 1;
        _utilDDtoAll(sgn * (Math.abs(_UV.dmd) + _UV.dmm / 60));
      }
      // ── Weight (base kg) ──
      else if (['wkg','wlb','wg','woz','wmt'].includes(src)) {
        const kg = src==='wkg'?v : src==='wlb'?v/2.20462 : src==='wg'?v/1000 : src==='woz'?v/35.27396 : v*1000;
        _UV.wkg=+kg.toFixed(2); _UV.wlb=+(kg*2.20462).toFixed(2); _UV.wg=+(kg*1000).toFixed(0);
        _UV.woz=+(kg*35.27396).toFixed(2); _UV.wmt=+(kg/1000).toFixed(4);
      }
      // ── Pressure (base hPa) ──
      else if (['phpa','pinhg','pkpa','ppsi','pmmhg','patm'].includes(src)) {
        const h = src==='phpa'?v : src==='pinhg'?v*33.8639 : src==='pkpa'?v*10 : src==='ppsi'?v*68.9476 : src==='pmmhg'?v/0.7500617 : v*1013.25;
        _UV.phpa=+h.toFixed(2); _UV.pinhg=+(h/33.8639).toFixed(2); _UV.pkpa=+(h/10).toFixed(2);
        _UV.ppsi=+(h/68.9476).toFixed(2); _UV.pmmhg=+(h*0.7500617).toFixed(2); _UV.patm=+(h/1013.25).toFixed(4);
      }
      // ── Fuel (base lb, 밀도 fuelLbGal) ──
      else if (['flb','fkg','fusgal','fltr'].includes(src)) {
        const d = fuelLbGal;
        const lb = src==='flb'?v : src==='fkg'?v*2.20462 : src==='fusgal'?v*d : (v/3.785412)*d;
        _UV.flb=+lb.toFixed(1); _UV.fkg=+(lb/2.20462).toFixed(1);
        _UV.fusgal=+(lb/d).toFixed(2); _UV.fltr=+(lb/d*3.785412).toFixed(2);
      }
      // ── Density Altitude (계산) ──
      else if (['daIA','daAS','daOAT'].includes(src)) {
        const pa  = _UV.daIA + (29.92 - _UV.daAS) * 1000;
        const isa = 15 - 1.98 * (pa / 1000);
        _UV.daOut = Math.round((pa + 120 * (_UV.daOAT - isa)) / 10) * 10;
      }
      // ── True ↔ Indicated Airspeed ──
      // 기압고도·외기온도로 공기밀도를 구해 밀도비로 환산한다(E6B·비행컴퓨터와 같은 방식).
      //   TAS = IAS × √(ρ0/ρ)
      // 압축성 보정은 넣지 않았다. 200kt 아래에서는 0.1% 수준이라 눈금에 안 보이고,
      // 넣으면 조종사가 원판 계산기로 검산한 값과 오히려 어긋난다.
      // IAS 를 넣으면 TAS 가, TAS 를 넣으면 IAS 가 나온다. PA·OAT 를 바꾸면
      // 지금 들어 있는 IAS 기준으로 TAS 를 다시 잡는다.
      else if (['tasPA','tasOAT','tasIAS','tasTAS'].includes(src)) {
        const r = _tasRatio();
        if (src === 'tasTAS') _UV.tasIAS = +(_UV.tasTAS / r).toFixed(1);
        else                  _UV.tasTAS = +(_UV.tasIAS * r).toFixed(1);
      }
      // ── Speed (base m/s) ──
      else if (['skt','skmh','smph','sms'].includes(src)) {
        const ms = src==='sms'?v : src==='skt'?v/1.94384 : src==='skmh'?v/3.6 : v/2.23694;
        _UV.sms=+ms.toFixed(3);          _UV.skt=+(ms*1.94384).toFixed(2);
        _UV.skmh=+(ms*3.6).toFixed(2);   _UV.smph=+(ms*2.23694).toFixed(2);
      }
      // ── Temperature (base °C) ──
      else if (['tc','tf','tk'].includes(src)) {
        const c = src==='tc'?v : src==='tf'?(v-32)*5/9 : v-273.15;
        _UV.tc=+c.toFixed(1); _UV.tf=+(c*9/5+32).toFixed(1); _UV.tk=+(c+273.15).toFixed(1);
      }
      // ── Time / Speed / Distance ──
      // GS·거리를 넣으면 시간이, 시간을 넣으면 거리가 계산된다
      else if (['tsdGs','tsdDist','tsdTime'].includes(src)) {
        if (src === 'tsdTime') {
          _UV.tsdDist = +(_UV.tsdGs * _UV.tsdTime / 60).toFixed(1);
        } else {
          _UV.tsdTime = _UV.tsdGs > 0 ? +(_UV.tsdDist / _UV.tsdGs * 60).toFixed(1) : 0;
        }
      }
      // ── Fuel Endurance (잔여연료·소모율 → 잔여시간·항속거리) ──
      else if (['feQty','feFlow','feGs','feRsv'].includes(src)) {
        const total = _UV.feFlow > 0 ? _UV.feQty / _UV.feFlow * 60 : 0;   // 총 잔여시간(min)
        const use   = Math.max(0, total - _UV.feRsv);                      // 예비 제외 가용(min)
        _UV.feEnd   = Math.round(total);
        _UV.feUse   = Math.round(use);
        _UV.feRange = Math.round(use / 60 * _UV.feGs);
      }
      // ── Wind Component (코스·풍향풍속 → 정풍/배풍·측풍) ──
      else if (['wcCrs','wcDir','wcSpd'].includes(src)) {
        const a = ((_UV.wcDir - _UV.wcCrs + 540) % 360) - 180;   // -180~+180
        _UV.wcAng   = Math.round(a);
        _UV.wcHead  = +(_UV.wcSpd * Math.cos(a * D2R)).toFixed(1);
        _UV.wcCross = +(_UV.wcSpd * Math.sin(a * D2R)).toFixed(1);
      }
      // ── True ↔ Magnetic (편차 East +, West −) ──
      else if (['mvTrue','mvVar','mvMag'].includes(src)) {
        const norm = d => normA(Math.round(d));
        if (src === 'mvMag') _UV.mvTrue = norm(_UV.mvMag + _UV.mvVar);
        else                 _UV.mvMag  = norm(_UV.mvTrue - _UV.mvVar);
      }
      // ── Sunrise/Sunset: 입력만 저장(표시는 _sunReadoutHtml에서 계산) ──
      else if (src === 'sunLat' || src === 'sunLon') { /* no-op */ }
      // ── VNAV (타깃 고도·각도 입력 → 전역 상태 동기화, T-CUT 연동) ──
      else if (src === 'vnavAlt' || src === 'vnavAng') {
        try { vnavTgtAlt = _UV.vnavAlt; vnavAngle = _UV.vnavAng; vnavActive = true; } catch(e) { _swallow(e); }
        try { updateTerrainCut(); } catch(e) { _swallow(e); }
      }
      else {
        const sgn = _UV.dmsd < 0 ? -1 : 1;
        _utilDDtoAll(sgn * (Math.abs(_UV.dmsd) + _UV.dmsm / 60 + _UV.dmss / 3600));
      }
    }

    function _utilDDtoAll(dd) {
      _UV.dd = +dd.toFixed(6);
      const abs = Math.abs(dd), sgn = dd < 0 ? -1 : 1;
      const dInt = Math.floor(abs);
      const mTot = (abs - dInt) * 60;
      const mInt = Math.floor(mTot);
      const sec  = (mTot - mInt) * 60;
      _UV.dmd  = sgn * dInt;  _UV.dmm  = +mTot.toFixed(4);
      _UV.dmsd = sgn * dInt;  _UV.dmsm = mInt;  _UV.dmss = +sec.toFixed(2);
    }

    function renderUtilScreen(container, footer, title) {

      // ── 메뉴 목록 ──
      if (utilTab === 'MENU') {
        title.innerText = 'Utilities — Menu';
        container.innerHTML = appHookPipe('utilMenu', '') +   // 실기 Utilities 14(09n-cdu-util2.js)
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 6px;">기능을 선택하세요</div>` +
          _UMENU.map(it =>
            `<div data-act="utilOpen" data-arg='["${it.id}"]' style="display:flex;align-items:center;justify-content:space-between;` +
              `padding:10px 10px;margin-bottom:5px;border:1px solid #1e3a4a;border-radius:5px;background:#0a1620;cursor:pointer;">` +
              `<div><div style="color:#00cfff;font-size:12px;font-weight:bold;">${it.name}</div>` +
              `<div style="color:#567;font-size:9px;margin-top:1px;">${it.sub}</div></div>` +
              `<div style="color:#0090b0;font-size:14px;">›</div></div>`
          ).join('');
        footer.innerHTML = cduFooter("switchMode('HOME')");
        return;
      }

      const page = _UPAGES[utilTab];
      title.innerText = 'Utilities — ' + page.title;

      // 목록으로 돌아가기 버튼
      const backToMenu = `<div data-act="utilOpen" data-arg='["MENU"]' style="display:inline-flex;align-items:center;gap:4px;` +
        `padding:5px 10px;margin-bottom:7px;border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;color:#00cfff;` +
        `font-size:10px;font-weight:bold;cursor:pointer;">☰ 목록</div>`;

      // Tappable field row
      const ROW = (fld, answer) => {
        const c = _UF[fld], isAct = !answer && utilActive === fld;
        const val = (isAct && utilInput) ? utilInput : _UV[fld].toFixed(c.dec);
        const bg = answer ? '#0d2230' : (isAct ? '#001e28' : 'transparent');
        const bd = answer ? '#00cfff' : (isAct ? '#00e5ff' : '#1a1a1a');
        const vc = answer ? '#00e5ff' : (isAct ? '#00e5ff' : '#aaa');
        const click = answer ? '' : `data-act="utilFocus" data-arg='["${fld}"]'`;
        return `<div ${click} style="` +
          `display:flex;align-items:center;justify-content:space-between;` +
          `padding:7px 8px;border-radius:4px;cursor:${answer?'default':'pointer'};margin-bottom:3px;` +
          `background:${bg};border:1px solid ${bd};">` +
          `<span style="color:${answer?'#8fb8bf':'#666'};font-size:9px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;letter-spacing:0.5px;">${c.label}</span>` +
          `<span style="color:${vc};font-size:14px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;letter-spacing:1px;">` +
            `${val}<span style="color:#446;font-size:10px;margin-left:3px;">${c.unit}</span>` +
          `</span></div>`;
      };

      let fieldsHtml = '';
      if (page.coord) {
        fieldsHtml =
          `<div style="color:#333;font-size:8px;letter-spacing:1px;margin:2px 0 3px;">── DD ──────────────────</div>` +
          ROW('dd') +
          `<div style="color:#333;font-size:8px;letter-spacing:1px;margin:4px 0 3px;">── DM ──────────────────</div>` +
          ROW('dmd') + ROW('dmm') +
          `<div style="color:#333;font-size:8px;letter-spacing:1px;margin:4px 0 3px;">── DMS ─────────────────</div>` +
          ROW('dmsd') + ROW('dmsm') + ROW('dmss');
      } else if (page.densalt) {
        fieldsHtml =
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 4px;">INPUT (값 입력 후 ENT)</div>` +
          ROW('daIA') + ROW('daAS') + ROW('daOAT') +
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:8px 0 4px;">ANSWER</div>` +
          ROW('daOut', true);
      } else if (page.vnav) {
        fieldsHtml =
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 4px;">INPUT (값 입력 후 ENT)</div>` +
          ROW('vnavAlt') + ROW('vnavAng') +
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:8px 0 4px;">VNAV (실시간)</div>` +
          `<div id="vnav-readout">${_vnavReadoutHtml()}</div>`;
      } else if (page.sun) {
        fieldsHtml =
          `<div data-act="utilSunHere" style="display:inline-flex;align-items:center;gap:4px;` +
            `padding:5px 10px;margin-bottom:7px;border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;` +
            `color:#00cfff;font-size:10px;font-weight:bold;cursor:pointer;">📍 현재 위치 사용</div>` +
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 4px;">POSITION (값 입력 후 ENT)</div>` +
          ROW('sunLat') + ROW('sunLon') +
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:8px 0 4px;">SUN (오늘)</div>` +
          _sunReadoutHtml();
      } else if (page.tas) {
        fieldsHtml =
          `<div data-act="utilTasHere" style="display:inline-flex;align-items:center;gap:4px;` +
            `padding:5px 10px;margin-bottom:7px;border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;` +
            `color:#00cfff;font-size:10px;font-weight:bold;cursor:pointer;">✈ 현재 비행상태 사용</div>` +
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 4px;">CONDITION (값 입력 후 ENT)</div>` +
          ROW('tasPA') + ROW('tasOAT') +
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:8px 0 4px;">SPEED (어느 쪽이든 넣으면 나머지가 나온다)</div>` +
          ROW('tasIAS') + ROW('tasTAS') +
          _tasNoteHtml();
      } else if (page.inputs) {
        // 입력 → 계산 결과(ANSWER) 형태의 범용 페이지
        fieldsHtml =
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 4px;">INPUT (값 입력 후 ENT)</div>` +
          page.inputs.map(f => ROW(f)).join('') +
          `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:8px 0 4px;">ANSWER</div>` +
          page.answers.map(f => ROW(f, true)).join('');
      } else if (page.fuel) {
        fieldsHtml =
          `<div data-act="utilFuelDensity" style="display:flex;align-items:center;justify-content:space-between;` +
            `padding:6px 8px;margin-bottom:6px;border:1px solid #2a4a6a;border-radius:4px;background:#0a1420;cursor:pointer;">` +
            `<span style="color:#88aacc;font-size:9px;">Fuel Type</span>` +
            `<span style="color:#8ac6ff;font-size:12px;font-weight:bold;">${_FUELS[fuelTypeIdx].name} · ${fuelLbGal.toFixed(1)} lb/gal ⟳</span></div>` +
          page.fields.map(f => ROW(f)).join('');
      } else {
        fieldsHtml = page.fields.map(f => ROW(f)).join('');
      }

      // Numpad
      const cfg = _UF[utilActive];
      const dispVal = utilInput || (cfg ? _UV[utilActive].toFixed(cfg.dec) : '0');
      // 주파수 입력창과 동일한 둥근(원형) 버튼 스타일 — 절반 크기(36px)로 축소
      const CB = `display:flex;align-items:center;justify-content:center;width:36px;height:36px;` +
        `background:radial-gradient(circle at 30% 30%, #444, #111);border:0.7px solid #555;border-radius:50%;` +
        `box-shadow:0 2px 4px rgba(0,0,0,0.55);cursor:pointer;user-select:none;` +
        `font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;color:#00e5ff;font-size:14px;`;
      // CLR/ENT는 키패드 우측에 세로 배치 → 높이 축소(한 화면에 들어오도록)
      const PBc = `display:flex;align-items:center;justify-content:center;flex:1;border-radius:12px;cursor:pointer;user-select:none;` +
        `font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;font-weight:bold;font-size:13px;`;
      const numpadHtml =
        `<div style="background:#050f14;border:1px solid #1a1a1a;border-radius:9px;padding:7px;margin-top:6px;">` +
          `<div id="unp-disp" style="background:#000;border:1.5px solid #333;border-radius:7px;` +
            `color:#00e5ff;font-size:17px;text-align:right;padding:4px 10px;margin-bottom:6px;` +
            `font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,sans-serif;min-height:26px;display:flex;align-items:center;justify-content:flex-end;` +
            `letter-spacing:1px;">${dispVal}</div>` +
          `<div style="display:flex;gap:6px;justify-content:center;align-items:stretch;">` +
            `<div style="display:grid;grid-template-columns:repeat(3,36px);gap:6px;">` +
              ['7','8','9','4','5','6','1','2','3'].map(n =>
                `<div style="${CB}" data-act="utilNumKey" data-arg='["${n}"]'>${n}</div>`
              ).join('') +
              `<div style="${CB}color:#aaa;" data-act="utilNumKey" data-arg='["±"]'>±</div>` +
              `<div style="${CB}" data-act="utilNumKey" data-arg='["0"]'>0</div>` +
              `<div style="${CB}color:#aaa;" data-act="utilNumKey" data-arg='["."]'>.</div>` +
            `</div>` +
            `<div style="display:flex;flex-direction:column;gap:6px;width:54px;">` +
              `<div style="${PBc}background:#2a0e0e;color:#ff6666;border:1px solid #663333;" data-act="utilNumKey" data-arg='["CLR"]'>CLR</div>` +
              `<div style="${PBc}background:#00252e;color:#00e5ff;border:1px solid #00e5ff;" data-act="utilNumKey" data-arg='["ENT"]'>ENT</div>` +
            `</div>` +
          `</div>` +
        `</div>`;

      // VNAV는 독립 기능이라 상단 '목록' 버튼 없이 표시하고, Back은 HOME으로
      container.innerHTML = (page.vnav ? '' : backToMenu) + fieldsHtml + numpadHtml;

      footer.innerHTML = cduFooter(page.vnav ? "switchMode('HOME')" : "utilOpen('MENU')");
    }

    Object.assign(window, { utilOpen, utilTasHere, utilFocus, utilSunHere, utilFuelDensity, utilNumKey, renderUtilScreen });
    // 지금 Utilities 쪽 — 밖에서 '현재 값'을 읽으므로 접근자로(스냅샷이면 갱신이 안 됨)
    Object.defineProperty(window, 'utilTab', { get: () => utilTab, configurable: true });
})();
