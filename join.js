/* Pinpals guest page: a new friend scans our QR code and types in their own details.
   No login. It can only do one thing: save one new person, once, with the code from the QR. */
(function () {
'use strict';

const SUPA_URL = 'https://biycqurbppoqhzlertxt.supabase.co';
const SUPA_KEY = 'sb_publishable_xdhhjT7de6xs8f9952IdgA_Oi19k24u'; // public key – can't read anyone's data
const token = new URLSearchParams(location.search).get('i') || '';

const I = {
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z"/><path d="M9 9.5c0 2.5 2.5 5 5 5l1.2-1.3-1.9-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-1.9L9 9.5Z"/></svg>',
  ig: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 6 8-6"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'
};

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
async function rpc(fn, body) {
  const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { apikey: SUPA_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(fn + ' ' + r.status);
  return r.json();
}
const page = html => { $('#page').innerHTML = html; window.scrollTo(0, 0); };
function message(icon, title, text) {
  page(`<div class="msg"><div class="big">${icon}</div><h1>${title}</h1><p>${text}</p></div>`);
}
const MSG = {
  used: ['✅', 'Already saved', 'This code has already been used – your details are with Lena &amp; Ramon. Thank you!'],
  expired: ['⏰', 'This code has expired', 'Please ask Lena or Ramon for a new QR code.'],
  invalid: ['🤔', 'This link doesn’t work', 'Please scan the QR code again, or ask Lena or Ramon for a new one.'],
  offline: ['📶', 'No internet', 'Please connect to the internet and open the link again.']
};
const show = k => message(...MSG[k]);

async function start() {
  if (!/^[0-9a-f]{32}$/.test(token)) return show('invalid');
  let st;
  try { st = await rpc('invite_status', { p_token: token }); } catch (e) { return show(navigator.onLine ? 'invalid' : 'offline'); }
  if (st !== 'open') return show(MSG[st] ? st : 'invalid');
  renderForm();
}

function renderForm() {
  const p = {}; // picked place: city, region, country, cc, lat, lng
  page(`
    <div class="hello"><img src="icon-192.png" alt=""><h1>Hi! 👋</h1>
      <p>Lena &amp; Ramon would love to stay in touch. Add your details – it takes a minute.</p></div>
    <form class="form" id="f" autocomplete="off" novalidate>
      <div class="card">
        <div class="field"><label for="name">Your name <span class="req">*</span></label>
          <input class="input" id="name" required maxlength="200" placeholder="First and last name" autocomplete="name" autocapitalize="words"></div>
      </div>
      <div class="card">
        <h2>Where do you live?</h2>
        <div class="field"><label for="country">Country</label>
          <div class="combo"><span class="cflag" id="cflag">${I.globe}</span><input class="input" id="country" maxlength="200" placeholder="Type or choose a country" autocomplete="off" autocapitalize="words"><button type="button" class="cbtn" tabindex="-1" aria-label="Show countries">${I.down}</button></div></div>
        <div class="field"><label for="city">Town / city</label>
          <div class="combo"><span class="cflag">${I.pin}</span><input class="input" id="city" maxlength="200" placeholder="Type or choose a town" autocomplete="off" autocapitalize="words"><button type="button" class="cbtn" tabindex="-1" aria-label="Show towns">${I.down}</button></div></div>
      </div>
      <div class="card">
        <h2>How can we reach you?</h2>
        <div class="field"><label for="whatsapp">Phone / WhatsApp</label>
          <div class="phonerow">
            <div class="combo dial"><span class="cflag" id="dflag">${I.globe}</span><input class="input" id="dial" maxlength="40" placeholder="+…" aria-label="Country code" autocomplete="off" inputmode="tel"><button type="button" class="cbtn" tabindex="-1" aria-label="Show country codes">${I.down}</button></div>
            <div class="prefix"><span class="ic">${I.wa}</span><input id="whatsapp" type="tel" maxlength="40" placeholder="Number" autocomplete="tel-national"></div>
          </div></div>
        <div class="field"><div class="prefix"><span class="ic">${I.ig}</span><input id="instagram" type="text" maxlength="200" placeholder="Instagram username" autocapitalize="off" autocorrect="off"></div></div>
        <div class="field"><div class="prefix"><span class="ic">${I.mail}</span><input id="email" type="email" maxlength="200" placeholder="Email (optional)" autocomplete="email"></div></div>
      </div>
      <div class="private">${I.lock}<span>Only Lena and Ramon can see this. It is not public and not shared with anyone.</span></div>
      <button class="btn block" type="submit" id="save">${I.check} Save</button>
    </form>`);

  // Country: type or pick
  const countryItem = c => ({ c, html: `<span class="fl">${flag(c.cc)}</span><b>${esc(c.name)}</b>` });
  combo($('#country'), (q, emit) => {
    if (!norm(q) || (p.cc && norm(q) === norm(countryName(p.cc)))) return emit(COUNTRIES.map(countryItem));
    const all = matchCountries(q);
    emit(all.length ? all.map(countryItem) : [{ head: 'No country found – just keep typing' }]);
  }, it => {
    if (it.c.cc !== p.cc) { Object.keys(p).forEach(k => delete p[k]); $('#city').value = ''; }
    p.cc = it.c.cc; p.country = it.c.name;
    $('#country').value = it.c.name; $('#cflag').innerHTML = flag(it.c.cc);
    suggestDial(it.c.cc);
    $('#city').focus();
  });
  $('#country').addEventListener('input', () => { const c = findCountry($('#country').value); $('#cflag').innerHTML = c ? flag(c.cc) : I.globe; });

  // Phone country code: type "+49" or "Germany", or pick. Filled in from the country they live in.
  let dialCc = '', dialTouched = false;
  const setDial = cc => { dialCc = cc; $('#dial').value = DIAL[cc]; $('#dflag').innerHTML = flag(cc); };
  const suggestDial = cc => { if (!dialTouched && DIAL[cc]) setDial(cc); };
  const dialItem = c => ({ c, html: `<span class="fl">${flag(c.cc)}</span><span><b>${esc(DIAL[c.cc])}</b> <small>${esc(c.name)}</small></span>` });
  combo($('#dial'), (q, emit) => {
    const all = (!q || (dialCc && q === DIAL[dialCc])) ? COUNTRIES.filter(c => DIAL[c.cc]) : matchDial(q);
    const home = findCountry($('#country').value);
    if (home && DIAL[home.cc] && all.includes(home)) all.splice(all.indexOf(home), 1), all.unshift(home);
    emit(all.length ? all.map(dialItem) : [{ head: 'Type the code, e.g. +49' }]);
  }, it => { dialTouched = true; setDial(it.c.cc); $('#whatsapp').focus(); });
  $('#dial').addEventListener('input', () => {
    dialTouched = true;
    const v = $('#dial').value.trim().replace(/^00/, '+'), d = '+' + v.replace(/\D/g, '');
    const home = findCountry($('#country').value);
    const c = home && DIAL[home.cc] === d ? home : COUNTRIES.filter(x => DIAL[x.cc] === d).sort((a, b) => dialMain(a) - dialMain(b))[0];
    dialCc = c ? c.cc : ''; $('#dflag').innerHTML = c ? flag(c.cc) : I.globe;
  });
  // Someone types the whole number with "+49…" into the number field: move the code over.
  $('#whatsapp').addEventListener('blur', () => {
    const v = $('#whatsapp').value.trim().replace(/^00/, '+'); if (!v.startsWith('+')) return;
    const digits = v.replace(/\D/g, '');
    for (let n = 4; n >= 1; n--) {
      const d = '+' + digits.slice(0, n), c = COUNTRIES.filter(x => DIAL[x.cc] === d).sort((a, b) => dialMain(a) - dialMain(b))[0];
      if (c) { dialTouched = true; setDial(c.cc); let seen = 0, i = 0; while (seen < n) { if (/\d/.test(v[i])) seen++; i++; } $('#whatsapp').value = v.slice(i).trim(); return; }
    }
  });
  const fullPhone = () => {
    const num = $('#whatsapp').value.trim(); if (!num) return '';
    const code = '+' + $('#dial').value.trim().replace(/^00/, '').replace(/\D/g, '');
    if (code === '+') return null; // number but no country code
    let n = num.replace(/[^\d\s\-()]/g, '').trim();
    if (code !== '+39') n = n.replace(/^0+/, ''); // 0664… → +43 664… (Italy keeps its 0)
    return code + ' ' + n;
  };

  // Town: live suggestions
  let timer;
  const cityItem = pl => ({ pl, html: `<span class="fl">${flag(pl.cc)}</span><span><b>${esc(pl.city)}</b><small>${esc([pl.region, pl.country].filter(Boolean).join(', '))}</small></span>` });
  combo($('#city'), (q, emit) => {
    const fc = findCountry($('#country').value), cc = fc ? fc.cc : '';
    clearTimeout(timer);
    if (norm(q).length < 2) return emit([{ head: cc ? `Type your town in ${countryName(cc)}` : 'Type your town or city' }]);
    emit([{ head: 'Searching…' }]);
    timer = setTimeout(async () => {
      try { const rs = await searchPlaces(q, cc); emit(rs.length ? rs.map(cityItem) : [{ head: 'Not found – just keep it as you typed it' }]); }
      catch (e) { emit([{ head: 'Keep it as you typed it' }]); }
    }, 300);
  }, it => {
    Object.assign(p, it.pl);
    $('#city').value = it.pl.city; $('#country').value = it.pl.country; $('#cflag').innerHTML = flag(it.pl.cc); suggestDial(it.pl.cc);
  });

  $('#f').onsubmit = async e => {
    e.preventDefault();
    const val = id => $('#' + id).value.trim();
    const d = { name: val('name'), whatsapp: fullPhone(), email: val('email'),
      instagram: val('instagram').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '') };
    if (!d.name) { toast('Please add your name'); $('#name').focus(); return; }
    if (d.whatsapp === null) { toast('Please add your country code'); $('#dial').focus(); return; }
    // Place: the one picked from the list, otherwise look up what they typed.
    const city = val('city'); let country = val('country');
    const fc = findCountry(country); if (fc) country = fc.name;
    $('#save').disabled = true; $('#save').innerHTML = '<span class="spin"></span> Saving…';
    if (city && p.lat != null && norm(city) === norm(p.city || '')) Object.assign(d, { city: p.city, region: p.region, country: p.country, cc: p.cc, lat: p.lat, lng: p.lng });
    else {
      d.city = city; d.country = country; if (fc) d.cc = fc.cc;
      try {
        if (city) { const r = await geocodeOne(city, fc ? fc.cc : ''); if (r) Object.assign(d, { region: r.region, cc: r.cc, lat: r.lat, lng: r.lng, country: country || r.country }); }
        else if (fc) { const b = await countryBounds(fc.cc); if (b) { d.lat = +b.center[0].toFixed(5); d.lng = +b.center[1].toFixed(5); } }
      } catch (err) { /* Lena & Ramon's app finds the pin later */ }
    }
    Object.keys(d).forEach(k => { if (d[k] === '' || d[k] == null) delete d[k]; });
    let res;
    try { res = await rpc('submit_invite', { p_token: token, p_data: d }); }
    catch (err) { $('#save').disabled = false; $('#save').innerHTML = `${I.check} Save`; toast(navigator.onLine ? 'Could not save – please try again' : 'No internet – please try again'); return; }
    if (res === 'ok') message('🎉', `Thank you, ${esc(d.name.split(/\s+/)[0])}!`, 'You’re on Lena &amp; Ramon’s map now. You can close this page.');
    else if (res === 'noname') { $('#save').disabled = false; $('#save').innerHTML = `${I.check} Save`; toast('Please add your name'); }
    else show(MSG[res] ? res : 'invalid');
  };
  setTimeout(() => $('#name').focus(), 200);
}

start();
})();
