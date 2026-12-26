(function () {
  'use strict';
  var W = window.Wx, $ = function (id) { return document.getElementById(id); }, last = null, place = null, CK = 'gulf-weather-cache';
  W.CITIES.forEach(function (c, i) { var o = document.createElement('option'); o.value = i; o.textContent = c.name; $('city').appendChild(o); });
  try { var pref = JSON.parse(localStorage.getItem('gulf-weather-pref')) || {}; if (pref.city != null) $('city').value = pref.city; if (pref.unit) $('unit').value = pref.unit; } catch (e) {}
  function T(c) { return c == null ? '–' : $('unit').value === 'f' ? W.cToF(c) + '°F' : Math.round(c) + '°C'; }
  function savePref() { try { localStorage.setItem('gulf-weather-pref', JSON.stringify({ city: $('city').value, unit: $('unit').value })); } catch (e) {} }
  function wd(date) { return new Date(date + 'T12:00:00Z').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }); }
  function el(t, txt, cls) { var e = document.createElement(t); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; }
  function show(w, name, cachedAt) {
    last = { w: w, name: name }; $('out').hidden = false; var c = W.code(w.now.code, w.now.isDay);
    $('nowIc').textContent = c.icon; $('nowT').textContent = T(w.now.temp); $('nowTxt').textContent = name + ' · ' + c.text;
    $('nowMeta').textContent = 'Feels like ' + T(w.now.feels) + ' · Humidity ' + w.now.humidity + '% · Wind ' + Math.round(w.now.wind) + ' km/h · UV today ' + (w.days[0].uv != null ? Math.round(w.days[0].uv) + ' (' + W.uv(w.days[0].uv) + ')' : '–');
    var hz = W.heat(Math.max(w.now.feels, w.days[0].feelsMax || -99)); $('warn').hidden = !hz.level; $('warn').className = 'warn l' + hz.level; $('warn').textContent = hz.level ? '🔥 Heat today (feels up to ' + T(Math.max(w.now.feels, w.days[0].feelsMax || -99)) + '). ' + hz.text : '';
    var b = W.bestHours(w); $('best').textContent = b.length ? 'Cooler hours left today with low UV: ' + b.join(', ') + '.' : 'No cooler, low-UV daylight hours left today. Plan outdoor work for the early morning.';
    var hb = $('hours'); hb.textContent = ''; w.hours.forEach(function (x) { var d = el('div'); d.appendChild(el('span', x.time.slice(11, 16))); d.appendChild(el('b', T(x.temp))); d.appendChild(el('small', 'UV ' + (x.uv == null ? '–' : Math.round(x.uv)))); if (x.rain) d.appendChild(el('small', ' 💧' + x.rain + '%')); hb.appendChild(d); });
    var ul = $('days'); ul.textContent = ''; w.days.forEach(function (d, i) { var li = el('li'), cc = W.code(d.code, 1); li.appendChild(el('span', i === 0 ? 'Today' : wd(d.date))); li.appendChild(el('span', cc.icon)); var mid = el('span', cc.text); if (d.uv != null) mid.appendChild(el('small', ' · UV ' + Math.round(d.uv))); if (d.rain) mid.appendChild(el('small', ' · rain ' + d.rain + '%')); li.appendChild(mid); li.appendChild(el('span', T(d.max) + ' / ' + T(d.min), 'rng')); ul.appendChild(li); });
    $('status').textContent = cachedAt ? 'Offline: showing the forecast saved at ' + new Date(cachedAt).toLocaleString() + '.' : 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + (w.tz ? ' · local time zone ' + w.tz : '') + '.';
  }
  function load() {
    var p = place || W.CITIES[+$('city').value], key = p.lat.toFixed(2) + ',' + p.lon.toFixed(2); $('status').textContent = 'Loading weather for ' + p.name + '…';
    fetch(W.url(p.lat, p.lon)).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
      var w = W.parse(j); show(w, p.name); try { var all = JSON.parse(localStorage.getItem(CK)) || {}; all[key] = { at: Date.now(), j: j }; localStorage.setItem(CK, JSON.stringify(all)); } catch (e) {}
    }).catch(function () {
      var all = {}; try { all = JSON.parse(localStorage.getItem(CK)) || {}; } catch (e) {} var c = all[key];
      if (c) { try { show(W.parse(c.j), p.name, c.at); return; } catch (e) {} } $('status').textContent = 'Could not load the weather. Check your internet connection and try Refresh.';
    });
  }
  $('city').onchange = function () { place = null; savePref(); load(); };
  $('unit').onchange = function () { savePref(); if (last) show(last.w, last.name); };
  $('refresh').onclick = load;
  $('geo').onclick = function () { if (!navigator.geolocation) { $('status').textContent = 'This browser cannot share your location.'; return; } $('status').textContent = 'Asking for your location…'; navigator.geolocation.getCurrentPosition(function (pos) { place = { name: 'Your location', lat: pos.coords.latitude, lon: pos.coords.longitude }; load(); }, function () { $('status').textContent = 'Location was not shared. Pick a city instead.'; }, { timeout: 10000, maximumAge: 600000 }); };
  load();
})();
