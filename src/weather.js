// 오늘의 체감온도. 활동 시간(8시~21시)의 체감온도를 날짜별로 평균한다
// 1순위 Open-Meteo, 안 되면 MET Norway 예보에 기상청 체감온도 식을 적용한다
const Weather = (() => {
  const CITIES = {seoul:['서울',37.57,126.98],incheon:['인천',37.46,126.71],suwon:['수원',37.26,127.03],seongnam:['성남',37.42,127.13],goyang:['고양',37.66,126.83],chuncheon:['춘천',37.88,127.73],gangneung:['강릉',37.75,128.88],cheongju:['청주',36.64,127.49],sejong:['세종',36.48,127.29],daejeon:['대전',36.35,127.38],jeonju:['전주',35.82,127.15],gwangju:['광주',35.16,126.85],daegu:['대구',35.87,128.60],pohang:['포항',36.02,129.34],ulsan:['울산',35.54,129.31],busan:['부산',35.18,129.08],changwon:['창원',35.23,128.68],jeju:['제주',33.50,126.53]};
  const FROM = 8, TO = 21;
  const url = p => `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=apparent_temperature&hourly=apparent_temperature,precipitation_probability&timezone=auto&forecast_days=7`;
  const num = v => typeof v === 'number' && isFinite(v);
  function parse(j) {
    const h = j && j.hourly, days = {};
    if (!h || !Array.isArray(h.time) || !Array.isArray(h.apparent_temperature)) throw Error('형식');
    h.time.forEach((t, i) => {
      const m = /^(\d{4}-\d{2}-\d{2})T(\d{2})/.exec(t), v = h.apparent_temperature[i]; if (!m || !num(v)) return;
      const hr = +m[2]; if (hr < FROM || hr > TO) return;
      const d = days[m[1]] ||= {s:0, n:0, min:99, max:-99, pop:null}, p = h.precipitation_probability?.[i];
      d.s += v; d.n++; d.min = Math.min(d.min, v); d.max = Math.max(d.max, v); if (num(p)) d.pop = Math.max(d.pop ?? 0, p);
    });
    for (const k in days) { const d = days[k]; if (d.n < 8) { delete days[k]; continue; } days[k] = {from:null, mean:Math.round(d.s/d.n), min:Math.round(d.min), max:Math.round(d.max), pop:d.pop}; }
    const now = j.current?.apparent_temperature;
    return {src:'om', days, now:num(now) ? Math.round(now) : null};
  }
  // 기상청 체감온도: 여름철(5~9월)은 기온과 습구온도, 겨울철(10~4월)은 10도 이하이고 바람이 초속 1.3m 이상일 때 기온과 바람
  function feels(t, rh, ws, month) {
    if (month >= 5 && month <= 9 && num(rh)) {
      const w = t*Math.atan(.151977*Math.sqrt(rh+8.313659)) + Math.atan(t+rh) - Math.atan(rh-1.67633) + .00391838*rh**1.5*Math.atan(.023101*rh) - 4.686035;
      return -.2442 + .55399*w + .45535*t - .0022*w*w + .00278*w*t + 3;
    }
    if (t <= 10 && num(ws) && ws >= 1.3) { const v = (ws*3.6)**.16; return 13.12 + .6215*t - 11.37*v + .3965*v*t; }
    return t;
  }
  const pad = n => String(n).padStart(2,'0'), key = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  // 예보가 지금부터 시작하므로 오늘은 남은 시간만 평균하고, 시작 시각을 from에 남긴다
  function parseMet(j, at = new Date()) {
    const ts = j?.properties?.timeseries, sum = {}, days = {}; let now = null;
    if (!Array.isArray(ts)) throw Error('형식');
    for (const x of ts) {
      const d = new Date(x.time), q = x.data?.instant?.details; if (isNaN(d) || !num(q?.air_temperature)) continue;
      const v = feels(q.air_temperature, q.relative_humidity, q.wind_speed, d.getMonth()+1), hr = d.getHours();
      if (now === null || d <= at) now = v;
      if (hr < FROM || hr > TO) continue;
      const s = sum[key(d)] ||= {v:[], from:hr}; s.v.push(v);
    }
    const t = key(at); if (!sum[t] && now !== null) sum[t] = {v:[now], from:at.getHours()};
    for (const k in sum) { const {v, from} = sum[k]; if (k !== t && v.length < 3) continue;
      days[k] = {from:k === t && from > FROM ? from : null, mean:Math.round(v.reduce((a,b) => a+b)/v.length), min:Math.round(Math.min(...v)), max:Math.round(Math.max(...v)), pop:null}; }
    return {src:'met', days, now:now === null ? null : Math.round(now)};
  }
  const urlMet = p => `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${p.lat}&lon=${p.lon}`;
  async function get(u) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try { const r = await fetch(u, {signal:c.signal}); if (!r.ok) throw Error(r.status === 429 ? '사용 한도 초과' : '응답 오류 '+r.status); return await r.json(); }
    catch (e) { throw e instanceof TypeError || e.name === 'AbortError' ? Error('연결 안 됨') : e; }
    finally { clearTimeout(t); }
  }
  async function load(p) {
    const why = [];
    for (const [n, u, f] of [['Open-Meteo', url, parse], ['MET Norway', urlMet, parseMet]]) {
      try { const r = f(await get(u(p))); if (!r.days[key(new Date())]) throw Error('오늘 예보 없음'); return r; }
      catch (e) { why.push(`${n}: ${e.message}`); }
    }
    throw Error(why.join(', '));
  }
  const near = p => Object.values(CITIES).map(c => [c[0], Math.hypot((c[1]-p.lat)*111, (c[2]-p.lon)*89)]).sort((a,b) => a[1]-b[1])[0];
  return {CITIES, FROM, TO, load, parse, parseMet, feels, near, url, urlMet};
})();
if (typeof module!=='undefined') module.exports=Weather;
