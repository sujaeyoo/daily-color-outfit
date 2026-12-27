// 오늘의 체감온도. Open-Meteo 예보에서 활동 시간(8시~21시)의 체감온도를 날짜별로 평균한다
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
    for (const k in days) { const d = days[k]; if (d.n < 8) { delete days[k]; continue; } days[k] = {mean:Math.round(d.s/d.n), min:Math.round(d.min), max:Math.round(d.max), pop:d.pop}; }
    const now = j.current?.apparent_temperature;
    return {days, now:num(now) ? Math.round(now) : null};
  }
  async function load(p) { const r = await fetch(url(p), {signal:AbortSignal.timeout(10000)}); if (!r.ok) throw Error(r.status); return parse(await r.json()); }
  const near = p => Object.values(CITIES).map(c => [c[0], Math.hypot((c[1]-p.lat)*111, (c[2]-p.lon)*89)]).sort((a,b) => a[1]-b[1])[0];
  return {CITIES, FROM, TO, load, parse, near, url};
})();
if (typeof module!=='undefined') module.exports=Weather;
