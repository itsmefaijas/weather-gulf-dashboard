const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../weather.js');
const sample = require('./fixtures/sohar-june.json');
test('url', () => {
  const u = W.url(24.347, 56.709); assert.ok(u.startsWith('https://api.open-meteo.com/v1/forecast?latitude=24.347&longitude=56.709&current=')); assert.match(u, /timezone=auto&forecast_days=7$/);
  assert.throws(() => W.url(100, 0)); assert.equal(W.CITIES.length, 22); assert.ok(W.CITIES.find(c => c.name === 'Sohar').coast); assert.ok(!W.CITIES.find(c => c.name === 'Nizwa').coast); assert.match(u, /wind_direction_10m,wind_gusts_10m/);
});
test('parse sample', () => {
  const w = W.parse(sample); assert.equal(w.now.temp, 44.2); assert.equal(w.hours.length, 24); assert.equal(w.hours[0].time, '2027-06-10T14:00'); assert.equal(w.days.length, 7);
  assert.equal(w.days[5].code, 95); assert.throws(() => W.parse({}));
  const b = W.bestHours(w); assert.ok(b.every(t => t >= '14:00'), b.join()); // remaining hours today after 14:00 that are cooler
});
test('levels and codes', () => {
  assert.equal(W.heat(47.9).level, 3); assert.equal(W.heat(55).level, 4); assert.equal(W.heat(25).level, 0); assert.equal(W.heat(30).level, 1);
  assert.equal(W.uv(11.2), 'Extreme'); assert.equal(W.uv(6), 'High'); assert.equal(W.uv(2), 'Low');
  assert.deepEqual(W.code(0, 0), { text: 'Clear sky', icon: '🌙' }); assert.equal(W.code(95, 1).text, 'Thunderstorm'); assert.equal(W.code(1234).text, 'Unknown');
  assert.equal(W.cToF(40), 104);
});
const air = require('./fixtures/air.json'), marine = require('./fixtures/marine.json');
test('air quality, dust and sea', () => {
  const a = W.parseAir(air); assert.equal(a.aqi, 112); assert.equal(a.level.text, 'Unhealthy for sensitive groups'); assert.equal(a.dustText, 'Very dusty'); assert.equal(a.dustMax24, 250.4);
  assert.equal(W.aqi(40).text, 'Good'); assert.equal(W.aqi(350).level, 5); assert.equal(W.aqi(null).level, -1); assert.equal(W.dust(500), 'Dust storm conditions'); assert.equal(W.dust(10), 'Clear air');
  assert.match(W.aqUrl(24.347, 56.709), /^https:\/\/air-quality-api\.open-meteo\.com\/v1\/air-quality\?latitude=24\.347&longitude=56\.709&current=us_aqi/);
  const m = W.parseMarine(marine); assert.equal(m.sst, 32.6); assert.equal(m.sea, 'Slight sea'); assert.deepEqual(m.maxNext, [1.02, 1.4, 0.9]);
  assert.equal(W.parseMarine({ current: { wave_height: null, sea_surface_temperature: null } }), null); assert.match(W.marineUrl(24, 56), /marine-api\.open-meteo\.com/);
  assert.throws(() => W.parseAir({}));
});
test('place search and compare', () => {
  assert.equal(W.geoUrl(' Barka '), 'https://geocoding-api.open-meteo.com/v1/search?name=Barka&count=8&language=en&format=json'); assert.throws(() => W.geoUrl('a'));
  assert.deepEqual(W.parseGeo({ results: [{ name: 'Barka', latitude: 23.68, longitude: 57.89, admin1: 'Al Batinah South', country: 'Oman' }, { name: 'X' }] }), [{ name: 'Barka', lat: 23.68, lon: 57.89, label: 'Barka, Al Batinah South, Oman', coast: null }]);
  assert.deepEqual(W.parseGeo({}), []);
  const list = [W.CITIES[0], W.CITIES[1]]; assert.match(W.multiUrl(list), /latitude=23\.588,24\.347&longitude=58\.383,56\.709&current=/); assert.throws(() => W.multiUrl([]));
  const r = W.parseMulti([{ current: { temperature_2m: 30, apparent_temperature: 33, weather_code: 1, is_day: 1, relative_humidity_2m: 60 }, daily: { temperature_2m_max: [34], temperature_2m_min: [27], uv_index_max: [9] } }, {}], list);
  assert.equal(r[0].name, 'Muscat'); assert.equal(r[0].max, 34); assert.equal(r[1].error, true);
  assert.equal(W.parseMulti({ current: { temperature_2m: 1 } }, [list[0]])[0].temp, 1, 'one place gives an object, not a list');
});
test('wind, daylight, rain, planner, summary and chart', () => {
  assert.equal(W.windDir(0), 'N'); assert.equal(W.windDir(337), 'NW'); assert.equal(W.windDir(350), 'N'); assert.equal(W.windDir(null), ''); assert.equal(W.windText(45), 'Strong');
  const w = W.parse(sample); assert.ok(w.allHours.length > 100);
  assert.match(W.daylight(w.days[0]), /^1[23] h \d\d min$/);
  const r = W.nextRain(w, 10); assert.ok(r === null || r.chance >= 10);
  const p = W.plan(w, { maxFeels: 40, maxUv: 8, minHours: 1, days: 3 });
  p.forEach(x => { assert.ok(x.date <= w.days[2].date); assert.ok(x.from < x.to || x.to === '00:00'); assert.ok(x.hours >= 1); });
  const loose = W.plan(w, { maxFeels: 99, maxUv: 99, daylight: false, minHours: 1, days: 1 }); assert.equal(loose.length, 1, 'one long window today'); assert.equal(loose[0].from, '14:00');
  assert.deepEqual(W.plan(w, { maxFeels: -10 }), []);
  const s = W.summary(w, 'Sohar', 'c'); assert.match(s, /^Sohar now: ☀️ Clear sky, 44°C \(feels like 48°C\), humidity 28%\./); assert.match(s, /Heat: Danger/);
  const svg = W.chart(w.hours, 'c'); assert.match(svg, /^<svg viewBox="0 0 720 180" role="img"/); assert.equal((svg.match(/<path /g) || []).length, 2); assert.equal(W.chart([]), '');
});
