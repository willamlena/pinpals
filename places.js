// Pinpals - shared by the app (app.js) and the guest page (join.js):
// helpers, countries, town search and the type-or-pick dropdown.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const flag = cc => cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : '🌍';

/* ---------- Countries ---------- */
const CC_LIST = ('ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu wf ws xk ye yt za zm zw').split(' ');
const COUNTRIES = (() => {
  let en = null, de = null;
  try { en = new Intl.DisplayNames(['en'], { type: 'region' }); de = new Intl.DisplayNames(['de'], { type: 'region' }); } catch (e) {}
  return CC_LIST.map(cc => ({ cc, name: en ? en.of(cc.toUpperCase()) : cc.toUpperCase(), de: de ? de.of(cc.toUpperCase()) : '' }))
    .sort((a, b) => a.name.localeCompare(b.name));
})();
// Other ways people write a country (German names are added automatically).
const ALIAS = (() => {
  const raw = { usa: 'us', us: 'us', 'u.s.': 'us', 'u.s.a.': 'us', america: 'us', amerika: 'us', 'united states of america': 'us', 'vereinigte staaten': 'us',
    uk: 'gb', 'u.k.': 'gb', england: 'gb', scotland: 'gb', schottland: 'gb', wales: 'gb', britain: 'gb', 'great britain': 'gb', grossbritannien: 'gb', 'großbritannien': 'gb',
    holland: 'nl', 'the netherlands': 'nl', 'south korea': 'kr', korea: 'kr', turkey: 'tr', tuerkei: 'tr', czech: 'cz', 'czech republic': 'cz', tschechien: 'cz',
    burma: 'mm', 'ivory coast': 'ci', uae: 'ae', emirates: 'ae', dubai: 'ae', bali: 'id', lombok: 'id', java: 'id', sulawesi: 'id', schweiz: 'ch', vietnam: 'vn', 'viet nam': 'vn',
    russia: 'ru', laos: 'la', 'hong kong': 'hk', macau: 'mo', taiwan: 'tw', 'the bahamas': 'bs', 'cape verde': 'cv', swaziland: 'sz', 'east timor': 'tl', 'timor leste': 'tl' };
  const m = {};
  COUNTRIES.forEach(c => { if (c.de) m[norm(c.de)] = c.cc; });
  Object.entries(raw).forEach(([k, v]) => { m[norm(k)] = v; });
  return m;
})();
const countryName = cc => { const c = COUNTRIES.find(x => x.cc === cc); return c ? c.name : ''; };
function findCountry(text) {
  const t = norm(text).trim().replace(/\s+/g, ' '); if (!t) return null;
  if (ALIAS[t]) return COUNTRIES.find(c => c.cc === ALIAS[t]);
  return COUNTRIES.find(c => norm(c.name) === t) || null;
}
function rank(name, q) {
  const n = norm(name); if (!q) return 0;
  if (n.startsWith(q)) return 0;
  if (n.split(/[\s\-(]+/).some(w => w.startsWith(q))) return 1;
  return n.includes(q) ? 2 : -1;
}

/* ---------- Place search ---------- */
// Photon (photon.komoot.io, OpenStreetMap data) is made for search-as-you-type.
const PLACE_TYPES = ['city', 'town', 'village', 'municipality', 'suburb', 'hamlet', 'island', 'borough', 'quarter'];
// Nicknames the map data doesn't know.
const CITY_ALIAS = { nyc: 'New York', 'new york city': 'New York', 'ny city': 'New York', manhattan: 'New York', sf: 'San Francisco',
  'san fran': 'San Francisco', dc: 'Washington', 'washington dc': 'Washington', 'washington d.c.': 'Washington', saigon: 'Ho Chi Minh City', hcmc: 'Ho Chi Minh City',
  bkk: 'Bangkok', kl: 'Kuala Lumpur', cdmx: 'Mexico City', 'ciudad de mexico': 'Mexico City', bombay: 'Mumbai', calcutta: 'Kolkata', peking: 'Beijing',
  bsas: 'Buenos Aires', jogja: 'Yogyakarta', jogjakarta: 'Yogyakarta' };
async function photon(q, cc) {
  let u = 'https://photon.komoot.io/api/?limit=15&lang=en&osm_tag=place&q=' + encodeURIComponent(q);
  if (cc) u += '&countrycode=' + cc.toUpperCase();
  const r = await fetch(u); if (!r.ok) throw new Error('search');
  return (await r.json()).features.filter(f => PLACE_TYPES.includes(f.properties.osm_value)).map(f => {
    const p = f.properties, c = (p.countrycode || '').toLowerCase();
    return { city: p.name, region: p.state || '', country: countryName(c) || p.country || '', cc: c,
      lat: +f.geometry.coordinates[1].toFixed(5), lng: +f.geometry.coordinates[0].toFixed(5) };
  });
}
async function searchPlaces(q, cc) {
  const nq = norm(q).trim().replace(/\s+/g, ' ');
  const tries = [CITY_ALIAS[nq] || q];
  const short = q.replace(/\s+(city|town|village|stadt)$/i, '').trim();   // "Panama City" stays first, "Ubud town" → "Ubud"
  if (short && short !== tries[0]) tries.push(short);
  let res = [];
  for (const t of tries) { res = res.concat(await photon(t, cc)); if (res.length >= 3) break; }
  const seen = new Set();
  return res.filter(x => { const k = norm(x.city + '|' + x.region + '|' + x.cc); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
}
// For saving a typed town: try harder (also OpenStreetMap Nominatim, one single request).
async function geocodeOne(city, cc) {
  try { const r = await searchPlaces(city, cc); if (r.length) return r[0]; } catch (e) {}
  const q = (CITY_ALIAS[norm(city).trim()] || city);
  let u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&accept-language=en&q=' + encodeURIComponent(q);
  if (cc) u += '&countrycodes=' + cc;
  const r = await fetch(u); if (!r.ok) throw new Error('geocode');
  const x = (await r.json())[0];
  return x ? Object.assign(placeFrom(x), { city }) : null;
}
async function countryBounds(cc) {
  const u = `https://photon.komoot.io/api/?limit=1&lang=en&osm_tag=place:country&countrycode=${cc.toUpperCase()}&q=${encodeURIComponent(countryName(cc))}`;
  const r = await fetch(u); if (!r.ok) return null;
  const f = (await r.json()).features[0]; if (!f) return null;
  const e = f.properties.extent; // [minLon, maxLat, maxLon, minLat]
  const c = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
  return { center: c, bounds: e ? [[e[3], e[0]], [e[1], e[2]]] : [c, c] };
}

/* ---------- Combobox: type or pick ---------- */
function combo(input, source, onPick) {
  const wrap = input.parentNode;
  const list = document.createElement('div'); list.className = 'clist'; list.hidden = true; wrap.appendChild(list);
  let items = [], idx = -1, seq = 0;
  const selectable = () => items.map((it, i) => it.head ? -1 : i).filter(i => i >= 0);
  const draw = () => {
    list.innerHTML = items.map((it, i) => it.head ? `<div class="chead">${esc(it.head)}</div>` : `<button type="button" data-i="${i}" class="${i === idx ? 'on' : ''}">${it.html}</button>`).join('');
    list.hidden = !items.length;
    $$('button', list).forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => pick(+b.dataset.i); });
    const on = $('button.on', list); if (on) on.scrollIntoView({ block: 'nearest' });
  };
  const pick = i => { const it = items[i]; if (!it || it.head) return; list.hidden = true; onPick(it); };
  const update = () => { const my = ++seq; source(input.value.trim(), res => { if (my !== seq || document.activeElement !== input) return; items = res; idx = -1; draw(); }); };
  input.addEventListener('focus', update);
  input.addEventListener('input', update);
  input.addEventListener('blur', () => setTimeout(() => { list.hidden = true; }, 200));
  input.addEventListener('keydown', e => {
    const s = selectable();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!s.length) return;
      const pos = s.indexOf(idx); idx = s[e.key === 'ArrowDown' ? Math.min(s.length - 1, pos + 1) : Math.max(0, pos - 1)]; draw();
    } else if (e.key === 'Enter') { if (!list.hidden && s.length) { e.preventDefault(); pick(idx >= 0 ? idx : s[0]); } }
    else if (e.key === 'Escape') list.hidden = true;
  });
  const btn = $('.cbtn', wrap);
  if (btn) { btn.onmousedown = e => e.preventDefault(); btn.onclick = () => { if (document.activeElement === input && !list.hidden) list.hidden = true; else { input.focus(); update(); } }; }
}
function placeFrom(r) {
  const a = r.address || {}, cc = (a.country_code || '').toLowerCase();
  return {
    city: a.city || a.town || a.village || a.municipality || a.hamlet || a.suburb || a.county || r.name || '',
    region: a.state || a.region || a.province || '',
    country: countryName(cc) || a.country || '', cc,
    lat: +(+r.lat).toFixed(5), lng: +(+r.lon).toFixed(5)
  };
}

// Countries matching what someone typed (English or German names, nicknames like "USA").
function matchCountries(q) {
  const nq = norm(q).trim();
  const al = ALIAS[nq] ? COUNTRIES.filter(c => c.cc === ALIAS[nq]) : [];
  const score = c => { const s = [rank(c.name, nq), c.de ? rank(c.de, nq) + 0.5 : -1].filter(v => v >= 0); return s.length ? Math.min(...s) : -1; };
  const hits = COUNTRIES.map(c => [c, score(c)]).filter(x => x[1] >= 0)
    .sort((a, b) => a[1] - b[1] || a[0].name.localeCompare(b[0].name)).map(x => x[0]);
  return [...al, ...hits.filter(c => !al.includes(c))];
}
