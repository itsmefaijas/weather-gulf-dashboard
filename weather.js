/* Open-Meteo helpers: request URL, response parsing, weather codes, heat and UV levels. Browser: window.Wx. Node: require('./weather.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Wx = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // name, lat, lon, on the coast
  var CITIES = [['Muscat', 23.588, 58.383, 1], ['Sohar', 24.347, 56.709, 1], ['Salalah', 17.019, 54.089, 1], ['Sur', 22.567, 59.529, 1], ['Nizwa', 22.933, 57.533], ['Ibri', 23.226, 56.516], ['Duqm', 19.667, 57.704, 1], ['Khasab', 26.18, 56.248, 1], ['Dubai', 25.205, 55.271, 1], ['Abu Dhabi', 24.454, 54.377, 1], ['Sharjah', 25.346, 55.421, 1], ['Al Ain', 24.207, 55.745], ['Fujairah', 25.129, 56.326, 1], ['Ras Al Khaimah', 25.8, 55.976, 1], ['Riyadh', 24.713, 46.675], ['Jeddah', 21.486, 39.193, 1], ['Dammam', 26.434, 50.103, 1], ['Doha', 25.286, 51.534, 1], ['Kuwait City', 29.376, 47.977, 1], ['Manama', 26.229, 50.586, 1], ['Kochi', 9.932, 76.267, 1], ['Kozhikode', 11.259, 75.78, 1]].map(function (c) { return { name: c[0], lat: c[1], lon: c[2], coast: !!c[3] }; });
  var CODES = { 0: ['Clear sky', '☀️', '🌙'], 1: ['Mainly clear', '🌤️', '🌙'], 2: ['Partly cloudy', '⛅', '☁️'], 3: ['Overcast', '☁️'], 45: ['Fog', '🌫️'], 48: ['Freezing fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'], 66: ['Freezing rain', '🌧️'], 67: ['Freezing rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 77: ['Snow grains', '🌨️'], 80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'], 82: ['Violent rain showers', '⛈️'], 85: ['Snow showers', '🌨️'], 86: ['Snow showers', '❄️'], 95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm with hail', '⛈️'], 99: ['Thunderstorm with hail', '⛈️'] };
  function code(c, isDay) { var x = CODES[c] || ['Unknown', '🌡️']; return { text: x[0], icon: isDay === 0 && x[2] ? x[2] : x[1] }; }
  function url(lat, lon) {
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new Error('bad coordinates');
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + (+lat).toFixed(3) + '&longitude=' + (+lon).toFixed(3) +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,dew_point_2m,pressure_msl,is_day' +
      '&hourly=temperature_2m,apparent_temperature,uv_index,precipitation_probability,weather_code,is_day' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,uv_index_max,sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=7';
  }
  /** heat level from "feels like" °C (bands like the US heat index categories) */
  function heat(feels) { if (feels >= 54) return { level: 4, text: 'Extreme danger: heat stroke is likely. Stay indoors in a cool place.' }; if (feels >= 41) return { level: 3, text: 'Danger: avoid work or exercise outdoors in the day. Drink water often.' }; if (feels >= 32) return { level: 2, text: 'Extreme caution: take breaks in the shade and drink water.' }; if (feels >= 27) return { level: 1, text: 'Caution: long activity outdoors can tire you.' }; return { level: 0, text: '' }; }
  function uv(i) { return i >= 11 ? 'Extreme' : i >= 8 ? 'Very high' : i >= 6 ? 'High' : i >= 3 ? 'Moderate' : 'Low'; }
  function cToF(c) { return Math.round(c * 9 / 5 + 32); }
  /** normalise an Open-Meteo response */
  function parse(j) {
    if (!j || !j.current || !j.hourly || !j.daily) throw new Error('Unexpected response');
    var cur = j.current, now = cur.time, h = j.hourly, start = Math.max(0, h.time.indexOf(now.slice(0, 13) + ':00')), all = [], pick = function (a, i) { return a ? a[i] : null; };
    for (var i = start; i < h.time.length; i++) all.push({ time: h.time[i], temp: h.temperature_2m[i], feels: pick(h.apparent_temperature, i), uv: pick(h.uv_index, i), rain: pick(h.precipitation_probability, i), code: pick(h.weather_code, i), isDay: pick(h.is_day, i) });
    var hours = all.slice(0, 24);
    var d = j.daily, days = d.time.map(function (t, k) { return { date: t, code: d.weather_code[k], max: d.temperature_2m_max[k], min: d.temperature_2m_min[k], feelsMax: d.apparent_temperature_max ? d.apparent_temperature_max[k] : null, uv: d.uv_index_max ? d.uv_index_max[k] : null, sunrise: d.sunrise ? d.sunrise[k] : '', sunset: d.sunset ? d.sunset[k] : '', rain: d.precipitation_probability_max ? d.precipitation_probability_max[k] : null }; });
    return { tz: j.timezone || '', now: { time: now, temp: cur.temperature_2m, feels: cur.apparent_temperature, humidity: cur.relative_humidity_2m, wind: cur.wind_speed_10m, windDir: cur.wind_direction_10m == null ? null : cur.wind_direction_10m, gusts: cur.wind_gusts_10m == null ? null : cur.wind_gusts_10m, dew: cur.dew_point_2m == null ? null : cur.dew_point_2m, pressure: cur.pressure_msl == null ? null : cur.pressure_msl, code: cur.weather_code, isDay: cur.is_day }, hours: hours, allHours: all, days: days };
  }
  /** daylight hours today (local) that are cooler and low-UV: good for outdoor jobs */
  function bestHours(w) {
    var today = w.days[0], sr = today.sunrise.slice(11, 13), ss = today.sunset.slice(11, 13);
    return w.hours.filter(function (x) { var hh = x.time.slice(11, 13); return x.time.slice(0, 10) === today.date && hh >= sr && hh <= ss && (x.feels == null ? x.temp : x.feels) < 35 && (x.uv == null || x.uv < 6); }).map(function (x) { return x.time.slice(11, 16); });
  }
  function check(lat, lon) { if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new Error('bad coordinates'); return 'latitude=' + (+lat).toFixed(3) + '&longitude=' + (+lon).toFixed(3); }
  /** air quality and desert dust (free Open-Meteo air quality API) */
  function aqUrl(lat, lon) { return 'https://air-quality-api.open-meteo.com/v1/air-quality?' + check(lat, lon) + '&current=us_aqi,pm2_5,pm10,dust&hourly=dust&timezone=auto&forecast_days=2'; }
  function aqi(n) { return n == null ? { level: -1, text: 'No data' } : n <= 50 ? { level: 0, text: 'Good' } : n <= 100 ? { level: 1, text: 'Moderate' } : n <= 150 ? { level: 2, text: 'Unhealthy for sensitive groups' } : n <= 200 ? { level: 3, text: 'Unhealthy' } : n <= 300 ? { level: 4, text: 'Very unhealthy' } : { level: 5, text: 'Hazardous' }; }
  function dust(ug) { return ug == null ? '' : ug >= 400 ? 'Dust storm conditions' : ug >= 150 ? 'Very dusty' : ug >= 50 ? 'Dusty' : 'Clear air'; }
  function parseAir(j) { if (!j || !j.current) throw new Error('Unexpected response'); var c = j.current, h = j.hourly || {}, max = 0; (h.dust || []).slice(0, 24).forEach(function (v) { if (v > max) max = v; }); return { aqi: c.us_aqi, level: aqi(c.us_aqi), pm25: c.pm2_5, pm10: c.pm10, dust: c.dust, dustText: dust(c.dust), dustMax24: (h.dust || []).length ? max : null }; }
  /** sea temperature and waves for coastal places (free Open-Meteo marine API) */
  function marineUrl(lat, lon) { return 'https://marine-api.open-meteo.com/v1/marine?' + check(lat, lon) + '&current=wave_height,wave_period,wave_direction,sea_surface_temperature&daily=wave_height_max&timezone=auto&forecast_days=3'; }
  function parseMarine(j) { if (!j || !j.current || j.current.wave_height == null && j.current.sea_surface_temperature == null) return null; var c = j.current; return { wave: c.wave_height, period: c.wave_period, dir: c.wave_direction, sst: c.sea_surface_temperature, maxNext: j.daily && j.daily.wave_height_max ? j.daily.wave_height_max.slice(0, 3) : [], sea: c.wave_height == null ? '' : c.wave_height < 0.5 ? 'Calm sea' : c.wave_height < 1.25 ? 'Slight sea' : c.wave_height < 2.5 ? 'Moderate sea' : c.wave_height < 4 ? 'Rough sea' : 'Very rough sea' }; }
  /** place search (free Open-Meteo geocoding API) */
  function geoUrl(q) { q = String(q || '').trim(); if (q.length < 2) throw new Error('Type at least two letters'); return 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q.slice(0, 80)) + '&count=8&language=en&format=json'; }
  function parseGeo(j) { return ((j && j.results) || []).filter(function (r) { return r && isFinite(r.latitude) && isFinite(r.longitude) && r.name; }).map(function (r) { return { name: String(r.name), lat: +r.latitude, lon: +r.longitude, label: [r.name, r.admin1, r.country].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', '), coast: null }; }); }
  /** several places in one request, for the compare view */
  function multiUrl(list) { if (!list.length || list.length > 20) throw new Error('1 to 20 places'); list.forEach(function (p) { check(p.lat, p.lon); }); return 'https://api.open-meteo.com/v1/forecast?latitude=' + list.map(function (p) { return (+p.lat).toFixed(3); }).join(',') + '&longitude=' + list.map(function (p) { return (+p.lon).toFixed(3); }).join(',') + '&current=temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto&forecast_days=1'; }
  function parseMulti(j, list) { var arr = Array.isArray(j) ? j : [j]; return list.map(function (p, i) { var r = arr[i]; if (!r || !r.current) return { name: p.name, error: true }; return { name: p.name, temp: r.current.temperature_2m, feels: r.current.apparent_temperature, humidity: r.current.relative_humidity_2m, code: r.current.weather_code, isDay: r.current.is_day, max: r.daily ? r.daily.temperature_2m_max[0] : null, min: r.daily ? r.daily.temperature_2m_min[0] : null, uv: r.daily ? r.daily.uv_index_max[0] : null }; }); }
  var DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function windDir(deg) { return deg == null || !isFinite(deg) ? '' : DIRS[Math.round(((deg % 360) + 360) % 360 / 45) % 8]; }
  /** Shamal and other wind levels on the Beaufort scale words */
  function windText(kmh) { return kmh == null ? '' : kmh < 12 ? 'Light' : kmh < 29 ? 'Moderate' : kmh < 39 ? 'Fresh' : kmh < 50 ? 'Strong' : kmh < 62 ? 'Near gale' : 'Gale'; }
  function daylight(day) { var a = /T(\d\d):(\d\d)/.exec(day.sunrise || ''), b = /T(\d\d):(\d\d)/.exec(day.sunset || ''); if (!a || !b) return ''; var m = (+b[1] * 60 + +b[2]) - (+a[1] * 60 + +a[2]); return Math.floor(m / 60) + ' h ' + ('0' + (m % 60)).slice(-2) + ' min'; }
  function nextRain(w, min) { min = min == null ? 40 : min; var h = (w.allHours || w.hours).filter(function (x) { return x.rain != null && x.rain >= min; })[0]; return h ? { time: h.time, chance: h.rain } : null; }
  /** windows in the coming days that fit an outdoor job: o = {maxFeels: 35, maxUv: 6, daylight: true, minHours: 2, days: 3} */
  function plan(w, o) {
    o = o || {}; var maxF = o.maxFeels == null ? 35 : o.maxFeels, maxU = o.maxUv == null ? 6 : o.maxUv, need = o.minHours || 2, lastDay = w.days[Math.min(w.days.length, o.days || 3) - 1].date, out = [], cur = null;
    var sun = {}; w.days.forEach(function (d) { sun[d.date] = [d.sunrise.slice(11, 13), d.sunset.slice(11, 13)]; });
    function ok(x) { var d = x.time.slice(0, 10), hh = x.time.slice(11, 13), s = sun[d]; if (d > lastDay) return false; if (o.daylight !== false && s && (hh < s[0] || hh > s[1])) return false; return (x.feels == null ? x.temp : x.feels) <= maxF && (x.uv == null || x.uv <= maxU) && (x.rain == null || x.rain < 50); }
    (w.allHours || w.hours).forEach(function (x) { if (ok(x) && cur && cur.date === x.time.slice(0, 10)) { cur.to = x.time; cur.hours++; } else { if (cur && cur.hours >= need) out.push(cur); cur = ok(x) ? { date: x.time.slice(0, 10), from: x.time, to: x.time, hours: 1 } : null; } });
    if (cur && cur.hours >= need) out.push(cur);
    return out.map(function (c) { var end = +c.to.slice(11, 13) + 1; return { date: c.date, from: c.from.slice(11, 16), to: ('0' + end % 24).slice(-2) + ':00', hours: c.hours }; });
  }
  /** short text to share on WhatsApp */
  function summary(w, name, unit) {
    var T = function (c) { return c == null ? '–' : unit === 'f' ? cToF(c) + '°F' : Math.round(c) + '°C'; }, c = code(w.now.code, w.now.isDay), d = w.days[0], hz = heat(Math.max(w.now.feels, d.feelsMax || -99));
    return name + ' now: ' + c.icon + ' ' + c.text + ', ' + T(w.now.temp) + ' (feels like ' + T(w.now.feels) + '), humidity ' + w.now.humidity + '%.\nToday ' + T(d.min) + ' to ' + T(d.max) + (d.uv != null ? ', UV ' + Math.round(d.uv) + ' ' + uv(d.uv).toLowerCase() : '') + '.' + (hz.level ? '\nHeat: ' + hz.text : '');
  }
  /** an SVG line chart of temperature and feels like for the given hours */
  function chart(hours, unit) {
    var W = 720, H = 180, P = 28, vals = []; hours.forEach(function (x) { vals.push(x.temp); if (x.feels != null) vals.push(x.feels); }); if (!vals.length) return '';
    var lo = Math.floor(Math.min.apply(null, vals)) - 1, hi = Math.ceil(Math.max.apply(null, vals)) + 1, n = hours.length, X = function (i) { return P + (W - 2 * P) * (n === 1 ? 0.5 : i / (n - 1)); }, Y = function (v) { return H - P - (H - 2 * P) * (v - lo) / (hi - lo || 1); }, cv = function (v) { return unit === 'f' ? cToF(v) : Math.round(v); };
    var line = function (k) { return hours.map(function (x, i) { return x[k] == null ? null : (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x[k]).toFixed(1); }).filter(Boolean).join(' '); };
    var ticks = hours.map(function (x, i) { return i % 3 ? '' : '<text x="' + X(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + x.time.slice(11, 13) + '</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Temperature for the next ' + n + ' hours, from ' + cv(lo + 1) + ' to ' + cv(hi - 1) + ' degrees"><g class="grid"><line x1="' + P + '" x2="' + (W - P) + '" y1="' + Y(hi - 1).toFixed(1) + '" y2="' + Y(hi - 1).toFixed(1) + '"/><line x1="' + P + '" x2="' + (W - P) + '" y1="' + Y(lo + 1).toFixed(1) + '" y2="' + Y(lo + 1).toFixed(1) + '"/></g><text x="4" y="' + (Y(hi - 1) + 4).toFixed(1) + '">' + cv(hi - 1) + '°</text><text x="4" y="' + (Y(lo + 1) + 4).toFixed(1) + '">' + cv(lo + 1) + '°</text><path class="feels" d="' + line('feels') + '"/><path class="temp" d="' + line('temp') + '"/>' + ticks + '</svg>';
  }
  return { CITIES: CITIES, code: code, url: url, heat: heat, uv: uv, cToF: cToF, parse: parse, bestHours: bestHours, aqUrl: aqUrl, aqi: aqi, dust: dust, parseAir: parseAir, marineUrl: marineUrl, parseMarine: parseMarine, geoUrl: geoUrl, parseGeo: parseGeo, multiUrl: multiUrl, parseMulti: parseMulti, windDir: windDir, windText: windText, daylight: daylight, nextRain: nextRain, plan: plan, summary: summary, chart: chart };
});
