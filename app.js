/* Pinpals – the people we meet along the way.
   Prototype: data is stored on this device (localStorage). Supabase sync comes next. */
(function () {
'use strict';

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const isWide = () => matchMedia('(min-width: 900px)').matches;
const flag = cc => cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : '🌍';
const fmtDate = d => { if (!d) return ''; const x = new Date(d + 'T12:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const fmtBday = d => { if (!d) return ''; const x = new Date(d + 'T12:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const KNOWN = { lena: 'Lena', ramon: 'Ramon', both: 'Both of us' };

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}
function distKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtKm = km => km < 1 ? '< 1 km' : km < 100 ? Math.round(km) + ' km' : Math.round(km / 10) * 10 + ' km';

/* ---------- Icons ---------- */
const I = {
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4v-9Z"/></svg>',
  meet: '<svg viewBox="0 0 24 24"><path d="M7 11c-1.8-1.6-3-3-3-5a3 3 0 0 1 5.5-1.6A3 3 0 0 1 15 6c0 2-1.2 3.4-3 5"/><path d="M3 21c.6-3 2.6-5 5-5h8c2.4 0 4.4 2 5 5"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  cake: '<svg viewBox="0 0 24 24"><path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7Z"/><path d="M4 15c2 1.5 3 1.5 4 0s2-1.5 4 0 3 1.5 4 0 2-1.5 4 0M12 11V7"/><path d="M12 3.5c.8.9.8 1.7 0 2.5-.8-.8-.8-1.6 0-2.5Z"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4h8l9.5 9.5-8 8L3 12Z"/><circle cx="7.5" cy="8" r="1.4"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5z"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4"/></svg>',
  wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z"/><path d="M9 9.5c0 2.5 2.5 5 5 5l1.2-1.3-1.9-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-1.9L9 9.5Z"/></svg>',
  ig: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>',
  fb: '<svg viewBox="0 0 24 24"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 6 8-6"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6.5 3.5h3l1.5 4.5-2 1.5a10 10 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  locate: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="7.5"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
};

/* ---------- Storage ---------- */
const KEY = 'pinpals.people.v1', SKEY = 'pinpals.settings.v1';
const Store = {
  people: [],
  settings: {},
  load() {
    try { this.people = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { this.people = null; }
    try { this.settings = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { this.settings = {}; }
    if (!this.people) this.people = [];
  },
  save() { localStorage.setItem(KEY, JSON.stringify(this.people)); },
  saveSettings() { localStorage.setItem(SKEY, JSON.stringify(this.settings)); },
  get(id) { return this.people.find(p => p.id === id); },
  upsert(p) {
    p.updated = new Date().toISOString();
    const i = this.people.findIndex(x => x.id === p.id);
    if (i >= 0) this.people[i] = p; else { p.created = p.updated; this.people.push(p); }
    this.save(); Sync.mark(p.id);
  },
  remove(id) { this.people = this.people.filter(p => p.id !== id); this.save(); Sync.mark(id); },
  clear() { this.people = []; this.save(); },
  countries() {
    const m = new Map();
    this.people.forEach(p => { if (p.country) m.set(p.country, p.cc || (m.get(p.country) || '')); });
    return [...m].sort((a, b) => a[0].localeCompare(b[0]));
  },
  tags() {
    const s = new Set(); this.people.forEach(p => (p.tags || []).forEach(t => s.add(t)));
    return [...s].sort((a, b) => a.localeCompare(b));
  }
};

/* ---------- Supabase sync ---------- */
const SUPA_URL = 'https://biycqurbppoqhzlertxt.supabase.co';
const SUPA_KEY = 'sb_publishable_xdhhjT7de6xs8f9952IdgA_Oi19k24u'; // public key – data is protected by login + row level security
const sb = window.supabase ? window.supabase.createClient(SUPA_URL, SUPA_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'pinpals.auth' }
}) : null;
const PKEY = 'pinpals.pending.v1', CKEY = 'pinpals.cursor.v1', LKEY = 'pinpals.lastsync.v1';

const Sync = {
  pending: (() => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } })(),
  cursor: localStorage.getItem(CKEY) || '',
  last: localStorage.getItem(LKEY) || '',
  state: 'idle', error: '', busy: false, again: false, channel: null, on: false,
  savePending() { localStorage.setItem(PKEY, JSON.stringify(this.pending)); },
  count() { return Object.keys(this.pending).length; },
  mark(id) { this.pending[id] = Date.now() + Math.random(); this.savePending(); this.schedule(); },
  schedule(ms = 300) { if (!this.on) return; clearTimeout(this.t); this.t = setTimeout(() => this.run(), ms); },
  setState(s, err = '') { this.state = s; this.error = err; if (route === 'settings') renderSyncCard(); },
  async run() {
    if (!this.on || !sb) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true; this.setState('syncing');
    try {
      await this.push(); await this.pull();
      this.last = new Date().toISOString(); localStorage.setItem(LKEY, this.last);
      this.setState('ok');
      fixMissingPins();
    } catch (e) {
      console.warn('Sync failed', e);
      this.setState(navigator.onLine ? 'error' : 'offline', e && e.message || String(e));
    }
    this.busy = false;
    if (this.again) { this.again = false; this.run(); }
  },
  async push() {
    const snap = Object.assign({}, this.pending), ids = Object.keys(snap);
    if (!ids.length) return;
    const rows = ids.map(id => {
      const p = Store.get(id);
      if (!p) return { id, data: { id }, deleted: true };
      const d = Object.assign({}, p); delete d._d; delete d.sample;
      return { id, data: d, deleted: false };
    });
    for (let i = 0; i < rows.length; i += 50) {
      const { error } = await sb.from('people').upsert(rows.slice(i, i + 50));
      if (error) throw error;
    }
    ids.forEach(id => { if (this.pending[id] === snap[id]) delete this.pending[id]; });
    this.savePending();
  },
  async pull() {
    let changed = false;
    for (;;) {
      let q = sb.from('people').select('id,data,deleted,updated_at').order('updated_at', { ascending: true }).limit(500);
      if (this.cursor) q = q.gt('updated_at', this.cursor);
      const { data, error } = await q;
      if (error) throw error;
      data.forEach(r => { if (this.apply(r)) changed = true; this.cursor = r.updated_at; });
      localStorage.setItem(CKEY, this.cursor);
      if (data.length < 500) break;
    }
    if (changed) { Store.save(); remoteChanged(); }
  },
  apply(r) {
    if (!r || !r.id || this.pending[r.id]) return false; // own unsent change wins
    const i = Store.people.findIndex(p => p.id === r.id);
    if (r.deleted) { if (i >= 0) { Store.people.splice(i, 1); return true; } return false; }
    const p = Object.assign({}, r.data, { id: r.id });
    if (i >= 0) { if (JSON.stringify(Store.people[i]) === JSON.stringify(p)) return false; Store.people[i] = p; }
    else Store.people.push(p);
    return true;
  },
  start() {
    if (this.on || !sb) return;
    this.on = true;
    this.run();
    this.channel = sb.channel('people-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'people' }, payload => {
        if (this.apply(payload.new)) { Store.save(); remoteChanged(); }
      })
      .subscribe(status => { if (status === 'SUBSCRIBED') this.schedule(0); });
    window.addEventListener('online', () => this.schedule(0));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.schedule(0); });
    setInterval(() => { if (!document.hidden) this.schedule(0); }, 5 * 60 * 1000);
  },
  stop() {
    this.on = false;
    if (this.channel) { sb.removeChannel(this.channel); this.channel = null; }
    this.pending = {}; this.cursor = ''; this.last = '';
    [PKEY, CKEY, LKEY].forEach(k => localStorage.removeItem(k));
  }
};

// Someone else changed something: redraw, but never while a form is open.
function remoteChanged() {
  const wasEmpty = !$$('.leaflet-marker-icon').length;
  if (route === 'edit' || route === 'new') { updateMarkers(filtered()); return; }
  if (wasEmpty) firstFit = false;
  const top = $('#panel').scrollTop;
  if (route === 'p') { const id = location.hash.split('/')[2]; if (Store.get(id)) renderDetail(id); else location.hash = '#/people'; }
  else if (route === 'settings') renderSettings();
  else if (route === 'people' || (route === 'map' && isWide())) { const f = document.activeElement && document.activeElement.classList.contains('q'); renderList(); if (f) { const q = $('#panel .q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  else refresh();
  $('#panel').scrollTop = top;
  updateMarkers(filtered()); tryFirstFit();
}

/* ---------- Login ---------- */
let user = null;
function renderLogin(msg) {
  document.body.className = 'route-login';
  $('#panel').innerHTML = `
    <div class="login">
      <img src="icon.svg" alt="" class="logo">
      <h1>Pinpals</h1>
      <p class="muted">The people we meet along the way.</p>
      <form class="card form" id="login">
        <div class="field"><label for="em">Email</label><input class="input" id="em" type="email" autocomplete="username" required></div>
        <div class="field"><label for="pw">Password</label><input class="input" id="pw" type="password" autocomplete="current-password" required></div>
        <div class="err" id="lerr">${esc(msg || '')}</div>
        <button class="btn block" type="submit" id="lbtn">Sign in</button>
      </form>
      <p class="small muted">Only for Lena &amp; Ramon.</p>
    </div>`;
  $('#login').onsubmit = async e => {
    e.preventDefault();
    if (!sb) { $('#lerr').textContent = 'No internet – please try again when you are online.'; return; }
    const b = $('#lbtn'); b.disabled = true; b.textContent = 'Signing in…'; $('#lerr').textContent = '';
    const { data, error } = await sb.auth.signInWithPassword({ email: $('#em').value.trim(), password: $('#pw').value });
    if (error) {
      b.disabled = false; b.textContent = 'Sign in';
      $('#lerr').textContent = /invalid/i.test(error.message) ? 'Email or password is not right.' : error.message;
      return;
    }
    startApp(data.user);
  };
}
async function signOut() {
  if (Sync.count() && !confirm(`${Sync.count()} change(s) are not synced yet and will be lost. Sign out anyway?`)) return;
  if (!Sync.count() && !confirm('Sign out on this device? Your people stay safe online.')) return;
  Sync.stop(); Store.clear();
  try { await sb.auth.signOut(); } catch (e) { localStorage.removeItem('pinpals.auth'); }
  user = null; firstFit = false; updateMarkers([]);
  location.hash = '#/map'; renderLogin();
}

/* ---------- Filters ---------- */
const F = { q: '', country: '', tag: '', by: '' };
let near = null; // {lat,lng} when "Near me" is active

function haystack(p) {
  return norm([p.name, p.city, p.region, p.country, p.metPlace, p.notes, (p.tags || []).join(' '),
    p.instagram, p.facebook, p.email, p.whatsapp, p.phone, KNOWN[p.knownBy]].join(' '));
}
function filtered() {
  const words = norm(F.q).split(/\s+/).filter(Boolean);
  let list = Store.people.filter(p => {
    if (F.country && p.country !== F.country) return false;
    if (F.tag && !(p.tags || []).includes(F.tag)) return false;
    if (F.by && !(p.knownBy === F.by || p.knownBy === 'both')) return false;
    if (words.length) { const h = haystack(p); if (!words.every(w => h.includes(w))) return false; }
    return true;
  });
  if (near) {
    list.forEach(p => { p._d = p.lat != null ? distKm(near, p) : Infinity; });
    list.sort((a, b) => a._d - b._d);
  } else list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

/* ---------- Avatars ---------- */
const COLORS = ['#2F5A2D', '#E08A63', '#C9963A', '#7C9A72', '#B5543A', '#5E7C8C', '#9C7A54', '#6E8B5E'];
function initials(n) { const w = String(n || '?').trim().split(/\s+/); return ((w[0] || '')[0] || '?') + (w.length > 1 ? w[w.length - 1][0] : ''); }
function color(n) { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; }
function avatar(p, cls = '') {
  if (p.photo) return `<div class="av ${cls}" style="background-image:url('${p.photo}')"></div>`;
  return `<div class="av ${cls}" style="background:${color(p.name)}">${esc(initials(p.name).toUpperCase())}</div>`;
}

/* ---------- Contact links ---------- */
const digits = s => String(s || '').replace(/[^\d+]/g, '').replace(/^00/, '+');
const handle = s => String(s || '').trim().replace(/^https?:\/\/(www\.)?(instagram|facebook)\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
const links = {
  whatsapp: v => 'https://wa.me/' + digits(v).replace('+', ''),
  phone: v => 'tel:' + digits(v),
  instagram: v => 'https://instagram.com/' + handle(v),
  facebook: v => /^https?:/i.test(v) ? v : 'https://facebook.com/' + handle(v),
  email: v => 'mailto:' + v.trim(),
  other: v => /^https?:/i.test(v) ? v : 'https://' + v.trim()
};
const CHANNELS = [
  ['whatsapp', 'WhatsApp', I.wa, 'wa'], ['instagram', 'Instagram', I.ig, 'ig'], ['facebook', 'Facebook', I.fb, 'fb'],
  ['email', 'Email', I.mail, 'mail'], ['phone', 'Call', I.phone, 'tel'], ['other', 'Link', I.link, 'web']
];

/* ---------- Map ---------- */
let map, cluster, meMarker, firstFit = false;
function initMap() {
  if (map || !window.L) return;
  map = L.map('map', { zoomControl: false, worldCopyJump: true, minZoom: 1 }).setView([20, 30], 2);
  L.tileLayer(TILES, {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> '
  }).addTo(map);
  cluster = L.markerClusterGroup({
    showCoverageOnHover: false, maxClusterRadius: 50, spiderfyDistanceMultiplier: 1.6,
    iconCreateFunction: c => L.divIcon({ html: `<div class="cluster">${c.getChildCount()}</div>`, className: '', iconSize: [46, 46] })
  });
  cluster.on('clusterclick', e => {
    // Same town: show a list instead of zooming forever
    const ms = e.layer.getAllChildMarkers();
    const b = e.layer.getBounds();
    if (map.getZoom() >= 12 || b.getNorthEast().distanceTo(b.getSouthWest()) < 3000) {
      L.popup({ maxWidth: 260 }).setLatLng(e.layer.getLatLng()).setContent(popupHtml(ms.map(m => m.person))).openOn(map);
    }
  });
  cluster.options.zoomToBoundsOnClick = true;
  map.addLayer(cluster);

  const ctl = document.createElement('div');
  ctl.className = 'mapctl';
  ctl.innerHTML = `<button class="iconbtn" id="btnNear" title="Who lives near me?">${I.locate}</button>
                   <button class="iconbtn" id="btnFit" title="Show everyone">${I.globe}</button>`;
  $('#mapwrap').appendChild(ctl);
  $('#btnNear').onclick = toggleNear;
  $('#btnFit').onclick = () => fitAll(true);
  L.DomEvent.disableClickPropagation(ctl);
}
function popupHtml(people) {
  return `<div class="pop">${people.map(p => `<a class="p" href="#/p/${p.id}">${avatar(p)}<div><b>${esc(p.name)}</b><span>${esc([p.city, p.country].filter(Boolean).join(', '))}</span></div></a>`).join('')}</div>`;
}
function updateMarkers(list) {
  if (!map) return;
  cluster.clearLayers();
  list.filter(p => p.lat != null && p.lng != null).forEach(p => {
    const m = L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: '', html: `<div class="pin">${avatar(p)}</div>`, iconSize: [40, 47], iconAnchor: [20, 47], popupAnchor: [0, -44] }),
      title: p.name
    });
    m.person = p;
    m.bindPopup(() => popupHtml([p]));
    cluster.addLayer(m);
  });
  tryFirstFit();
}
function tryFirstFit() {
  if (firstFit || !map || !$("#map").offsetWidth) return;
  map.invalidateSize(); firstFit = true; fitAll(false);
}
function fitAll(animate) {
  const pts = filtered().filter(p => p.lat != null).map(p => [p.lat, p.lng]);
  if (!pts.length) return map.setView([20, 30], 2);
  if (pts.length === 1) return map.setView(pts[0], 10, { animate });
  map.fitBounds(pts, { paddingTopLeft: [40, isWide() ? 40 : 130], paddingBottomRight: [40, isWide() ? 40 : 110], animate, maxZoom: 10 });
}
function getPosition() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('No GPS'));
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), rej, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  });
}
async function toggleNear() {
  if (near) {
    near = null; if (meMarker) { meMarker.remove(); meMarker = null; }
    refresh(); toast('Showing everyone'); return;
  }
  toast('Finding your location…');
  try {
    near = await getPosition();
    if (map) {
      if (meMarker) meMarker.remove();
      meMarker = L.marker([near.lat, near.lng], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18] }), interactive: false, zIndexOffset: 1000 }).addTo(map);
      map.flyTo([near.lat, near.lng], 8, { duration: 1.2 });
    }
    refresh();
    toast('Sorted by distance from you');
  } catch (e) { near = null; toast('Location not available'); }
}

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

// People whose town has no pin yet (e.g. saved without internet): find it in the background.
const pinTried = new Set();
async function fixMissingPins() {
  const todo = Store.people.filter(p => p.city && p.lat == null && !pinTried.has(p.id)).slice(0, 10);
  for (const p of todo) {
    pinTried.add(p.id);
    try {
      const fc = findCountry(p.country || '');
      const r = await geocodeOne(p.city, fc ? fc.cc : p.cc || '');
      const cur = Store.get(p.id);
      if (r && cur && cur.lat == null && cur.city === p.city) {
        Object.assign(cur, { lat: r.lat, lng: r.lng, cc: r.cc || cur.cc, region: cur.region || r.region, country: cur.country || r.country });
        if (fc) cur.country = fc.name;
        Store.upsert(cur); remoteChanged();
      }
    } catch (e) { pinTried.delete(p.id); return; } // offline: try again next time
    await new Promise(res => setTimeout(res, 1200));
  }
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
async function reverse(lat, lng) {
  const u = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=12&accept-language=en&lat=${lat}&lon=${lng}`;
  const r = await fetch(u); if (!r.ok) throw new Error('reverse');
  const x = await r.json(); const p = placeFrom(x); p.lat = +lat.toFixed(5); p.lng = +lng.toFixed(5); return p;
}

/* ---------- Filter bar (shared by list + map) ---------- */
function filterBarHtml() {
  const cs = Store.countries(), ts = Store.tags();
  return `
  <div class="search ${F.q ? 'has' : ''}">${I.search}
    <input type="search" class="q" placeholder="Name, city, country, notes…" value="${esc(F.q)}" autocomplete="off">
    <button class="clear" aria-label="Clear">${I.x}</button>
  </div>
  <div class="chips">
    <button class="chip near ${near ? 'on' : ''}">${near ? '📍 Near me' : '📍 Near me'}</button>
    <label class="chip sel ${F.country ? 'on' : ''}"><select class="f-country"><option value="">All countries</option>${cs.map(([c, cc]) => `<option value="${esc(c)}" ${F.country === c ? 'selected' : ''}>${flag(cc)} ${esc(c)}</option>`).join('')}</select>${I.down}</label>
    <label class="chip sel ${F.tag ? 'on' : ''}"><select class="f-tag"><option value="">All tags</option>${ts.map(t => `<option ${F.tag === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${I.down}</label>
    <label class="chip sel ${F.by ? 'on' : ''}"><select class="f-by"><option value="">Met by anyone</option><option value="lena" ${F.by === 'lena' ? 'selected' : ''}>Lena knows</option><option value="ramon" ${F.by === 'ramon' ? 'selected' : ''}>Ramon knows</option></select>${I.down}</label>
  </div>`;
}
function bindFilterBar(el) {
  const inp = $('.q', el), box = $('.search', el);
  inp.oninput = () => { F.q = inp.value; box.classList.toggle('has', !!F.q); syncOtherBars(el); refresh(); };
  $('.clear', el).onclick = () => { inp.value = ''; F.q = ''; box.classList.remove('has'); syncOtherBars(el); refresh(); inp.focus(); };
  $('.near', el).onclick = toggleNear;
  [['f-country', 'country'], ['f-tag', 'tag'], ['f-by', 'by']].forEach(([c, k]) => {
    const s = $('.' + c, el); s.onchange = () => { F[k] = s.value; s.parentNode.classList.toggle('on', !!s.value); syncOtherBars(el); refresh(); if (map) fitAll(true); };
  });
}
function syncOtherBars(src) {
  $$('.fbar').forEach(el => {
    if (el === src) return;
    el.innerHTML = filterBarHtml(); bindFilterBar(el);
  });
}

/* ---------- Views ---------- */
let route = 'map';
function setTab(t) {
  $$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === t));
}

function renderList() {
  const panel = $('#panel');
  panel.innerHTML = `
    <div class="head"><div><h1>People</h1><div class="sub" id="count"></div></div></div>
    <div class="fbar">${filterBarHtml()}</div>
    <div id="results"></div>`;
  bindFilterBar($('.fbar', panel));
  refresh();
}
function renderResults() {
  const box = $('#results'); if (!box) return;
  const list = filtered();
  const c = $('#count'); if (c) {
    const nC = new Set(Store.people.map(p => p.country).filter(Boolean)).size;
    c.textContent = `${Store.people.length} people · ${nC} countries`;
  }
  if (!Store.people.length) {
    box.innerHTML = `<div class="empty"><h2>No one here yet</h2><p>Add the first person you met.</p><a class="btn" href="#/new">Add someone</a></div>`; return;
  }
  if (!list.length) { box.innerHTML = `<div class="empty"><h2>Nobody found</h2><p>Try a different search or filter.</p></div>`; return; }

  const row = p => `<a class="row" href="#/p/${p.id}">${avatar(p)}
      <div class="info"><div class="name">${esc(p.name)}</div>
      <div class="meta">${esc([p.city, near ? p.country : ''].filter(Boolean).join(', ') || 'No location')}${p.metPlace ? ' · met: ' + esc(p.metPlace) : ''}</div></div>
      ${near && isFinite(p._d) ? `<div class="dist">${fmtKm(p._d)}</div>` : `<div class="chan">${CHANNELS.filter(c => p[c[0]]).slice(0, 3).map(c => c[2]).join('')}</div>`}
    </a>`;

  if (near) { box.innerHTML = `<div class="group"><h3>Closest to you</h3><div class="rows">${list.map(row).join('')}</div></div>`; return; }
  const groups = new Map();
  list.forEach(p => { const k = p.country || 'Unknown'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
  box.innerHTML = [...groups].sort((a, b) => a[0] === 'Unknown' ? 1 : b[0] === 'Unknown' ? -1 : a[0].localeCompare(b[0])).map(([k, ps]) =>
    `<div class="group"><h3><span class="flag">${flag(ps[0].cc)}</span>${esc(k)} · ${ps.length}</h3><div class="rows">${ps.sort((a, b) => (a.city || '').localeCompare(b.city || '') || a.name.localeCompare(b.name)).map(row).join('')}</div></div>`
  ).join('');
}
function refresh() {
  renderResults();
  updateMarkers(filtered());
  $$('.chip.near').forEach(b => b.classList.toggle('on', !!near));
}

function renderMapBar() {
  const bar = $('#mapbar');
  if (isWide()) { bar.innerHTML = ''; return; }
  bar.innerHTML = `<div class="fbar">${filterBarHtml()}</div>`;
  bindFilterBar($('.fbar', bar));
}

function renderDetail(id) {
  const p = Store.get(id);
  if (!p) { location.hash = '#/people'; return; }
  const loc = [p.city, p.region, p.country].filter(Boolean).join(', ');
  const acts = CHANNELS.filter(c => p[c[0]]).map(([k, label, ic, cls]) =>
    `<a class="act ${cls}" href="${esc(links[k](p[k]))}" target="_blank" rel="noopener"><span class="ic">${ic}</span>${label}</a>`).join('');
  const contactRows = CHANNELS.filter(c => p[c[0]]).map(([k, label, ic]) =>
    `<div class="kv">${ic}<div><div class="k">${label === 'Call' ? 'Phone' : label}</div><div class="v"><a href="${esc(links[k](p[k]))}" target="_blank" rel="noopener">${esc(k === 'instagram' ? '@' + handle(p[k]) : p[k])}</a></div></div></div>`).join('');

  $('#panel').innerHTML = `
    <div class="topbar">
      <button class="iconbtn" id="back" aria-label="Back">${I.back}</button>
      <a class="iconbtn" href="#/edit/${p.id}" aria-label="Edit">${I.edit}</a>
    </div>
    <div class="hero">${avatar(p, 'big')}<h1>${esc(p.name)}</h1>
      <div class="loc">${p.cc ? flag(p.cc) + ' ' : ''}${esc(loc || 'No location yet')}</div></div>
    ${acts ? `<div class="actions">${acts}</div>` : ''}
    <div class="card">
      <div class="kv">${I.home}<div style="flex:1"><div class="k">Lives in</div><div class="v">${esc(loc || '—')}</div>
        ${p.lat != null ? '<div class="minimap" id="minimap"></div>' : `<a class="nopin" href="#/edit/${p.id}">${I.pin}<span>Not on the map yet – tap here and choose the town from the list.</span></a>`}</div></div>
    </div>
    <div class="card">
      ${p.metPlace ? `<div class="kv">${I.meet}<div><div class="k">Where we met</div><div class="v">${esc(p.metPlace)}</div></div></div>` : ''}
      ${p.metDate ? `<div class="kv">${I.cal}<div><div class="k">When</div><div class="v">${fmtDate(p.metDate)}</div></div></div>` : ''}
      <div class="kv">${I.meet}<div><div class="k">Who knows them</div><div class="v">${KNOWN[p.knownBy] || '—'}</div></div></div>
      ${p.birthday ? `<div class="kv">${I.cake}<div><div class="k">Birthday</div><div class="v">${fmtBday(p.birthday)}</div></div></div>` : ''}
      ${(p.tags || []).length ? `<div class="kv">${I.tag}<div><div class="k">Tags</div><div class="tags">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div></div></div>` : ''}
    </div>
    ${p.notes ? `<div class="card"><div class="kv">${I.note}<div><div class="k">Notes</div><div class="v notes">${esc(p.notes)}</div></div></div></div>` : ''}
    ${contactRows ? `<div class="card">${contactRows}</div>` : ''}
    <div class="btnrow"><a class="btn soft" href="#/edit/${p.id}">${I.edit} Edit</a></div>`;

  $('#back').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/people');
  if (p.lat != null && window.L) {
    const mm = L.map('minimap', { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false })
      .setView([p.lat, p.lng], 10);
    L.tileLayer(TILES, { maxZoom: 19 }).addTo(mm);
    L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="pin">${avatar(p)}</div>`, iconSize: [40, 47], iconAnchor: [20, 47] }) }).addTo(mm);
  }
  if (map && p.lat != null && isWide()) map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 9), { duration: .8 });
}

/* ---------- Form ---------- */
function resizePhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const S = 480, s = Math.min(1, S / Math.min(img.width, img.height));
      const w = Math.round(img.width * s), h = Math.round(img.height * s);
      const side = Math.min(w, h), c = document.createElement('canvas');
      c.width = c.height = side;
      c.getContext('2d').drawImage(img, -(w - side) / 2, -(h - side) / 2, w, h);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = rej; img.src = url;
  });
}

function renderForm(id) {
  const orig = id ? Store.get(id) : null;
  if (id && !orig) { location.hash = '#/people'; return; }
  const p = orig ? JSON.parse(JSON.stringify(orig)) : { id: uid(), tags: [], knownBy: 'both' };
  const allTags = [...new Set([...Store.tags(), 'local', 'traveller', 'host', 'work', 'friend', 'diving', 'surf'])].sort();
  let formMap, formMarker;

  const v = k => esc(p[k] || '');
  $('#panel').innerHTML = `
    <div class="topbar"><button class="iconbtn" id="cancel" aria-label="Cancel">${I.x}</button><button class="btn small" type="submit" form="f">${I.check} Save</button></div>
    <div class="head"><div><h1>${orig ? 'Edit' : 'New person'}</h1></div></div>
    <form class="form" id="f" autocomplete="off">
      <div class="card">
        <div class="field photo"><div id="ph">${avatar(p)}</div>
          <div class="btns"><label class="btn soft small">${I.camera} Photo<input type="file" accept="image/*" id="photo" hidden></label>
          ${p.photo ? '<button type="button" class="btn ghost small" id="rmphoto">Remove</button>' : ''}</div></div>
        <div class="field"><label for="name">Name</label><input class="input" id="name" required value="${v('name')}" placeholder="First and last name"></div>
      </div>

      <div class="card">
        <h2>Where do they live?</h2>
        <div class="field"><label for="country">Country</label>
          <div class="combo"><span class="cflag" id="cflag">${p.cc ? flag(p.cc) : I.globe}</span><input class="input" id="country" value="${v('country')}" placeholder="Type or choose a country" autocomplete="off" autocapitalize="words"><button type="button" class="cbtn" tabindex="-1" aria-label="Show countries">${I.down}</button></div></div>
        <div class="field"><label for="city">Town / city</label>
          <div class="combo"><span class="cflag">${I.pin}</span><input class="input" id="city" value="${v('city')}" placeholder="Type or choose a town" autocomplete="off" autocapitalize="words"><button type="button" class="cbtn" tabindex="-1" aria-label="Show towns">${I.down}</button></div></div>
        <div class="picked" id="picked" ${p.lat == null ? 'hidden' : ''}>${I.check}<span></span></div>
        <div class="formmap" id="formmap"></div>
        <div class="hint">Tap the map or drag the pin to move it.</div>
        <button type="button" class="btn ghost small" id="here" style="margin-top:12px">${I.locate} They live right here</button>
      </div>

      <div class="card">
        <h2>How we met</h2>
        <div class="field"><label for="metPlace">Where we met</label><input class="input" id="metPlace" value="${v('metPlace')}" placeholder="e.g. Ferry to the Gili Islands"></div>
        <div class="two">
          <div class="field"><label for="metDate">When</label><input class="input" type="date" id="metDate" value="${v('metDate')}"></div>
          <div class="field"><label for="birthday">Birthday</label><input class="input" type="date" id="birthday" value="${v('birthday')}"></div>
        </div>
        <div class="field"><label>Who knows them</label>
          <div class="seg" id="knownBy">${Object.entries(KNOWN).map(([k, l]) => `<button type="button" data-v="${k}" class="${p.knownBy === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      </div>

      <div class="card">
        <h2>Contact</h2>
        ${[['whatsapp', I.wa, 'WhatsApp, with country code (+62…)', 'tel'], ['instagram', I.ig, 'Instagram username', 'text'], ['facebook', I.fb, 'Facebook name or link', 'text'],
           ['email', I.mail, 'Email', 'email'], ['phone', I.phone, 'Phone (if different)', 'tel'], ['other', I.link, 'Other link (TikTok, website…)', 'text']]
          .map(([k, ic, ph, t]) => `<div class="field"><div class="prefix"><span class="ic">${ic}</span><input id="${k}" type="${t}" placeholder="${ph}" value="${v(k)}" ${t === 'text' ? 'autocapitalize="off"' : ''}></div></div>`).join('')}
      </div>

      <div class="card">
        <h2>Remember</h2>
        <div class="field"><label for="tagsIn">Tags</label><input class="input" id="tagsIn" placeholder="Type a tag and press Enter" enterkeyhint="done">
          <div class="tagpick" id="tagpick"></div></div>
        <div class="field"><label for="notes">Notes</label><textarea class="input" id="notes" placeholder="What do you want to remember about them?">${v('notes')}</textarea></div>
      </div>

      <div class="savebar"><button class="btn" type="submit">${I.check} Save</button></div>
      ${orig ? `<button type="button" class="btn danger block" id="del" style="margin-top:14px">Delete ${esc(orig.name)}</button>` : ''}
    </form>`;

  const back = () => orig ? (location.hash = '#/p/' + orig.id) : history.length > 1 ? history.back() : (location.hash = '#/people');
  $('#cancel').onclick = back;

  // Photo
  const drawPhoto = () => { $('#ph').innerHTML = avatar({ name: $('#name').value || p.name || '?', photo: p.photo }); };
  $('#photo').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { p.photo = await resizePhoto(f); drawPhoto(); } catch (err) { toast('Could not read the photo'); }
  };
  if ($('#rmphoto')) $('#rmphoto').onclick = () => { delete p.photo; drawPhoto(); $('#rmphoto').remove(); };
  $('#name').oninput = () => { if (!p.photo) drawPhoto(); };

  // Known by
  $$('#knownBy button').forEach(b => b.onclick = () => { p.knownBy = b.dataset.v; $$('#knownBy button').forEach(x => x.classList.toggle('on', x === b)); });

  // Tags
  const drawTags = () => {
    const extra = p.tags.filter(t => !allTags.includes(t));
    $('#tagpick').innerHTML = [...allTags, ...extra].map(t => `<button type="button" class="${p.tags.includes(t) ? 'on' : ''}">${esc(t)}</button>`).join('');
    $$('#tagpick button').forEach(b => b.onclick = () => {
      const t = b.textContent; p.tags = p.tags.includes(t) ? p.tags.filter(x => x !== t) : [...p.tags, t]; drawTags();
    });
  };
  drawTags();
  const addTag = () => {
    const t = $('#tagsIn').value.trim().toLowerCase().replace(/,/g, '');
    if (t && !p.tags.includes(t)) p.tags.push(t);
    $('#tagsIn').value = ''; drawTags();
  };
  $('#tagsIn').onkeydown = e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } };
  $('#tagsIn').onblur = addTag;

  // Location
  const setPlace = (pl, move = true) => {
    Object.assign(p, { city: pl.city, region: pl.region, country: pl.country, cc: pl.cc, lat: pl.lat, lng: pl.lng });
    $('#city').value = pl.city || ''; $('#country').value = pl.country || '';
    $('#cflag').innerHTML = p.cc ? flag(p.cc) : I.globe;
    showPicked(); placeMarker(move);
  };
  const showPicked = () => {
    const el = $('#picked'), typed = $('#city').value.trim();
    const ok = p.lat != null && (!typed || norm(typed) === norm(p.city || ''));
    el.hidden = !ok && !typed;
    el.classList.toggle('warn', !ok);
    el.innerHTML = ok ? `${I.check}<span>Pin set: ${esc([p.city, p.region, p.country].filter(Boolean).join(', '))}</span>`
      : `${I.pin}<span>Not on the map yet – choose the town from the list or tap the map. When you save, Pinpals also looks it up.</span>`;
  };
  const placeMarker = move => {
    if (!formMap) return;
    if (p.lat == null) return;
    if (!formMarker) {
      formMarker = L.marker([p.lat, p.lng], { draggable: true }).addTo(formMap);
      formMarker.on('dragend', async () => { const ll = formMarker.getLatLng(); await pickAt(ll.lat, ll.lng, false); });
    } else formMarker.setLatLng([p.lat, p.lng]);
    if (move) formMap.setView([p.lat, p.lng], 10);
  };
  const pickAt = async (lat, lng, move) => {
    p.lat = +lat.toFixed(5); p.lng = +lng.toFixed(5); placeMarker(move);
    try { setPlace(await reverse(lat, lng), move); } catch (e) { showPicked(); toast('Pin set (no internet for the place name)'); }
  };
  if (window.L) {
    formMap = L.map('formmap', { zoomControl: false, attributionControl: false, worldCopyJump: true });
    L.tileLayer(TILES, { maxZoom: 19 }).addTo(formMap);
    if (p.lat != null) { formMap.setView([p.lat, p.lng], 10); placeMarker(false); showPicked(); }
    else formMap.setView([15, 30], 1);
    formMap.on('click', e => pickAt(e.latlng.lat, e.latlng.lng, false));
    setTimeout(() => formMap.invalidateSize(), 50);
  }
  // Country: type or pick
  const countryItem = c => ({ c, html: `<span class="fl">${flag(c.cc)}</span><b>${esc(c.name)}</b>` });
  combo($('#country'), (q, emit) => {
    const nq = norm(q);
    if (!nq || (p.cc && nq === norm(countryName(p.cc)))) {
      const mine = Store.countries().map(([name, cc]) => COUNTRIES.find(c => c.cc === cc) || { cc, name }).filter(c => c.cc);
      const res = [];
      if (mine.length) res.push({ head: 'Your countries' }, ...mine.map(countryItem));
      res.push({ head: 'All countries' }, ...COUNTRIES.map(countryItem));
      return emit(res);
    }
    const al = ALIAS[nq] ? COUNTRIES.filter(c => c.cc === ALIAS[nq]) : [];
    const hits = COUNTRIES.map(c => [c, Math.max(rank(c.name, nq), c.de ? (rank(c.de, nq) >= 0 ? rank(c.de, nq) + 0.5 : -1) : -1) < 0 ? -1 : Math.min(...[rank(c.name, nq), c.de ? rank(c.de, nq) + 0.5 : -1].filter(v => v >= 0))]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1] || a[0].name.localeCompare(b[0].name)).map(x => x[0]);
    const all = [...al, ...hits.filter(c => !al.includes(c))];
    emit(all.length ? all.map(countryItem) : [{ head: 'No country found – just keep typing' }]);
  }, async it => {
    const changed = it.c.cc !== p.cc;
    p.country = it.c.name; p.cc = it.c.cc;
    $('#country').value = it.c.name; $('#cflag').innerHTML = flag(it.c.cc);
    if (changed && p.city) { p.city = ''; p.region = ''; delete p.lat; delete p.lng; $('#city').value = ''; if (formMarker) { formMarker.remove(); formMarker = null; } showPicked(); }
    $('#city').focus();
    if (changed && formMap) { try { const b = await countryBounds(it.c.cc); if (b && p.lat == null) formMap.fitBounds(b.bounds, { maxZoom: 7 }); } catch (e) {} }
  });
  $('#country').addEventListener('input', () => { const c = findCountry($('#country').value); $('#cflag').innerHTML = c ? flag(c.cc) : I.globe; });

  // Town / city: your places + live suggestions
  let cityTimer;
  const cityItem = pl => ({ pl, html: `<span class="fl">${flag(pl.cc)}</span><span><b>${esc(pl.city)}</b><small>${esc([pl.region, pl.country].filter(Boolean).join(', '))}</small></span>` });
  combo($('#city'), (q, emit) => {
    const typedC = findCountry($('#country').value), cc = typedC ? typedC.cc : '';
    const nq = norm(q), seen = new Set(), mine = [];
    Store.people.forEach(x => {
      if (!x.city || x.lat == null || (cc && x.cc !== cc) || x.id === p.id) return;
      const k = norm(x.city + '|' + x.cc); if (seen.has(k) || rank(x.city, nq) < 0) return;
      seen.add(k); mine.push({ city: x.city, region: x.region || '', country: x.country, cc: x.cc, lat: x.lat, lng: x.lng });
    });
    mine.sort((a, b) => a.city.localeCompare(b.city));
    const base = mine.length ? [{ head: 'Your places' }, ...mine.slice(0, 8).map(cityItem)] : [];
    clearTimeout(cityTimer);
    if (nq.length < 2) return emit(base.length ? base : [{ head: cc ? `Type a town in ${countryName(cc)}` : 'Type a town or city' }]);
    emit([...base, { head: 'Searching…' }]);
    cityTimer = setTimeout(async () => {
      try {
        const rs = (await searchPlaces(q, cc)).filter(r => !seen.has(norm(r.city + '|' + r.cc)));
        emit([...base, ...(rs.length ? [{ head: 'Places' }, ...rs.map(cityItem)] : base.length ? [] : [{ head: 'Nothing found – keep it as typed or tap the map' }])]);
      } catch (e) { emit([...base, { head: 'No internet – keep it as typed' }]); }
    }, 300);
  }, it => setPlace(it.pl));
  $('#city').addEventListener('input', showPicked);
  $('#here').onclick = async () => {
    toast('Finding your location…');
    try { const pos = await getPosition(); await pickAt(pos.lat, pos.lng, true); } catch (e) { toast('Location not available'); }
  };

  // Save
  $('#f').onsubmit = async e => {
    e.preventDefault();
    ['name', 'metPlace', 'metDate', 'birthday', 'whatsapp', 'instagram', 'facebook', 'email', 'phone', 'other', 'notes'].forEach(k => { p[k] = $('#' + k).value.trim(); if (!p[k]) delete p[k]; });
    if (p.instagram) p.instagram = handle(p.instagram);
    const city = $('#city').value.trim();
    let country = $('#country').value.trim();
    const fc = findCountry(country);
    if (fc) { country = fc.name; p.cc = fc.cc; } else if (!country) delete p.cc;
    const changedText = city !== (p.city || '') || country !== (p.country || '');
    p.city = city; p.country = country;
    if (!p.name) { toast('Please add a name'); return; }
    // Typed a place by hand but no pin (or text changed)? Look it up.
    if (city && (p.lat == null || changedText)) {
      try {
        const r = await geocodeOne(city, fc ? fc.cc : '');
        if (r) { p.lat = r.lat; p.lng = r.lng; p.cc = r.cc; p.region = r.region; if (!p.country) p.country = r.country; }
        else { delete p.lat; delete p.lng; toast('Saved – town not found on the map, tap the map to pin it'); }
      } catch (err) { toast('Saved – map pin will need internet'); }
    } else if (!city && country && (p.lat == null || changedText) && fc) {
      try { const b = await countryBounds(fc.cc); if (b) { p.lat = +b.center[0].toFixed(5); p.lng = +b.center[1].toFixed(5); p.region = ''; } } catch (err) {}
    }
    if (!p.city && !p.country) { delete p.lat; delete p.lng; delete p.cc; delete p.region; }
    delete p.sample; delete p._d;
    Store.upsert(p);
    toast('Saved');
    location.hash = '#/p/' + p.id;
  };
  if ($('#del')) $('#del').onclick = () => {
    if (!confirm(`Delete ${orig.name}? This cannot be undone.`)) return;
    Store.remove(orig.id); toast('Deleted'); location.hash = '#/people';
  };
  if (!orig) setTimeout(() => $('#name').focus(), 100);
}

/* ---------- Settings ---------- */
function renderSettings() {
  const n = Store.people.length;
  $('#panel').innerHTML = `
    <div class="head"><div><h1>Settings</h1><div class="sub">Pinpals</div></div></div>
    <div class="card" id="synccard"></div>
    <div class="card">
      <div class="setrow"><div><b>Backup</b><div class="small muted">${n} people · a file just for safekeeping</div></div></div>
      <div class="btnrow"><button class="btn soft small" id="exp">Save backup</button><label class="btn ghost small">Restore<input type="file" accept="application/json,.json" id="imp" hidden></label></div>
    </div>
    <div class="card">
      <div class="setrow"><div><b>Signed in</b><div class="small muted">${esc(user ? user.email : '')}</div></div>
        <button class="btn danger small" id="out">Sign out</button></div>
    </div>
    <form class="card form" id="pwf" autocomplete="off">
      <div class="setrow"><div><b>Change password</b><div class="small muted">For this account (${esc(user ? user.email : '')}).</div></div></div>
      <div class="field" style="margin-top:12px"><input class="input" id="pw1" type="password" autocomplete="new-password" placeholder="New password (at least 8 characters)" minlength="8" required></div>
      <div class="field"><input class="input" id="pw2" type="password" autocomplete="new-password" placeholder="New password again" required></div>
      <button class="btn soft small" type="submit">Save new password</button>
    </form>`;
  renderSyncCard();
  $('#out').onclick = signOut;
  $('#pwf').onsubmit = async e => {
    e.preventDefault();
    const a = $('#pw1').value, b = $('#pw2').value;
    if (a.length < 8) return toast('At least 8 characters, please');
    if (a !== b) return toast('The two passwords are not the same');
    if (!sb || !navigator.onLine) return toast('You need internet for this');
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) return toast(/same/i.test(error.message) ? 'That is already your password' : 'Could not change it: ' + error.message);
    $('#pw1').value = $('#pw2').value = ''; toast('New password saved');
  };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'pinpals', version: 1, exported: new Date().toISOString(), people: Store.people }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'pinpals-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#imp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); const ps = d.people || d;
      if (!Array.isArray(ps)) throw 0;
      let added = 0;
      ps.forEach(p => { if (p && p.name && !p.sample) { if (!p.id) p.id = uid(); const i = Store.people.findIndex(x => x.id === p.id); if (i >= 0) Store.people[i] = p; else { Store.people.push(p); added++; } Sync.pending[p.id] = Date.now() + Math.random(); } });
      Store.save(); Sync.savePending(); Sync.schedule(0); toast(`Restored · ${added} new`); renderSettings();
    } catch (err) { toast('That file is not a Pinpals backup'); }
  };
}
function ago(iso) {
  if (!iso) return 'never';
  const s = (Date.now() - new Date(iso)) / 1000;
  return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(iso).toLocaleDateString('en-GB');
}
function renderSyncCard() {
  const c = $('#synccard'); if (!c) return;
  const n = Sync.count();
  const st = { syncing: ['', 'Syncing…'], ok: ['ok', 'Synced'], offline: ['', 'Offline'], error: ['err', 'Problem'], idle: ['', 'Waiting'] }[Sync.state] || ['', ''];
  const info = Sync.state === 'offline' ? `No internet. ${n ? n + ' change(s) will sync when you are back online.' : 'Everything you add is saved and syncs later.'}`
    : Sync.state === 'error' ? `Could not sync: ${esc(Sync.error)}`
    : `Last synced ${ago(Sync.last)}${n ? ` · ${n} waiting` : ''}. Changes show up on Lena's and Ramon's devices automatically.`;
  c.innerHTML = `
    <div class="setrow"><div><b>Sync</b></div><span class="status ${st[0]}"><i></i>${st[1]}</span></div>
    <div class="small muted" style="margin-top:8px">${info}</div>
    <div class="btnrow"><button class="btn soft small" id="syncnow" ${Sync.state === 'syncing' ? 'disabled' : ''}>Sync now</button></div>`;
  $('#syncnow').onclick = () => Sync.run();
}

/* ---------- Router ---------- */
function router() {
  const h = location.hash.replace(/^#\/?/, '') || 'map';
  const [r, id] = h.split('/');
  route = r;
  document.body.className = 'route-' + r;
  $('#panel').scrollTop = 0;
  if (r === 'map') { setTab('map'); renderMapBar(); if (isWide()) renderList(); else refresh(); }
  else if (r === 'people') { setTab('people'); renderList(); }
  else if (r === 'p') { setTab(isWide() ? 'map' : 'people'); renderDetail(id); }
  else if (r === 'new') { setTab('new'); renderForm(null); }
  else if (r === 'edit') { setTab(''); renderForm(id); }
  else if (r === 'settings') { setTab('settings'); renderSettings(); }
  else { location.hash = '#/map'; return; }
  if (map) setTimeout(() => { map.invalidateSize(); tryFirstFit(); }, 30);
  if (map) map.closePopup();
}

/* ---------- Start ---------- */
let started = false, wasWide = isWide();
function startApp(u) {
  user = u;
  if (started) { Sync.start(); router(); return; }
  started = true;
  document.body.className = 'route-' + ((location.hash.replace(/^#\/?/, '') || 'map').split('/')[0]);
  initMap();
  window.addEventListener('hashchange', () => { if (user) router(); });
  window.addEventListener('resize', () => { if (user && isWide() !== wasWide) { wasWide = isWide(); router(); } });
  router();
  updateMarkers(filtered());
  Sync.start();
}
async function boot() {
  Store.load();
  if (!sb) {
    // Library not loaded (offline). If we were signed in before, work offline with the saved people.
    if (localStorage.getItem('pinpals.auth')) {
      let email = ''; try { email = JSON.parse(localStorage.getItem('pinpals.auth')).user.email; } catch (e) {}
      startApp({ email }); Sync.setState('offline');
    } else renderLogin('You need internet to sign in the first time.');
    return;
  }
  const { data } = await sb.auth.getSession();
  if (data && data.session) startApp(data.session.user); else renderLogin();
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'SIGNED_OUT' && user) { Sync.stop(); Store.clear(); user = null; renderLogin('You were signed out. Please sign in again.'); }
    if (session && user) user = session.user;
  });
}
boot();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
