/* Open-Meteo helpers: request URL, response parsing, weather codes, heat and UV levels. Browser: window.Wx. Node: require('./weather.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Wx = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CITIES = [['Muscat', 23.588, 58.383], ['Sohar', 24.347, 56.709], ['Salalah', 17.019, 54.089], ['Sur', 22.567, 59.529], ['Nizwa', 22.933, 57.533], ['Dubai', 25.205, 55.271], ['Abu Dhabi', 24.454, 54.377], ['Sharjah', 25.346, 55.421], ['Riyadh', 24.713, 46.675], ['Jeddah', 21.486, 39.193], ['Doha', 25.286, 51.534], ['Kuwait City', 29.376, 47.977], ['Manama', 26.229, 50.586], ['Kochi', 9.932, 76.267], ['Kozhikode', 11.259, 75.78]].map(function (c) { return { name: c[0], lat: c[1], lon: c[2] }; });
  var CODES = { 0: ['Clear sky', '☀️', '🌙'], 1: ['Mainly clear', '🌤️', '🌙'], 2: ['Partly cloudy', '⛅', '☁️'], 3: ['Overcast', '☁️'], 45: ['Fog', '🌫️'], 48: ['Freezing fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'], 66: ['Freezing rain', '🌧️'], 67: ['Freezing rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 77: ['Snow grains', '🌨️'], 80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'], 82: ['Violent rain showers', '⛈️'], 85: ['Snow showers', '🌨️'], 86: ['Snow showers', '❄️'], 95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm with hail', '⛈️'], 99: ['Thunderstorm with hail', '⛈️'] };
  function code(c, isDay) { var x = CODES[c] || ['Unknown', '🌡️']; return { text: x[0], icon: isDay === 0 && x[2] ? x[2] : x[1] }; }
  function url(lat, lon) {
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new Error('bad coordinates');
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + (+lat).toFixed(3) + '&longitude=' + (+lon).toFixed(3) +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day' +
      '&hourly=temperature_2m,apparent_temperature,uv_index,precipitation_probability' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,uv_index_max,sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=7';
  }
  /** heat level from "feels like" °C (bands like the US heat index categories) */
  function heat(feels) { if (feels >= 54) return { level: 4, text: 'Extreme danger: heat stroke is likely. Stay indoors in a cool place.' }; if (feels >= 41) return { level: 3, text: 'Danger: avoid work or exercise outdoors in the day. Drink water often.' }; if (feels >= 32) return { level: 2, text: 'Extreme caution: take breaks in the shade and drink water.' }; if (feels >= 27) return { level: 1, text: 'Caution: long activity outdoors can tire you.' }; return { level: 0, text: '' }; }
  function uv(i) { return i >= 11 ? 'Extreme' : i >= 8 ? 'Very high' : i >= 6 ? 'High' : i >= 3 ? 'Moderate' : 'Low'; }
  function cToF(c) { return Math.round(c * 9 / 5 + 32); }
  /** normalise an Open-Meteo response */
  function parse(j) {
    if (!j || !j.current || !j.hourly || !j.daily) throw new Error('Unexpected response');
    var cur = j.current, now = cur.time, h = j.hourly, start = Math.max(0, h.time.indexOf(now.slice(0, 13) + ':00')), hours = [];
    for (var i = start; i < Math.min(h.time.length, start + 24); i++) hours.push({ time: h.time[i], temp: h.temperature_2m[i], feels: h.apparent_temperature ? h.apparent_temperature[i] : null, uv: h.uv_index ? h.uv_index[i] : null, rain: h.precipitation_probability ? h.precipitation_probability[i] : null });
    var d = j.daily, days = d.time.map(function (t, k) { return { date: t, code: d.weather_code[k], max: d.temperature_2m_max[k], min: d.temperature_2m_min[k], feelsMax: d.apparent_temperature_max ? d.apparent_temperature_max[k] : null, uv: d.uv_index_max ? d.uv_index_max[k] : null, sunrise: d.sunrise ? d.sunrise[k] : '', sunset: d.sunset ? d.sunset[k] : '', rain: d.precipitation_probability_max ? d.precipitation_probability_max[k] : null }; });
    return { tz: j.timezone || '', now: { time: now, temp: cur.temperature_2m, feels: cur.apparent_temperature, humidity: cur.relative_humidity_2m, wind: cur.wind_speed_10m, code: cur.weather_code, isDay: cur.is_day }, hours: hours, days: days };
  }
  /** daylight hours today (local) that are cooler and low-UV: good for outdoor jobs */
  function bestHours(w) {
    var today = w.days[0], sr = today.sunrise.slice(11, 13), ss = today.sunset.slice(11, 13);
    return w.hours.filter(function (x) { var hh = x.time.slice(11, 13); return x.time.slice(0, 10) === today.date && hh >= sr && hh <= ss && (x.feels == null ? x.temp : x.feels) < 35 && (x.uv == null || x.uv < 6); }).map(function (x) { return x.time.slice(11, 16); });
  }
  return { CITIES: CITIES, code: code, url: url, heat: heat, uv: uv, cToF: cToF, parse: parse, bestHours: bestHours };
});
