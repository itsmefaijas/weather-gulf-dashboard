const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../weather.js');
const sample = require('./fixtures/sohar-june.json');
test('url', () => {
  const u = W.url(24.347, 56.709); assert.ok(u.startsWith('https://api.open-meteo.com/v1/forecast?latitude=24.347&longitude=56.709&current=')); assert.match(u, /timezone=auto&forecast_days=7$/);
  assert.throws(() => W.url(100, 0)); assert.equal(W.CITIES.length, 15);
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
