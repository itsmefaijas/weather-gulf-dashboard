(function () {
  'use strict';
  var W = window.Wx, $ = function (id) { return document.getElementById(id); }, last = null, place = null, CK = 'gulf-weather-cache', SK = 'gulf-weather-saved', saved = [], timer = null;
  function el(t, txt, cls) { var e = document.createElement(t); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; }
  function T(c) { return c == null ? '–' : $('unit').value === 'f' ? W.cToF(c) + '°F' : Math.round(c) + '°C'; }
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  saved = get(SK, []).filter(function (p) { return p && isFinite(p.lat) && isFinite(p.lon) && p.name; });
  function key(p) { return p.lat.toFixed(2) + ',' + p.lon.toFixed(2); }
  function current() { return place || options()[+$('city').value] || W.CITIES[0]; }
  function options() { return saved.concat(W.CITIES.filter(function (c) { return !saved.some(function (s) { return key(s) === key(c); }); })); }
  function fill(sel) {
    var box = $('city'), opts = options(); box.textContent = '';
    var g1 = el('optgroup'), g2 = el('optgroup'); g1.label = 'Saved places'; g2.label = 'Gulf and Kerala cities';
    opts.forEach(function (c, i) { var o = el('option', c.name); o.value = i; (i < saved.length ? g1 : g2).appendChild(o); });
    if (saved.length) box.appendChild(g1); box.appendChild(g2);
    if (sel != null) { var i = opts.findIndex(function (c) { return key(c) === key(sel); }); if (i >= 0) box.value = i; }
  }
  function starState() { var p = current(), on = saved.some(function (s) { return key(s) === key(p); }); $('star').textContent = on ? '★ Saved' : '☆ Save'; $('star').setAttribute('aria-pressed', String(on)); }
  var pref = get('gulf-weather-pref', {}); if (pref.unit) $('unit').value = pref.unit;
  fill(); if (pref.place && isFinite(pref.place.lat)) { var i0 = options().findIndex(function (c) { return key(c) === key(pref.place); }); if (i0 >= 0) $('city').value = i0; else place = pref.place; } else if (pref.city != null && W.CITIES[pref.city]) fill(W.CITIES[pref.city]);
  if (pref.plan) { ['pf', 'pu', 'ph', 'pd'].forEach(function (k) { if (pref.plan[k] != null) $(k).value = pref.plan[k]; }); $('pn').checked = !!pref.plan.pn; }
  function savePref() { var p = current(); put('gulf-weather-pref', { place: { name: p.name, lat: p.lat, lon: p.lon, coast: p.coast }, unit: $('unit').value, plan: { pf: $('pf').value, pu: $('pu').value, ph: $('ph').value, pd: $('pd').value, pn: $('pn').checked } }); }
  function wd(date) { return new Date(date + 'T12:00:00Z').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }); }
  function hm(t) { return t ? t.slice(11, 16) : '–'; }
  function plan() {
    if (!last) return; var w = last.w, f = +$('pf').value, ul = $('planOut'); $('pfO').textContent = T(f); ul.textContent = '';
    var res = W.plan(w, { maxFeels: f, maxUv: +$('pu').value, minHours: +$('ph').value, days: +$('pd').value, daylight: !$('pn').checked });
    if (!res.length) ul.appendChild(el('li', 'No hours fit. Try a higher "feels like", more days, or night hours.'));
    res.slice(0, 12).forEach(function (r) { var li = el('li'); li.appendChild(el('b', (r.date === w.days[0].date ? 'Today' : wd(r.date)) + ' ' + r.from + ' to ' + r.to)); li.appendChild(el('span', ' · ' + r.hours + ' hour' + (r.hours === 1 ? '' : 's'))); ul.appendChild(li); });
    savePref();
  }
  function show(w, p, cachedAt) {
    last = { w: w, p: p }; $('out').hidden = false; var c = W.code(w.now.code, w.now.isDay), d0 = w.days[0];
    $('nowIc').textContent = c.icon; $('nowT').textContent = T(w.now.temp); $('nowTxt').textContent = p.name + ' · ' + c.text;
    $('nowMeta').textContent = 'Feels like ' + T(w.now.feels) + ' · Humidity ' + w.now.humidity + '%' + (w.now.dew != null ? ' · Dew point ' + T(w.now.dew) : '') + ' · UV today ' + (d0.uv != null ? Math.round(d0.uv) + ' (' + W.uv(d0.uv) + ')' : '–');
    var fm = Math.max(w.now.feels, d0.feelsMax || -99), hz = W.heat(fm); $('warn').hidden = !hz.level; $('warn').className = 'warn l' + hz.level; $('warn').textContent = hz.level ? '🔥 Heat today (feels up to ' + T(fm) + '). ' + hz.text : '';
    var b = W.bestHours(w); $('best').textContent = b.length ? 'Cooler hours left today with low UV: ' + b.join(', ') + '.' : 'No cooler, low-UV daylight hours left today. Plan outdoor work for the early morning.';
    var r = W.nextRain(w, 40); $('rainNext').textContent = r ? '💧 Rain is possible from ' + (r.time.slice(0, 10) === d0.date ? 'today' : wd(r.time.slice(0, 10))) + ' at ' + hm(r.time) + ' (' + r.chance + '% chance).' : 'No rain expected this week.';
    $('sun').textContent = ''; $('sun').appendChild(el('div', '🌅 ' + hm(d0.sunrise) + '  ·  🌇 ' + hm(d0.sunset))); $('sun').appendChild(el('small', 'Daylight ' + W.daylight(d0)));
    $('wind').textContent = ''; $('wind').appendChild(el('div', Math.round(w.now.wind) + ' km/h' + (w.now.windDir != null ? ' from the ' + W.windDir(w.now.windDir) : '') + ' · ' + W.windText(w.now.wind)));
    if (w.now.windDir != null) { var ar = el('span', '➤', 'arrow'); ar.style.transform = 'rotate(' + (w.now.windDir + 90) + 'deg)'; ar.title = 'Wind from ' + W.windDir(w.now.windDir); $('wind').firstChild.prepend(ar); }
    if (w.now.gusts != null) $('wind').appendChild(el('small', 'Gusts ' + Math.round(w.now.gusts) + ' km/h' + (w.now.pressure != null ? ' · ' + Math.round(w.now.pressure) + ' hPa' : '')));
    $('chart').innerHTML = W.chart(w.hours, $('unit').value);
    var hb = $('hours'); hb.textContent = ''; w.hours.forEach(function (x) { var d = el('div'); d.appendChild(el('span', hm(x.time))); if (x.code != null) d.appendChild(el('i', W.code(x.code, x.isDay).icon)); d.appendChild(el('b', T(x.temp))); d.appendChild(el('small', 'UV ' + (x.uv == null ? '–' : Math.round(x.uv)))); if (x.rain) d.appendChild(el('small', ' 💧' + x.rain + '%')); hb.appendChild(d); });
    var ul = $('days'); ul.textContent = ''; w.days.forEach(function (d, i) { var li = el('li'), cc = W.code(d.code, 1); li.appendChild(el('span', i === 0 ? 'Today' : wd(d.date))); li.appendChild(el('span', cc.icon)); var mid = el('span', cc.text); if (d.uv != null) mid.appendChild(el('small', ' · UV ' + Math.round(d.uv))); if (d.rain) mid.appendChild(el('small', ' · rain ' + d.rain + '%')); li.appendChild(mid); li.appendChild(el('span', T(d.max) + ' / ' + T(d.min), 'rng')); ul.appendChild(li); });
    var text = W.summary(w, p.name, $('unit').value); $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(text); $('copy').dataset.text = text;
    $('status').textContent = cachedAt ? 'Offline: showing the forecast saved at ' + new Date(cachedAt).toLocaleString() + '.' : 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + (w.tz ? ' · local time zone ' + w.tz : '') + '.';
    plan(); starState();
  }
  function extras(p) {
    $('air').textContent = 'Loading…';
    fetch(W.aqUrl(p.lat, p.lon)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var a = W.parseAir(j), box = $('air'); box.textContent = ''; box.className = ''; var top = el('div'); top.appendChild(el('b', a.aqi == null ? '–' : String(Math.round(a.aqi)), 'aq l' + a.level.level)); top.appendChild(el('span', ' ' + a.level.text)); box.appendChild(top);
      box.appendChild(el('small', (a.dust != null ? '🌪️ ' + a.dustText + ' (dust ' + Math.round(a.dust) + ' µg/m³' + (a.dustMax24 != null ? ', up to ' + Math.round(a.dustMax24) + ' in 24 h' : '') + ')' : '') + (a.pm25 != null ? ' · PM2.5 ' + Math.round(a.pm25) : '')));
    }).catch(function () { $('air').textContent = 'Air quality is not available right now.'; $('air').className = 'muted'; });
    var coast = p.coast !== false; $('seaT').hidden = true;
    if (coast) fetch(W.marineUrl(p.lat, p.lon)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { var m = W.parseMarine(j); if (!m) return; var box = $('sea'); box.textContent = ''; box.appendChild(el('div', '🌊 ' + (m.wave != null ? m.wave.toFixed(1) + ' m waves · ' + m.sea : '') )); box.appendChild(el('small', (m.sst != null ? 'Sea ' + T(m.sst) : '') + (m.period ? ' · every ' + Math.round(m.period) + ' s' : '') + (m.maxNext.length ? ' · next days up to ' + Math.max.apply(null, m.maxNext).toFixed(1) + ' m' : ''))); $('seaT').hidden = false; }).catch(function () {});
  }
  function load() {
    var p = current(), k = key(p); $('status').textContent = 'Loading weather for ' + p.name + '…'; savePref(); starState();
    fetch(W.url(p.lat, p.lon)).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
      var w = W.parse(j); show(w, p); extras(p); var all = get(CK, {}); all[k] = { at: Date.now(), j: j }; var ks = Object.keys(all); if (ks.length > 8) ks.sort(function (a, b) { return all[a].at - all[b].at; }).slice(0, ks.length - 8).forEach(function (x) { delete all[x]; }); put(CK, all);
    }).catch(function () {
      var c = get(CK, {})[k]; if (c) { try { show(W.parse(c.j), p, c.at); $('air').textContent = 'Air quality needs the internet.'; return; } catch (e) {} } $('status').textContent = 'Could not load the weather. Check your internet connection and try Refresh.';
    });
    clearInterval(timer); timer = setInterval(function () { if (!document.hidden) load(); }, 30 * 60 * 1000);
  }
  $('city').onchange = function () { place = null; load(); };
  $('unit').onchange = function () { savePref(); if (last) show(last.w, last.p); };
  $('refresh').onclick = load;
  ['pf', 'pu', 'ph', 'pd', 'pn'].forEach(function (id) { $(id).addEventListener('input', plan); $(id).addEventListener('change', plan); });
  $('star').onclick = function () { var p = current(), i = saved.findIndex(function (s) { return key(s) === key(p); }); if (i >= 0) saved.splice(i, 1); else saved.unshift({ name: p.name, lat: p.lat, lon: p.lon, coast: p.coast }); saved = saved.slice(0, 12); put(SK, saved); place = null; fill(p); starState(); };
  $('copy').onclick = function () { var t = this.dataset.text || ''; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $('status').textContent = 'Summary copied.'; }, function () { $('status').textContent = t; }); };
  $('geo').onclick = function () { if (!navigator.geolocation) { $('status').textContent = 'This browser cannot share your location.'; return; } $('status').textContent = 'Asking for your location…'; navigator.geolocation.getCurrentPosition(function (pos) { place = { name: 'Your location', lat: pos.coords.latitude, lon: pos.coords.longitude, coast: null }; load(); }, function () { $('status').textContent = 'Location was not shared. Pick a place instead.'; }, { timeout: 10000, maximumAge: 600000 }); };
  $('sform').onsubmit = function (e) {
    e.preventDefault(); var u; try { u = W.geoUrl($('sq').value); } catch (x) { $('status').textContent = x.message + '.'; return; }
    var ul = $('sres'); ul.hidden = false; ul.textContent = ''; ul.appendChild(el('li', 'Searching…'));
    fetch(u).then(function (r) { return r.json(); }).then(function (j) { var res = W.parseGeo(j); ul.textContent = ''; if (!res.length) ul.appendChild(el('li', 'No place found. Check the spelling.')); res.forEach(function (p) { var li = el('li'), b = el('button', p.label); b.type = 'button'; b.onclick = function () { place = p; ul.hidden = true; $('sq').value = ''; load(); }; li.appendChild(b); ul.appendChild(li); }); }).catch(function () { ul.textContent = ''; ul.appendChild(el('li', 'Search needs the internet.')); });
  };
  $('cmpGo').onclick = function () {
    var list = (saved.length ? saved : W.CITIES.filter(function (c) { return ['Muscat', 'Dubai', 'Abu Dhabi', 'Riyadh', 'Doha', 'Kuwait City', 'Manama'].indexOf(c.name) >= 0; })).slice(0, 20), b = this, tb = $('cmp').querySelector('tbody');
    b.disabled = true; b.textContent = 'Loading…';
    fetch(W.multiUrl(list)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      tb.textContent = ''; W.parseMulti(j, list).sort(function (a, z) { return (z.feels || -99) - (a.feels || -99); }).forEach(function (r) { var tr = el('tr'); [r.name, r.error ? '–' : W.code(r.code, r.isDay).icon + ' ' + T(r.temp), r.error ? '' : T(r.feels), r.error ? '' : T(r.min) + ' / ' + T(r.max), r.error || r.uv == null ? '' : Math.round(r.uv) + ' ' + W.uv(r.uv)].forEach(function (v) { tr.appendChild(el('td', v)); }); tb.appendChild(tr); });
      $('cmp').hidden = false;
    }).catch(function () { tb.textContent = ''; $('cmp').hidden = true; $('status').textContent = 'Could not load the comparison. Try again.'; }).then(function () { b.disabled = false; b.textContent = 'Compare again'; });
  };
  load();
})();
