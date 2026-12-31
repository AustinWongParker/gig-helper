{
// The website. All data and permissions come from the server: `S` is what GET /api/state says this person may see.
const BRAND = 'gig-helper.com', FOLLOW_DAYS = 3;
let S, DR = {}; // DR: half-filled forms, kept in memory only
const $ = q => document.querySelector(q), app = $('#app'), dlg = $('#dlg');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const by = (list, id) => S[list].find(x => x.id === id);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const D = (d, t = '12:00') => new Date(`${d}T${t || '12:00'}`);
const inDays = n => { const d = D(S.today); d.setDate(d.getDate() + n); return ymd(d); };
const money = n => '$' + Math.round(n || 0).toLocaleString('en-US');
const fdate = (d, o = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) => d ? D(d).toLocaleDateString(LOC(), o) : 'Date to be set';
const short = d => fdate(d, { weekday: 'short', month: 'short', day: 'numeric' });
const ftime = t => t ? D('2026-01-01', t).toLocaleTimeString(LOC(), { hour: 'numeric', minute: '2-digit' }) : 'To be set';
const span = b => { if (!b.start) return 'To be set'; const e = D(b.date, b.start); e.setMinutes(e.getMinutes() + b.hours * 60); return `${ftime(b.start)} ${tr('to')} ${ftime(`${pad(e.getHours())}:${pad(e.getMinutes())}`)}`; };
const stamp = s => new Date(s).toLocaleString(LOC(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const ago = d => Math.round((D(S.today) - D(d)) / 864e5);
const safeUrl = u => /^https:\/\//i.test(u) ? u : '';
const webUrl = u => /^https?:\/\//i.test(u) ? u : u ? `https://${u}` : '';
// What a booking is for: an ensemble, or musicians chosen by name (`solo-` and their ids, joined by +)
const SOLO = 'solo-', playersOf = k => k?.startsWith(SOLO) ? k.slice(SOLO.length).split('+').map(id => [...S.artists, ...S.musicians].find(a => a.id === id)) : [];
const names = l => l.map(a => a.name).join(', ').replace(/, ([^,]*)$/, ' & $1'), total = (l, k) => l.reduce((n, a) => n + (a[k] || 0), 0);
const ens = b => { const l = playersOf(b.ens); return by('ensembles', b.ens) || (l.length && l.every(Boolean) ? { id: b.ens, name: names(l), art: l[0].art, options: [], price: total(l, 'price'), hour: total(l, 'hour') } : { name: b.ensName || '', art: 'quartet', options: [] }); };
const NEED = { date: 'date', start: 'start time', call: 'call time', venue: 'venue', address: 'venue address', dress: 'dress code' };
const lacks = b => b.missing.map(k => NEED[k]).join(', ');
const byDate = (a, b) => (a.date + a.start).localeCompare(b.date + b.start);
const followDue = b => b.status === 'sent' && ago(b.touched) >= FOLLOW_DAYS;
const TYPES = ['Wedding ceremony', 'Wedding reception', 'Private party', 'Corporate event', 'Other'];
const CTYPES = ['Individual', 'Wedding coordinator', 'Venue', 'Corporate'];
const LANGSEL = [['en', 'English'], ['es', 'Español'], ['fr', 'Français']];
const ARTS = [['violin', 'Violin'], ['viola', 'Viola'], ['cello', 'Cello'], ['bass', 'Double bass'], ['piano', 'Piano'], ['drums', 'Drums'], ['guitar', 'Guitar'], ['solharp', 'Harp'], ['voice', 'Microphone'], ['dj', 'DJ decks'], ['quartet', 'String quartet'], ['trio', 'String trio'], ['duo', 'Violin and cello duo'], ['cuatro', 'Violin, cuatro and double bass'], ['caracas', 'Violin, piano and drums'], ['jazz', 'Jazz trio'], ['spanish', 'Guitar and violin duo'], ['harp', 'Harp and violin duo']];

// ---------- Talking to the server ----------
const csrf = () => document.cookie.match(/(?:^|; )gh_csrf=([^;]+)/)?.[1] || '';
async function api(method, path, body) {
  let r; try { r = await fetch('/api' + path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() } : {}, body: body && JSON.stringify(body) }); } catch { throw new Error('No connection. Please check your internet and try again.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && S?.me.email) load(); throw new Error(j.error || 'Something went wrong on our side.'); }
  return j;
}
const load = async () => { S = await api('GET', '/state'); render(); };
let busy = false;
// Sends a change, shows the fresh state. Returns the answer, or null when it was refused.
async function send(method, path, body = {}, draw = true) {
  if (busy) return null; busy = true; document.body.classList.add('busy');
  try { const j = await api(method, path, body); if (j.state) { S = j.state; if (draw) render(); } if (j.note) toast(j.note); return j; }
  catch (e) { toast(e.message); return null; }
  finally { busy = false; document.body.classList.remove('busy'); }
}

// ---------- Small pieces ----------
let tt; function toast(m, undo) { const t = $('#toast'); (dlg.open ? dlg : document.body).append(t); t.textContent = m; if (undo) { const u = document.createElement('button'); u.className = 'txt'; u.textContent = 'Undo'; u.onclick = undo; t.append(' ', u); } t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 5200); }
const opt = (list, v) => list.map(o => { const [k, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
function field(f, form, v) {
  const { k, l, type = 'text', w = '', opts, req, ph = '', max = 160 } = f, id = `${form}-${k}`, a = `id="${id}" name="${k}" ${req ? 'required' : ''}`;
  if (type === 'check') return `<label class="ck ${w}"><input type="checkbox" ${a} ${v ? 'checked' : ''}>${esc(l)}</label>`;
  if (type === 'checks') return opts.length ? `<fieldset class="w6"><legend>${esc(l)}</legend>${opts.map(([x, t], i) => `<label class="ck"><input type="checkbox" id="${id}-${i}" name="${k}" value="${esc(x)}" ${(v || []).includes(x) ? 'checked' : ''}>${esc(t)}</label>`).join('')}</fieldset>` : '';
  const c = type === 'select' ? `<select ${a}>${opt(opts, v)}</select>` : type === 'area' ? `<textarea ${a} rows="${f.rows || 4}" maxlength="${f.max || 1500}" placeholder="${esc(ph)}">${esc(v)}</textarea>` : `<input type="${type}" ${a} value="${esc(v)}" placeholder="${esc(ph)}" ${type === 'number' ? `min="${f.min ?? 0}" max="${f.max ?? 99999}" step="${f.step || 1}"` : `maxlength="${max}"`} ${f.auto ? `autocomplete="${f.auto}"` : ''}>`;
  return `<label class="f ${w}">${esc(l)}${c}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</label>`;
}
const fields = (list, form, vals) => list.map(f => field(f, form, vals[f.k])).join('');
const read = form => { const o = {}; for (const e of form.elements) { if (!e.name) continue; if (e.type === 'checkbox') { if (e.hasAttribute('value')) { o[e.name] ??= []; if (e.checked) o[e.name].push(e.value); } else o[e.name] = e.checked; } else o[e.name] = e.type === 'number' ? +e.value : e.value.trim(); } return o; };
const trap = '<input class="hp" name="fax" tabindex="-1" autocomplete="off" aria-hidden="true">';
let onSave;
function show(title, html, cls = '') { document.body.append($('#toast')); dlg.className = cls; dlg.innerHTML = `<div class="in"><div class="row between"><h2 id="dlg-title">${esc(title)}</h2><button class="txt" data-act="close">Close</button></div>${html}</div>`; if (!dlg.open) dlg.showModal(); }
function editor(title, list, vals, fn, extra = '', button = 'Save') { onSave = fn; show(title, `<form id="ed" class="grid mt1">${fields(list, 'ed', vals)}<div class="w6 row"><button class="go">${button}</button>${extra}</div></form>`); }
const sure = (title, text, label, fn) => { onSave = fn; show(title, `<p class="mt1">${esc(text)}</p><form id="ed"><button class="go">${esc(label)}</button></form>`); };
// A YouTube or Vimeo link plays on the site; anything else opens its own page
const embed = u => { let m; if (m = u.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)) return `https://www.youtube-nocookie.com/embed/${m[1]}`; if (m = u.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d{6,12})(?!\d)/)) return `https://player.vimeo.com/video/${m[1]}`; return ''; };
// Sample videos, shown until an ensemble or artist has its own: Brenda Rengel, from brendarengel.com
// Videos of our musicians for the ensembles without one of their own, each a different one: the closest line-up we have.
const sample = (title, id) => ({ title, url: `https://www.youtube.com/watch?v=${id}` });
const SAMPLE = {
  quartet: sample('Rubén Rengel and Ensemble Connect: Schubert, Quartettsatz', 'FtVDBw81lgI'), trio: sample('Rubén Rengel and Ensemble Connect: Clara Schumann, Piano Trio', 'H_Pc04tZzmg'),
  duo: sample('Rubén Rengel and Xavier Foley: Double Concerto', 'gZpV-wh2qCM'), jazz: sample('Brenda Rengel: Infancia', 'Um0dVYv2dbM'),
  spanish: sample('Brenda Rengel and Aquiles Báez: Tango Daniela', 'onvufzol1bs'), harp: sample('Brenda Rengel: Liebesleid', 'fUTbTaxSTII'),
};
const SPARE = [sample('Brenda Rengel: Fuga con Pajarillo', 'Tt9aNbHEHvw'), sample('Brenda Rengel and C4 Trío: Paraguachoa', 'XL00f16fs_M'), sample('Brenda Rengel and Aquiles Báez: Adiós Nonino', 'xm12zUptV9k'), sample('Brenda Rengel: A Cuerpo Cobarde', 'HiB-pggGex8')];
const ownVideo = x => x.videos.find(v => embed(v.url));
function videoOf(x) {
  const first = ownVideo(x) || SAMPLE[x.id]; if (first) return first;
  const rest = (S.ensembles.includes(x) ? S.ensembles : S.artists).filter(e => !ownVideo(e) && !SAMPLE[e.id]);
  return SPARE[Math.max(0, rest.indexOf(x)) % SPARE.length];
}
// A frame of the video over the drawing, which stays visible where there is none (Vimeo)
const still = v => { const id = embed(v.url).match(/youtube-nocookie\.com\/embed\/(.+)$/)?.[1]; return id ? `<img class="still" src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy">` : ''; };
function clip(x) {
  const own = ownVideo(x), v = videoOf(x);
  return `<div class="pic" data-preview="${esc(embed(v.url))}">${scene(artOf(x))}${still(v)}<button class="play" data-act="video" data-url="${esc(v.url)}" data-title="${esc(v.title)}" ${own ? '' : 'data-sample="1"'} aria-label="${own ? esc(v.title) : `Play sample video: ${esc(v.title)}`}"><i></i><span>${own ? 'Video' : 'Sample video'}</span></button></div>`;
}
// On the website the pictures in view play their video without sound, behind the play button. Not for people who asked for less motion or data.
const previews = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => {
  const now = target.querySelector('.preview');
  if (!isIntersecting) return now?.remove();
  if (now) return;
  const f = document.createElement('iframe'), src = target.dataset.preview, id = src.split('/').pop();
  f.className = 'preview'; f.allow = 'autoplay'; f.tabIndex = -1; f.title = ''; f.setAttribute('aria-hidden', 'true');
  f.src = src.includes('vimeo') ? `${src}?background=1&muted=1` : `${src}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&start=12&loop=1&playlist=${id}`;
  f.onload = () => setTimeout(() => f.classList.add('on'), 1800); // by then YouTube's own title has gone
  target.querySelector('.play').before(f);
}), { threshold: .6 });
function startPreviews() {
  previews.disconnect();
  if (navAt === null || matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData) return;
  app.querySelectorAll('[data-preview]').forEach(p => previews.observe(p));
}
const artOf = x => Object.hasOwn(casts, x.art) ? x.art : 'quartet';
const videoLinks = (x, list) => x.videos.map((v, i) => `<li><a href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener noreferrer" data-typed>${esc(v.title)}</a>${list ? `<button class="txt" data-act="delvid" data-list="${list}" data-id="${esc(x.id)}" data-i="${i}">Remove</button>` : ''}</li>`).join('');
const dt = d => d ? `<div class="dt">${fdate(d, { month: 'short' })}<b>${D(d).getDate()}</b>${fdate(d, { weekday: 'short' })}</div>` : '<div class="dt">–</div>';
const statusTag = b => b.status === 'confirmed' ? '<span class="tag ok">Confirmed</span>' : `<span class="tag">${{ request: 'New request', sent: 'Quote sent', accepted: 'Accepted' }[b.status]}</span>`;

// ---------- The one bar at the top, and the red strip while playing in Demo/Test ----------
const NAV = [['musicians', 'Choose Musician'], ['ensembles', 'Ensembles'], ['quote', 'Request a quote'], ['my-event', 'My event'], ['contact', 'Contact']];
let navAt = null; // the website page that is open, or null on the administrator's and musicians' pages
function bar() {
  const me = S.me, d = me.demo, role = location.hash.match(/^#(admin|musician)-/)?.[1] || 'client', many = !d && (me.admin || me.musician);
  document.body.classList.toggle('desked', navAt === null); document.body.classList.toggle('many', !!many);
  $('#uat').hidden = !S.banner; $('#uat').textContent = S.banner || ''; $('#demobar').hidden = !d;
  $('#demobar').innerHTML = d ? `<b>Demo/Test: sample data, no email is sent</b><div class="seg" role="group" aria-label="Play the part of">${[['visitor', 'Visitor'], ['client', 'Client'], ['admin', 'Administrator'], ['musician', 'Musician']].map(([k, l]) => `<button data-act="play" data-role="${k}" ${d.role === k ? 'aria-current="true"' : ''}>${l}</button>`).join('')}</div>${d.role === 'client' || d.role === 'musician' ? `<select id="playas" aria-label="Play the part of">${opt(d.role === 'client' ? d.clients : d.artists, d.as)}</select>` : ''}<button class="txt" data-act="demoreset">Reset demo</button><button class="txt" data-act="demoexit">Exit demo</button>` : '';
  $('#mainnav').innerHTML = navAt === null ? '' : NAV.filter(([h]) => h !== 'my-event' || (me.email && d?.role !== 'visitor')).map(([h, l]) => `<a href="#${h}" ${navAt === h ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  $('#bar').innerHTML = `${many ? `<div class="seg" role="group" aria-label="Sections">${[['client', 'home', 'Website', 1], ['admin', 'admin-quotes', 'Administrator', me.admin], ['musician', 'musician-calendar', 'Musician', me.musician]].filter(x => x[3]).map(([r, h, l]) => `<a href="#${h}" ${role === r ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</div>` : ''}${me.canDemo && !d ? '<button class="pill full" data-act="play" data-role="admin">Demo/Test</button>' : ''}${d ? '' : me.email ? '<button class="pill" data-act="signout">Sign out</button>' : '<a class="btn pill" href="#sign-in">Sign in</a>'}`;
}

// ---------- Public website ----------
const siteHead = cur => { navAt = cur; return ''; }; // each website page says which menu entry it belongs to
// The version and "What's new" in the footer: a small window with the releases from news.js, and a dot until the newest one was opened.
const SEEN = 'gig-helper-seen-version', VERSION = NEWS[0].version;
const seen = () => { try { return localStorage.getItem(SEEN) === VERSION; } catch { return true; } };
const fillNews = () => { $('#news-list').innerHTML = NEWS.map((n, i) => `<section><h3>v${n.version} <span>${fdate(n.date, { month: 'short', day: 'numeric', year: 'numeric' })}</span>${!i && /ahead/.test(S.banner || '') ? ' <em>being tested here</em>' : ''}</h3><ul>${n.items.map(x => `<li>${esc(x[0])}</li>`).join('')}</ul></section>`).join(''); };
$('#news').addEventListener('toggle', e => { if (e.newState !== 'open') return; try { localStorage.setItem(SEEN, VERSION); } catch {} $('.ver')?.classList.remove('unseen'); $('#news .x').focus(); });
const siteFoot = () => `<footer><a class="brand" href="#home">${BRAND}</a><div class="row">${[S.settings.phone, S.settings.email].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}<a href="#privacy">Privacy</a></div><button class="ver ${seen() ? '' : 'unseen'}" popovertarget="news" aria-haspopup="dialog">v${VERSION} · <span>What’s new</span></button></footer>`;
const gallery = () => `<div class="gal">${S.ensembles.map(e => `<article>${clip(e)}<h3><a href="#ensemble-${esc(e.id)}">${esc(e.name)}</a></h3><span class="dim">${esc(e.line)}</span></article>`).join('')}</div>`;
const NETS = [['instagram', 'Instagram', 'Rehearsals and event photos'], ['youtube', 'YouTube', 'Full performance videos'], ['facebook', 'Facebook', 'News and reviews'], ['tiktok', 'TikTok', 'Short clips']];
const social = () => { const l = NETS.filter(([k]) => safeUrl(S.settings[k])); return l.length ? `<ul class="social">${l.map(([k, n, t]) => `<li><a href="${esc(safeUrl(S.settings[k]))}" target="_blank" rel="noopener noreferrer">${netIcon(k)}<span><b>${n}</b><small>${t}</small></span></a></li>`).join('')}</ul>` : ''; };
const signIn = why => `${siteHead('my-event')}<section class="band"><div class="narrow"><h1>Sign in</h1><p>${why || 'For clients with a quote, our musicians and the administrator. Use the email address we have on file and we will send you a code.'}</p>${DR.code ? `<form id="code" class="grid"><p class="w6 m0">${esc(DR.code.message)}</p>${field({ k: 'code', l: '6-digit code', w: 'w6', req: 1, max: 9, auto: 'one-time-code' }, 'code', DR.code.test || '')}<div class="w6 row"><button class="go">Sign in</button><button type="button" class="txt" data-act="recode">Use another email</button></div></form>` : `<form id="start" class="grid">${field({ k: 'email', l: 'Email', type: 'email', w: 'w6', req: 1, auto: 'email' }, 'start', '')}<div class="w6"><button class="go">Send me a code</button></div></form>`}</div></section>`;

// ---------- Choose Musician: panels at the top switch musicians on and off, the part below fades over without loading a page ----------
let picked = [], dayMonth = null, fade = 0;
const face = m => m.photo ? `<img src="/img/artists/${esc(m.photo)}" alt="${esc(m.name)}">` : scene(artOf(m));
const LINKS = [['website', 'Website'], ['instagram', 'Instagram'], ['youtube', 'YouTube']];
const SIZES = ['', '', 'duo', 'trio', 'quartet', 'quintet'], sizeOf = l => SIZES[l.length] || 'group';
const chosen = () => S.musicians.filter(x => picked.includes(x.id)), allBusy = () => new Set(chosen().flatMap(m => m.busy));
const pickHash = () => picked.length ? `musicians-${chosen().map(x => x.id).join('+')}` : 'musicians';
const pickTitle = () => chosen().length ? names(chosen()) : tr(PAGES.musicians);
function chooser(ids = '') {
  const l = S.musicians; picked = l.map(x => x.id).filter(x => ids.split('+').includes(x)).slice(0, 8);
  return siteHead('musicians') + (l.length ? `<section class="band choose"><h1>Choose your musician</h1><p>Choose one, or several to put together a duo, a trio or more. Click again to take someone off.</p><div class="faces" role="group" aria-label="Musicians">${l.map(x => `<button aria-pressed="${picked.includes(x.id)}" data-act="pick" data-id="${esc(x.id)}"><span class="face">${face(x)}</span><span><b data-typed>${esc(x.name)}</b><small>${esc(x.role)}</small></span></button>`).join('')}</div></section>
    <div id="profile" aria-live="polite">${profiles()}</div>` : '<section class="band tall"><h1>Choose your musician</h1><p class="empty">Our musicians’ pages are coming soon.</p></section>');
}
// Nobody chosen, one musician's profile, or a group with everyone in it. Then the calendar and the request.
function profiles() {
  const l = chosen(); if (!l.length) return '<section class="band who-is"><p class="empty">Nobody chosen yet. Click a musician above to see their profile and free days.</p></section>';
  const go = l.length > 1 ? `Request this ${sizeOf(l)}` : 'Choose a date';
  return (l.length > 1 ? `<section class="band who-is group"><div class="row between"><h2 class="name">Your ${sizeOf(l)}</h2><div class="row"><button class="go" data-act="plan">${go}</button><button data-act="unpick">Clear all</button></div></div><div class="gal">${l.map(m => `<article><div class="pic tallpic">${face(m)}</div>${about(m, 'h3')}</article>`).join('')}</div></section>`
    : `<section class="band who-is"><div class="two"><div class="portrait">${face(l[0])}</div><div>${about(l[0], 'h2')}<p class="mt2"><button class="go" data-act="plan">${go}</button></p></div></div></section>`) + plan(l);
}
function about(m, h) {
  const links = LINKS.filter(([k]) => safeUrl(m[k])), films = m.videos.filter(x => embed(x.url));
  return `<${h} class="name" data-typed>${esc(m.name)}</${h}><p class="big">${esc(m.role)}${m.place ? `, <span data-typed>${esc(m.place)}</span>` : ''}</p>${m.highlight ? `<div class="highlight"><h3>${safeUrl(m.highlightUrl) ? `<a href="${esc(m.highlightUrl)}" target="_blank" rel="noopener noreferrer">${esc(m.highlight)}</a>` : esc(m.highlight)}</h3>${m.highlightText ? `<p>${esc(m.highlightText)}</p>` : ''}</div>` : ''}<p>${esc(m.bio)}</p>
    ${films.length ? `<div class="row mt1">${films.map(x => `<button data-act="video" data-url="${esc(x.url)}" data-title="${esc(x.title)}"><i class="tri"></i><span data-typed>${esc(x.title.replace(`${m.name}: `, ''))}</span></button>`).join('')}</div>` : ''}
    ${links.length ? `<ul class="row links mt1">${links.map(([k, n]) => `<li><a href="${esc(m[k])}" target="_blank" rel="noopener noreferrer">${netIcon(k, 24)}${n}</a></li>`).join('')}</ul>` : ''}`;
}
function plan(l) {
  if (DR.hire?.date && allBusy().has(DR.hire.date)) DR.hire.date = '';
  const v = { hours: 2, type: TYPES[0], email: S.me.client ? S.me.email : '', ...DR.hire }; dayMonth = null; monthList = false;
  return `<section class="band rose" id="plan"><h2>Choose a date and send your request</h2><form id="hire" data-draft class="two"><div id="when">${days(v.date)}</div><div><div class="grid">${fields([
    { k: 'start', l: 'Start time', type: 'time', w: 'h' }, { k: 'hours', l: 'Hours of music', type: 'number', w: 'h', min: 1, max: 12, step: .5 }, { k: 'type', l: 'Type of event', type: 'select', opts: TYPES }, { k: 'venue', l: 'Venue or city' },
    { k: 'name', l: 'Your name', req: 1, max: 80, auto: 'name' }, { k: 'email', l: 'Email', type: 'email', req: 1, auto: 'email' }, { k: 'phone', l: 'Phone', type: 'tel', max: 40, auto: 'tel', w: 'w6' }, { k: 'notes', l: 'Anything else we should know?', type: 'area', w: 'w6', rows: 3 }], 'hire', v)}${trap}<div class="w6"><button class="go">Send request</button><p class="dim mt1">${l.length > 1 ? 'Nothing is booked yet: we check with the musicians and reply with a price.' : 'Nothing is booked yet: we check with the musician and reply with a price.'} <a href="#privacy">Privacy</a></p></div></div></div></form></section>`;
}
const arrow = d => `<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
// One month of days to choose from, or the list of months behind its name. Past days, days when anyone chosen is taken,
// and days more than 12 months ahead can't be chosen.
let monthList = false;
const lastDay = () => `${+S.today.slice(0, 4) + 1}${S.today.slice(4)}`;
const monthName = (d, o = { month: 'long', year: 'numeric' }) => d.toLocaleDateString(LOC(), o);
function days(date) {
  const busy = allBusy(), t = D(S.today), at = d => (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth(); dayMonth ??= date ? D(date) : t;
  const y = dayMonth.getFullYear(), mo = dayMonth.getMonth(), now = at(dayMonth), first = new Date(y, mo, 1, 12), n = new Date(y, mo + 1, 0).getDate();
  const step = (d, l, p, off) => `<button type="button" data-act="daymon" data-d="${d}" ${off ? 'disabled' : ''} aria-label="${l}" title="${l}">${arrow(p)}</button>`;
  return `<input type="hidden" name="date" value="${esc(date || '')}"><div class="row between">${step(-1, 'Previous month', 'M15 5l-7 7 7 7', now <= 0)}<h3 class="m0"><button type="button" class="mname" data-act="months" aria-expanded="${monthList}" title="Choose a month">${monthName(first)}${arrow(monthList ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6')}</button></h3>${step(1, 'Next month', 'M9 5l7 7-7 7', now >= 12)}</div>
    ${monthList ? `<div class="months">${[...Array(13)].map((_, i) => `<button type="button" data-act="month" data-d="${i}" aria-pressed="${i === now}">${monthName(new Date(t.getFullYear(), t.getMonth() + i, 1, 12), { month: 'short', year: 'numeric' })}</button>`).join('')}</div>`
    : `<div class="days">${[4, 5, 6, 7, 8, 9, 10].map(d => `<small>${fdate(`2026-01-${pad(d)}`, { weekday: 'short' })}</small>`).join('')}${'<i></i>'.repeat(first.getDay())}${[...Array(n)].map((_, i) => { const d = ymd(new Date(y, mo, i + 1, 12)), taken = busy.has(d); return `<button type="button" data-act="day" data-d="${d}" aria-pressed="${d === date}" ${d < S.today || d > lastDay() || taken ? 'disabled' : ''} ${taken ? 'class="taken"' : ''} aria-label="${fdate(d)}${taken ? `, ${tr('taken')}` : ''}">${i + 1}</button>`; }).join('')}</div>`}
    <p class="m0" aria-live="polite">${date ? `<b>${fdate(date)}</b>` : '<span class="dim">Choose a day up to 12 months ahead. Crossed-out days are taken.</span>'}</p>`;
}
const keepHire = () => { DR.hire = { ...DR.hire, ...read($('#hire')) }; };
const drawDays = q => { $('#when').innerHTML = days(DR.hire?.date); $(q)?.focus(); };
function pick(ids) {
  const box = $('#profile'), f = $('#hire'); if (f) DR.hire = { ...DR.hire, ...read(f) };
  picked = ids; last = pickHash(); history.replaceState(null, '', `#${last}`); setTitle(pickTitle());
  document.querySelectorAll('.faces button').forEach(b => b.setAttribute('aria-pressed', picked.includes(b.dataset.id)));
  box.classList.add('out'); clearTimeout(fade);
  fade = setTimeout(() => { if (!box.isConnected) return; box.innerHTML = profiles(); box.classList.remove('out'); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 260);
}

const client = {
  home: () => { const s = social(); return siteHead('home') + `<section class="hero">${heroArt()}<div><h1>Need a hand with your gigs?</h1><p class="iam"><span class="still">I’m a client, a musician or a coordinator</span><span class="turn" aria-hidden="true"><span>I’m a</span> <span class="who"><b>client</b><b>musician</b><b>coordinator</b></span></span></p><p>gig-helper is where clients, musicians and coordinators plan and organize events together, down to the last detail.</p><p class="row"><a class="btn go" href="#quote">Request a quote</a><a class="btn" href="#ensembles">Watch the ensembles</a></p></div></section>
    <section class="band"><h2>Ensembles</h2>${gallery()}</section>${s ? `<section class="band rose"><h2>Follow along</h2>${s}</section>` : ''}`; },
  ensembles: () => siteHead('ensembles') + `<section class="band"><h1>Ensembles</h1><p>Press play to see and hear each group. Open one for its options.</p>${gallery()}</section>`,
  ensemble: id => { const e = by('ensembles', id); if (!e) return client.ensembles(); return siteHead('ensembles') + `<section class="band"><div class="two"><div>${clip(e)}<ul class="list mt1">${videoLinks(e)}</ul></div><div><h1>${esc(e.name)}</h1><p><b>${esc(e.line)}</b></p><p>${esc(e.about)}</p>${e.options.length ? `<h3>Options</h3><ul class="list">${e.options.map(o => `<li>${esc(o[0])}</li>`).join('')}</ul>` : ''}<p class="mt2"><button class="go" data-act="ask" data-id="${esc(e.id)}">Request a quote</button></p></div></div></section>
    <section class="band rose"><h2>Other ensembles</h2><div class="gal">${S.ensembles.filter(x => x.id !== id).slice(0, 3).map(x => `<article><a class="pic block" href="#ensemble-${esc(x.id)}" aria-label="${esc(x.name)}">${scene(artOf(x))}${still(videoOf(x))}</a><h3>${esc(x.name)}</h3></article>`).join('')}</div></section>`; },
  quote: () => { const v = { hours: 2, ens: S.ensembles[0]?.id, type: TYPES[0], ...DR.ask }; return siteHead('quote') + `<section class="band"><div class="two"><div><h1>Request a quote</h1><form id="ask" data-draft class="grid">${fields([
    { k: 'name', l: 'Your name', req: 1, max: 80, auto: 'name' }, { k: 'email', l: 'Email', type: 'email', req: 1, auto: 'email' }, { k: 'phone', l: 'Phone', type: 'tel', max: 40, auto: 'tel' }, { k: 'type', l: 'Type of event', type: 'select', opts: TYPES },
    { k: 'date', l: 'Event date', type: 'date', w: 'w2', req: 1 }, { k: 'start', l: 'Start time', type: 'time', w: 'w2 h' }, { k: 'hours', l: 'Hours of music', type: 'number', w: 'w2 h', min: 1, max: 12, step: .5 },
    { k: 'ens', l: 'Ensemble', type: 'select', opts: S.ensembles.map(e => [e.id, e.name]) }, { k: 'venue', l: 'Venue or city' }, { k: 'notes', l: 'Anything else we should know?', type: 'area', w: 'w6' }], 'ask', v)}${trap}<div class="w6"><button class="go">Send request</button><p class="dim mt1">We use these details only to answer you and plan your event. <a href="#privacy">Privacy</a></p></div></form></div>
    <aside><div class="pic">${scene(artOf(by('ensembles', v.ens) || {}))}</div><h3 class="mt2">What happens next</h3><ul class="list"><li>We reply with a price and check your date</li><li>A ${S.settings.deposit}% deposit holds it</li><li>You choose the music from our repertoire list</li><li>We send a reminder 48 hours before the event</li></ul></aside></div></section>`; },
  thanks: () => siteHead('quote') + `<section class="band rose tall"><h1>Thank you, your request is in</h1><p>We will reply with a quote by email.</p></section>`,
  musicians: id => chooser(id),
  contact: () => siteHead('contact') + `<section class="band"><div class="two"><div><h1>Contact</h1><p class="big">${[S.settings.phone, S.settings.email].filter(Boolean).map(esc).join('<br>')}</p><p>If you already have a date in mind, a quote request gets you a price faster.</p><a class="btn" href="#quote">Request a quote</a></div><form id="msg" data-draft class="grid">${fields([{ k: 'name', l: 'Your name', req: 1, max: 80, auto: 'name' }, { k: 'email', l: 'Email', type: 'email', req: 1, auto: 'email' }, { k: 'text', l: 'Message', type: 'area', w: 'w6', req: 1, max: 3000, rows: 6 }], 'msg', DR.msg || {})}${trap}<div class="w6"><button class="go">Send message</button></div></form></div></section>`,
  privacy: () => siteHead('') + `<section class="band"><div class="narrow"><h1>Privacy</h1><h3>What we keep</h3><p>The name, contact details and event details you send us, and the music you choose. We keep them to answer you, plan your event and keep our accounts.</p><h3>Who sees it</h3><p>We do. The musicians playing at your event see the event details, but not your contact details or the price. Our website host and our email service process the data for us. We don’t sell it or use it for advertising.</p><h3>Cookies</h3><p>Only three, all needed to make the site work: one keeps you signed in, one remembers a browser you have signed in with, and one protects forms. There is no tracking. Fonts load from Google, and videos and their moving previews load from YouTube or Vimeo on the pages that show them.</p><h3>Your choices</h3><p>Ask us at any time to see, correct or delete your details.</p><p><a href="#contact">Contact</a></p></div></section>`,
  'sign-in': () => S.me.email && !S.me.demo ? `${siteHead('')}<section class="band tall"><h1>You are signed in</h1><p>${esc(S.me.email)}</p><button data-act="signout" data-all="1">Sign out on every device</button></section>` : signIn(),
  'my-event': () => {
    if (!S.me.client) return S.me.email && S.me.demo?.role !== 'visitor' ? siteHead('my-event') + '<section class="band tall"><h1>My event</h1><p class="empty">There is no event under this email address.</p></section>' : signIn('Sign in with the email address you gave us to see your quote, accept it and choose your music.');
    const list = S.bookings.filter(b => b.asClient).sort(byDate), b = list.find(x => x.id === DR.mine) || list.find(x => x.date >= S.today) || list[0];
    if (!b) return siteHead('my-event') + '<section class="band tall"><h1>My event</h1><p class="empty">There is no event under this email address.</p></section>';
    const st = (on, t, s) => `<li class="${on ? 'on' : ''}"><b>${t}</b><small>${s}</small></li>`, open = b.status === 'confirmed' && b.date >= S.today, asked = b.status === 'request';
    return siteHead('my-event') + `<section class="band">${list.length > 1 ? `<label class="f narrow mb2">Your events<select id="mine">${opt(list.map(x => [x.id, `${x.title}, ${short(x.date)}`]), b.id)}</select></label>` : ''}
    <h1>${esc(b.title)}</h1><p>${fdate(b.date)}, ${span(b)}${b.venue ? `, ${esc(b.venue)}` : ''}<br>${esc(ens(b).name)}${b.opts.map(o => `, ${esc(o)}`).join('')}</p>
    ${asked ? '<p class="empty">We have your request and are preparing your quote. We will email you when it is ready.</p>' : `<ul class="steps">${st(b.status !== 'sent', 'Quote', b.status !== 'sent' ? `Accepted, ${money(b.total)}` : `${money(b.total)}, awaiting your answer`)}${st(b.deposit, 'Deposit', b.deposit ? `${money(b.dep)} received` : `${money(b.dep)} due`)}${st(!b.missing.length, 'Details', b.missing.length ? 'We are filling in the last details with you' : 'All in place')}${st(b.rep.length, 'Music', b.rep.length ? `${b.rep.length} pieces chosen` : 'Not chosen yet')}</ul>
    ${b.status === 'sent' ? `<p><button class="go" data-act="myaccept" data-id="${esc(b.id)}">Accept this quote</button></p>` : ''}${b.status !== 'sent' && !b.deposit ? `<div class="note mb2"><h3>How to pay the deposit</h3><p class="lines m0" data-typed>${esc(S.settings.payInfo) || 'We will contact you about how to pay.'}</p></div>` : ''}
    <h2>Choose your music</h2>${open ? `<p>Tick everything you would like to hear. Your choices save as you go and appear on the musicians’ event sheet.</p>${repList(b)}<label class="f" for="repNote">Special requests, or which piece goes with which moment<textarea id="repNote" maxlength="1500" data-id="${esc(b.id)}">${esc(b.repNote)}</textarea></label>` : '<p class="empty">The repertoire list opens here as soon as your event is confirmed: quote accepted, details complete and deposit received.</p>'}`}</section>`;
  },
};
const genres = () => [...new Set(S.repertoire.map(r => r.genre))];
const repList = b => `<div class="genres" data-id="${esc(b.id)}">${genres().map(g => `<section><h3>${esc(g)}</h3><ul>${S.repertoire.filter(r => r.genre === g).map(r => `<li><label class="ck"><input type="checkbox" class="pick" value="${esc(r.id)}" id="pick-${esc(r.id)}" ${b.rep.includes(r.id) ? 'checked' : ''}><span>${esc(r.title)}<small>${esc(r.by)}</small></span></label></li>`).join('')}</ul></section>`).join('')}</div>`;

// ---------- Administrator ----------
const ADMIN = [['quotes', 'Quick quote'], ['events', 'Confirmed events'], ['calendar', 'Calendar'], ['ensembles', 'Ensembles'], ['artists', 'Other artists'], ['clients', 'Client info'], ['repertoire', 'Repertoire list'], ['payments', 'Payments'], ['settings', 'Settings']];
const shell = (links, cur, body) => `<div class="desk"><aside class="side"><nav aria-label="Sections">${links.map(([h, l, n]) => `<a href="#${h}" ${h === cur ? 'aria-current="page"' : ''}>${l}${n ? `<b>${n}</b>` : ''}</a>`).join('')}</nav></aside><main class="work">${body}</main></div>`;
const head = (t, extra = '') => `<div class="head"><h1>${t}</h1><div class="row">${extra}</div></div>`;
const confirmed = () => S.bookings.filter(b => b.status === 'confirmed').sort(byDate);
const toDo = () => [[!S.mailReady, 'Email isn’t connected yet, so nothing can be sent. Add RESEND_API_KEY and MAIL_FROM on Render.'], [!S.settings.phone && !S.settings.email, 'Add a phone number or email for visitors.'], [!S.settings.payInfo, 'Write how clients pay the deposit.'], [!NETS.some(([k]) => S.settings[k]), 'Add your social media links.'], [!S.ensembles.some(e => e.videos.length), 'Add a video link to your ensembles, and check their starting prices.'], [S.ensembles.some(e => !e.price), 'Set the prices of the ensembles that don’t have one yet, under Ensembles.'], [!S.artists.length, 'Add your musicians, with the email they will sign in with.'], [S.artists.some(a => a.public && !a.price), 'Set the prices of the musicians clients can choose, under Other artists.']].filter(x => x[0]).map(x => x[1]);
const draftQuote = () => ({ clientId: 'new', type: TYPES[0], ens: S.ensembles[0]?.id, date: '', start: '', hours: 2, opts: [], amp: false, miles: 0, discount: 0, venue: '', rid: '', lang: 'en', ...DR.qq });
function ticket(v) {
  const e = ens(v), s = S.settings; if (!e.id) return ''; const h = Math.max(1, v.hours || 0), rows = [[`${e.name}, 2 hours`, e.price]]; if (h > 2) rows.push([`${h - 2} extra ${h - 2 === 1 ? 'hour' : 'hours'}`, (h - 2) * e.hour]);
  e.options.filter(o => v.opts.includes(o[0])).forEach(o => rows.push(o)); if (v.amp) rows.push(['Amplification', s.amp]); if (v.miles > 0) rows.push([`Travel, ${v.miles} miles`, v.miles * s.mile]); if (v.discount > 0) rows.push(['Discount', -v.discount]);
  const t = Math.max(0, Math.round(rows.reduce((a, r) => a + r[1], 0))), clash = S.bookings.filter(b => b.status === 'confirmed' && b.date === v.date);
  return `<dl>${rows.map(([a, n]) => `<dt>${esc(a)}</dt><dd>${n < 0 ? '−' : ''}${money(Math.abs(n))}</dd>`).join('')}</dl><span class="dim">Total</span><output>${money(t)}</output><p class="mt1">${money(t * s.deposit / 100)} deposit holds the date</p><p class="dim">${clash.length ? `Already booked that day: ${esc(clash.map(b => b.title).join(', '))}` : 'No other confirmed event on that day'}</p><button class="go" form="qq">Send quote</button>`;
}
const jobCard = b => {
  const c = by('clients', b.clientId), B = (a, l, g = '') => `<button class="${g}" data-act="${a}" data-id="${esc(b.id)}">${l}</button>`, n = ago(b.touched);
  const body = b.status === 'request' ? `<p class="dim lines" data-typed>${esc(b.notes)}</p><div class="row">${B('price', 'Price this request', 'go')}${B('decline', 'Decline', 'txt')}</div>`
    : b.status === 'sent' ? `<span class="tag ${followDue(b) ? 'due' : 'mute'}">${followDue(b) ? 'Follow up now' : 'Waiting'}: last contact ${n < 1 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`}</span><div class="row">${B('follow', 'Follow up', followDue(b) ? 'go' : '')}${B('accept', 'Client accepted')}${B('decline', 'Lost', 'txt')}</div>`
      : `<span class="tag ${b.missing.length ? 'due' : 'ok'}">${b.missing.length ? `Needs ${lacks(b)}` : 'Details complete'}</span> <span class="tag ${b.deposit ? 'ok' : 'due'}">${b.deposit ? 'Deposit in' : `${money(b.dep)} deposit due`}</span><div class="row">${b.missing.length ? B('edit', 'Add details', 'go') : ''}${b.deposit ? '' : B('deposit', 'Deposit received')}</div>`;
  return `<div class="card"><b><a href="#admin-event-${esc(b.id)}">${esc(b.title)}</a></b><span class="dim">${esc(c?.name)}, ${short(b.date)}, ${esc(ens(b).name)}${b.status !== 'request' ? `, ${money(b.total)}` : ''}</span><div class="mt0">${body}</div></div>`;
};
const VIDEO = (list, x) => `<ul class="list">${videoLinks(x, list)}</ul>`;
const admin = {
  quotes: () => {
    const v = draftQuote(), rq = v.rid && by('bookings', v.rid), got = ens(v), e = got.id && got, col = (t, st, no) => { const l = S.bookings.filter(b => b.status === st).sort((a, b) => a.touched.localeCompare(b.touched)); return `<section><h3>${t}</h3>${l.map(jobCard).join('') || `<p class="dim">${no}</p>`}</section>`; };
    return head('Quick quote', `<button data-act="clearq">Clear form</button>`) + (e ? `<div class="quote"><form id="qq" data-draft class="grid">${rq ? `<p class="w6 note m0">Pricing the request: <b>${esc(rq.title)}</b></p>` : ''}<input type="hidden" name="rid" value="${esc(v.rid)}">
    ${fields([{ k: 'clientId', l: 'Client', type: 'select', opts: [['new', 'New client'], ...S.clients.map(c => [c.id, c.org ? `${c.name}, ${c.org}` : c.name])] }, { k: 'type', l: 'Event', type: 'select', opts: TYPES },
    ...(v.clientId === 'new' ? [{ k: 'name', l: 'Client name', req: 1, max: 80 }, { k: 'email', l: 'Email', type: 'email', req: 1 }, { k: 'phone', l: 'Phone', type: 'tel', max: 40 }, { k: 'lang', l: 'Language of emails', type: 'select', opts: LANGSEL }] : []),
    { k: 'date', l: 'Date', type: 'date', w: 'w2', req: 1 }, { k: 'start', l: 'Start', type: 'time', w: 'w2 h' }, { k: 'hours', l: 'Hours', type: 'number', w: 'w2 h', min: 1, max: 12, step: .5 }, { k: 'ens', l: 'Ensemble or musician', type: 'select', opts: [...S.ensembles.map(x => [x.id, x.name]), ...S.artists.map(x => [SOLO + x.id, `${x.name}, ${x.role}`]), ...(playersOf(v.ens).length > 1 ? [[v.ens, e.name]] : [])] }, { k: 'venue', l: 'Venue' },
    { k: 'opts', l: 'Options', type: 'checks', opts: e.options.map(o => [o[0], o[1] ? `${o[0]} (${money(o[1])})` : o[0]]) }, { k: 'amp', l: `Amplification (${money(S.settings.amp)})`, type: 'check', w: 'w2' }, { k: 'miles', l: 'Travel miles', type: 'number', w: 'w2 h', max: 5000 }, { k: 'discount', l: 'Discount ($)', type: 'number', w: 'w2 h' }], 'qq', v)}</form><div class="ticket" id="ticket">${ticket(v)}</div></div>` : '<p class="empty mb2">Add an ensemble first, then you can price quotes.</p>') + `
    <h2>From request to confirmed</h2><div class="cols">${col('New requests', 'request', 'No new requests.')}${col('Quotes to follow up', 'sent', 'Nothing waiting for an answer.')}${col('Details and deposit', 'accepted', 'Nothing pending. Accepted quotes wait here until both are in.')}</div>
    <p class="dim mt2">When the details are complete and the deposit is in, the event moves to Confirmed events and the confirmation email goes out by itself. The reminder follows 48 hours before the event.</p>`;
  },
  events: () => { const [n, ...rest] = confirmed().filter(b => b.date >= S.today), past = confirmed().filter(b => b.date < S.today).reverse(); return head('Confirmed events', `<a class="btn" href="#admin-calendar">Open calendar</a>`) + (n ? `<div class="next"><div class="pic">${scene(artOf(ens(n)))}</div><div><span>Next event</span><h2>${esc(n.title)}</h2><p>${fdate(n.date)}<br>Call ${ftime(n.call)}, music ${span(n)}<br>${esc(n.venue)}, ${esc(n.address)}</p><a class="btn" href="#admin-event-${esc(n.id)}">See all details</a></div></div>${rest.length ? `<h2>Upcoming</h2>${rest.map(b => evRow(b, 'admin')).join('')}` : ''}` : '<p class="empty">No confirmed events yet. They appear here once details and deposit are in.</p>') + (past.length ? `<h2 class="mt3">Past</h2>${past.map(b => evRow(b, 'admin')).join('')}` : ''); },
  event: id => { const b = by('bookings', id); if (!b) return admin.events(); const c = by('clients', b.clientId), T = (a, l) => `<button class="txt" data-act="${a}" data-id="${esc(b.id)}">${l}</button>`, okTag = e => e.ok === 'failed' ? '<span class="tag due">Not sent</span>' : e.ok === 'demo' ? '<span class="tag mute">Demo, not sent</span>' : '';
    return `<p><a href="#admin-events">All confirmed events</a></p>` + head(esc(b.title), `${statusTag(b)}<button data-act="edit" data-id="${esc(b.id)}">Edit details</button>`) + sheet(b) + `<div class="split"><section><h2>Client</h2><ul class="list"><li><b>${esc(c?.name)}</b><span class="dim">${esc(c?.type)}</span></li><li>${esc(c?.phone)}</li><li>${esc(c?.email)}</li></ul></section>
    <section><h2>Money</h2><ul class="list"><li>Total<b>${money(b.total)}</b></li><li>Deposit ${money(b.dep)}<span>${b.deposit ? `<span class="tag ok">Received</span>${T('undeposit', 'Undo')}` : '<span class="tag due">Due</span>'}</span></li><li>Balance ${money(b.total - b.dep)}<span>${b.balance ? `<span class="tag ok">Received</span>${T('unbalance', 'Undo')}` : '<span class="tag">Open</span>'}</span></li></ul></section>
    <section><h2>Musicians</h2><ul class="list">${b.crew.map(a => by('artists', a)).filter(Boolean).map(a => `<li><span><b>${esc(a.name)}</b> ${esc(a.role)}</span><span class="tag ${b.acks.includes(a.id) ? 'ok' : 'mute'}">${b.acks.includes(a.id) ? 'Said yes' : 'No reply yet'}</span></li>`).join('') || '<li>No musicians assigned</li>'}</ul></section>
    <section><h2>Emails</h2><ul class="list">${b.emails.map((e, i) => `<li><span>${esc(e.kind)}<br><small>${stamp(e.at)}</small></span><span>${okTag(e)}${e.ok === 'failed' ? `<button class="txt" data-act="resend" data-id="${esc(b.id)}" data-kind="${esc(e.kind)}" data-i="${i}">Send again</button>` : ''}<button class="txt" data-act="mail" data-id="${esc(b.id)}" data-i="${i}">Read</button></span></li>`).join('')}${b.status === 'confirmed' && b.start && b.reminded !== `${b.date}T${b.start}` && b.date >= S.today ? `<li><span>48-hour reminder<br><small>Goes out 48 hours before the event</small></span><button class="txt" data-act="mail" data-id="${esc(b.id)}" data-kind="48-hour reminder">Preview</button></li>` : ''}</ul></section></div>${b.notes ? `<p class="note mt2 lines" data-typed><b>Client’s note:</b> ${esc(b.notes)}</p>` : ''}
    <p class="mt2">${T('decline', 'Cancel this event')}</p>`; },
  calendar: () => head('Calendar') + calendar(S.bookings.filter(b => b.date), 'admin'),
  ensembles: () => head('Ensembles', '<button class="go" data-act="edens">Add ensemble</button>') + `<div class="gal">${S.ensembles.map(e => `<article>${clip(e)}<h3>${esc(e.name)}</h3><span class="dim">${esc(e.line)}. ${money(e.price)} for 2 hours, ${money(e.hour)} per extra hour.</span><h4>Options</h4><ul>${e.options.map(o => `<li class="row between"><span>${esc(o[0])}</span><span>${o[1] ? money(o[1]) : 'Included'}</span></li>`).join('')}</ul>${VIDEO('ensembles', e)}<div class="row mt1"><button data-act="edens" data-id="${esc(e.id)}">Edit</button><button data-act="addvid" data-list="ensembles" data-id="${esc(e.id)}">Add video link</button></div></article>`).join('')}</div>`,
  artists: () => head('Other artists', `<button class="go" data-act="edart">Add artist</button>`) + (S.artists.length ? `<div class="gal">${S.artists.map(a => `<article>${a.photo ? `<div class="pic tallpic">${face(a)}</div>` : clip(a)}<h3>${esc(a.name)}</h3><b>${esc(a.role)}</b> ${a.public ? '<span class="tag ok">On Choose Musician</span>' : ''}<br><span class="dim">${a.price ? `${money(a.price)} for 2 hours, ${money(a.hour || 0)} per extra hour.` : 'No price set yet.'}</span><p class="mt0">${esc(a.bio)}</p><span class="dim">${esc(a.phone)}<br>${esc(a.email)}</span>${VIDEO('artists', a)}<div class="row mt1"><button data-act="edart" data-id="${esc(a.id)}">Edit</button><button data-act="addvid" data-list="artists" data-id="${esc(a.id)}">Add video link</button></div></article>`).join('')}</div>` : '<p class="empty">No artists yet. Add each musician with the email they will use to sign in.</p>'),
  clients: () => head('Client info', `<button class="go" data-act="edcli">Add client</button>`) + (S.messages.length ? `<section class="note mb2"><h3>Messages from the website</h3>${S.messages.map(m => `<p class="lines" data-typed><b>${esc(m.name)}</b>, ${esc(m.email)}: ${esc(m.text)} <button class="txt" data-act="delmsg" data-id="${esc(m.id)}">Done</button></p>`).join('')}</section>` : '') + `<div class="grid mb2"><label class="f">Search<input id="cq" type="search" placeholder="Name, company, email or phone"></label><label class="f">Type<select id="ct">${opt(['All types', ...CTYPES], 'All types')}</select></label></div><div id="clist">${clientTable('', 'All types')}</div>`,
  repertoire: () => { const cnt = {}; S.bookings.forEach(b => b.rep.forEach(r => cnt[r] = (cnt[r] || 0) + 1)); return head('Repertoire list', `<button class="go" data-act="addrep">Add piece</button>`) + `<p>Clients tick their choices from this list once their event is confirmed.</p><div class="genres">${genres().map(g => `<section><h3>${esc(g)}</h3><ul>${S.repertoire.filter(r => r.genre === g).map(r => `<li><span class="piece">${esc(r.title)}<small>${esc(r.by)}${cnt[r.id] ? `, chosen for ${cnt[r.id]} ${cnt[r.id] > 1 ? 'events' : 'event'}` : ''}</small></span><button class="txt" data-act="delrep" data-id="${esc(r.id)}" aria-label="Remove ${esc(r.title)}">Remove</button></li>`).join('')}</ul></section>`).join('')}</div>`; },
  payments: () => {
    const l = S.bookings.filter(b => ['accepted', 'confirmed'].includes(b.status)).sort(byDate), sum = f => l.reduce((s, b) => s + f(b), 0), got = b => (b.deposit ? b.dep : 0) + (b.balance ? b.total - b.dep : 0), td = (k, v, c = '') => `<td data-l="${tr(k)}" class="${c}">${v}</td>`;
    return head('Payments') + `<div class="sums"><div>Booked<b>${money(sum(b => b.total))}</b></div><div>Received<b>${money(sum(got))}</b></div><div>Still to come<b>${money(sum(b => b.total - got(b)))}</b></div></div>
    ${l.length ? `<table class="stack"><thead><tr><th>Event</th><th>Date</th><th class="num">Total</th><th class="num">Deposit</th><th class="num">Balance</th></tr></thead><tbody>${l.map(b => `<tr>${td('Event', `<b><a href="#admin-event-${esc(b.id)}">${esc(b.title)}</a></b>`)}${td('Date', short(b.date))}${td('Total', money(b.total), 'num')}${td('Deposit', b.deposit ? `<span class="tag ok">${money(b.dep)} in</span>` : `<button data-act="deposit" data-id="${esc(b.id)}">Record ${money(b.dep)}</button>`, 'num')}${td('Balance', b.balance ? `<span class="tag ok">${money(b.total - b.dep)} in</span>` : `<button data-act="balance" data-id="${esc(b.id)}" ${b.deposit ? '' : 'disabled'}>Record ${money(b.total - b.dep)}</button>`, 'num')}</tr>`).join('')}</tbody></table>` : '<p class="empty">Accepted quotes appear here.</p>'}
    <p class="note mt2">This page records payments you receive by check, transfer or another way. Clients can’t pay on the website, and no card details are collected.</p>`;
  },
  settings: () => { const t = S.me.demo ? [] : toDo(); return head('Settings', '<button data-act="testmail">Send a test email to me</button>') + (t.length ? `<section class="note mb2"><h3>Before you open</h3><ul class="todo">${t.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '') + `<form id="set" data-draft class="grid">${fields([
    { k: 'phone', l: 'Phone shown to visitors', type: 'tel', max: 40 }, { k: 'email', l: 'Email shown to visitors', type: 'email', hint: 'Clients’ replies to our emails also go here.' },
    { k: 'instagram', l: 'Instagram link', type: 'url', ph: 'https://' }, { k: 'youtube', l: 'YouTube link', type: 'url', ph: 'https://' }, { k: 'facebook', l: 'Facebook link', type: 'url', ph: 'https://' }, { k: 'tiktok', l: 'TikTok link', type: 'url', ph: 'https://' },
    { k: 'payInfo', l: 'How clients pay the deposit', type: 'area', w: 'w6', hint: 'Shown to a client after they accept their quote.' },
    { k: 'deposit', l: 'Deposit (%)', type: 'number', w: 'w2', max: 100 }, { k: 'amp', l: 'Amplification ($)', type: 'number', w: 'w2 h', max: 10000 }, { k: 'mile', l: 'Travel, per mile ($)', type: 'number', w: 'w2 h', max: 100, step: .01 },
    { k: 'tz', l: 'Time zone', w: 'w6', hint: 'Used for the 48-hour reminder, for example America/Chicago.' }], 'set', { ...S.settings, ...DR.set })}<div class="w6"><button class="go">Save</button></div></form>`; },
};
const evRow = (b, who) => `<a class="ev" href="#${who}-event-${esc(b.id)}">${dt(b.date)}<div><h3>${esc(b.title)}</h3><span class="dim">${esc(ens(b).name)}</span></div><div>${ftime(b.call)} call, ${ftime(b.start)} start<br><span class="dim">${esc(b.venue)}</span></div>${who === 'admin' ? `<span class="tag ${b.rep.length ? 'ok' : ''}">${b.rep.length ? 'Music chosen' : 'Music not chosen'}</span>` : `<span class="tag ${b.acked ? 'ok' : 'due'}">${b.acked ? 'You said yes' : 'Please reply'}</span>`}</a>`;
function clientTable(q, t) {
  const l = S.clients.filter(c => (t === 'All types' || c.type === t) && `${c.name} ${c.org} ${c.email} ${c.phone}`.toLowerCase().includes(q.toLowerCase())), td = (k, v, c = '') => `<td data-l="${tr(k)}" class="${c}">${v}</td>`;
  return l.length ? `<table class="stack"><thead><tr><th>Name</th><th>Type</th><th>Email</th><th>Phone</th><th>Website</th><th></th></tr></thead><tbody>${l.map(c => `<tr>${td('Name', `<span><b>${esc(c.name)}</b>${c.org ? `<br><small>${esc(c.org)}</small>` : ''}</span>`)}${td('Type', esc(c.type))}${td('Email', esc(c.email), 'any')}${td('Phone', esc(c.phone))}${td('Website', c.website ? `<a href="${esc(webUrl(c.website))}" target="_blank" rel="noopener noreferrer">${esc(c.website)}</a>` : '–', 'any')}<td><button data-act="edcli" data-id="${esc(c.id)}" aria-label="Open ${esc(c.name)}">Open</button></td></tr>`).join('')}</tbody></table>` : `<p class="empty">${S.clients.length ? 'No clients match that search.' : 'No clients yet. They are added by themselves when someone asks for a quote.'}</p>`;
}
// Event sheet shared by administrator and musicians
function sheet(b) {
  const f = (l, v, c = '') => `<div class="${c}"><dt>${l}</dt><dd data-typed>${esc(v) || 'To be set'}</dd></div>`, pieces = b.rep.map(r => by('repertoire', r)).filter(Boolean);
  return `<dl class="facts">${f('Date', b.date ? fdate(b.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '', 'hot')}${f('Call time', ftime(b.call), 'hot')}${f('Performance', span(b), 'hot')}${f('Venue', [b.venue, b.address].filter(Boolean).join(', '), 'wide')}${f('Dress code', b.dress)}${f('Ensemble', [ens(b).name, ...b.opts].join(', '))}${f('Sound', b.amp ? 'Amplified' : 'Acoustic')}${f('Equipment', b.equip, 'wide')}${f('Parking', b.parking, 'wide')}</dl>
  <section class="mb2"><h2>Repertoire</h2>${pieces.length ? `<ul class="list split tight">${pieces.map(p => `<li>${esc(p.title)}<small>${esc(p.by)}</small></li>`).join('')}</ul>` : '<p class="empty">The client has not chosen the music yet.</p>'}${b.repNote ? `<p class="note mt1 lines" data-typed><b>Client’s note:</b> ${esc(b.repNote)}</p>` : ''}</section>`;
}
let month = null;
function calendar(list, who) {
  month ??= (() => { const n = list.filter(b => b.date >= S.today).map(b => b.date).sort()[0] || S.today; return D(n.slice(0, 8) + '01'); })();
  const y = month.getFullYear(), m = month.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), cells = Math.ceil((first + days) / 7) * 7, pre = `${y}-${pad(m + 1)}`, inM = list.filter(b => b.date.startsWith(pre)).sort(byDate);
  const link = b => `#${who}-event-${esc(b.id)}`;
  return `<div class="row between mb1"><h2 class="m0">${month.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' })}</h2><div class="row"><button data-act="mon" data-d="-1" aria-label="Previous month" title="Previous month">${arrow('M15 5l-7 7 7 7')}</button><button data-act="mon" data-d="0">Today</button><button data-act="mon" data-d="1" aria-label="Next month" title="Next month">${arrow('M9 5l7 7-7 7')}</button></div></div>
  <div class="month">${[3, 4, 5, 6, 7, 8, 9].map(n => `<div class="wd">${fdate(`2026-05-${pad(n)}`, { weekday: 'short' })}</div>`).join('')}${[...Array(cells)].map((_, i) => { const d = new Date(y, m, i - first + 1), k = ymd(d); return `<div class="${d.getMonth() !== m ? 'off' : ''} ${k === S.today ? 'today' : ''}"><time datetime="${k}">${d.getDate()}</time>${list.filter(b => b.date === k).map(b => `<a href="${link(b)}" class="${b.status === 'confirmed' ? '' : 'soft'}" title="${esc(b.title)}">${b.start ? ftime(b.start) + ' ' : ''}${esc(b.title)}</a>`).join('')}</div>`; }).join('')}</div>
  ${who === 'admin' ? '<p class="dim mt1">Solid entries are confirmed. Dashed ones are requests and quotes still open.</p>' : ''}<h2 class="mt2">This month</h2>${inM.map(b => b.status === 'confirmed' ? evRow(b, who) : `<a class="ev" href="${link(b)}">${dt(b.date)}<div><h3>${esc(b.title)}</h3><span class="dim">${esc(ens(b).name)}</span></div><div class="dim">Not confirmed yet</div>${statusTag(b)}</a>`).join('') || '<p class="empty">Nothing booked this month.</p>'}`;
}

// ---------- Musicians ----------
const gigs = () => S.bookings.filter(b => b.asMusician).sort(byDate);
const musician = {
  calendar: () => head('Your calendar') + calendar(gigs(), 'musician'),
  events: () => head('Event details') + (gigs().filter(b => b.date >= S.today).map(b => evRow(b, 'musician')).join('') || '<p class="empty">You have no upcoming events.</p>'),
  event: id => { const b = gigs().find(x => x.id === id); if (!b) return musician.events();
    return `<p><a href="#musician-events">All your events</a></p>` + head(esc(b.title), b.acked ? '<span class="tag ok">You said yes</span>' : `<button class="go" data-act="ack" data-id="${esc(b.id)}">Yes, I will be there</button>`) + sheet(b) + `<h2>Playing with you</h2><ul class="list">${b.with.map(a => `<li><b>${esc(a[0])}</b><span>${esc(a[1])}</span></li>`).join('') || '<li>Nobody else is assigned yet</li>'}</ul>`; },
};

// The browser tab: gig-helper | <where you are>
const PAGES = { ...Object.fromEntries(NAV), thanks: 'Request a quote', privacy: 'Privacy', 'sign-in': 'Sign in' };
const setTitle = where => { document.title = `gig-helper | ${where}`; };

// ---------- Which page to show. The address only picks a page: what is on it comes from the server's answer ----------
let last;
// How tall the bars above the page are, so the home picture can fill exactly the rest of the screen
const bars = new ResizeObserver(() => { const s = document.documentElement.style, h = q => $(q).offsetHeight; s.setProperty('--bars', `${h('#uat') + h('#demobar') + h('#topbar')}px`); s.setProperty('--topbar', `${h('#topbar')}px`); });
['#uat', '#demobar', '#topbar'].forEach(q => bars.observe($(q)));
function render() {
  const h = location.hash.slice(1) || 'home', m = h.match(/^(admin|musician)-(event)-(.+)$/) || h.match(/^(admin|musician)-(.+)$/); let html;
  if (m && S.me[m[1]]) {
    const V = m[1] === 'admin' ? admin : musician, k = Object.hasOwn(V, m[2]) ? m[2] : m[1] === 'admin' ? 'quotes' : 'calendar', due = m[1] === 'admin' && S.bookings.filter(b => b.status === 'request' || followDue(b)).length;
    const links = m[1] === 'admin' ? ADMIN.map(([a, l]) => [`admin-${a}`, l, a === 'quotes' ? due : a === 'clients' ? S.messages.length : a === 'settings' && !S.me.demo ? toDo().length : 0]) : [['musician-calendar', 'Calendar'], ['musician-events', 'Event details', gigs().filter(b => !b.acked && b.date >= S.today).length]];
    const b = k === 'event' && S.bookings.find(x => x.id === m[3]);
    setTitle(b ? b.title : tr(m[1] === 'admin' ? ADMIN.find(x => x[0] === k)?.[1] || 'Confirmed events' : k === 'calendar' ? 'Calendar' : 'Event details'));
    html = shell(links, `${m[1]}-${k === 'event' ? b && b.status !== 'confirmed' ? 'quotes' : 'events' : k}`, V[k](m[3]));
  } else {
    const e = h.match(/^ensemble-(.+)$/), a = h.match(/^musicians-(.+)$/), page = m ? S.me.email ? 'home' : 'sign-in' : a ? 'musicians' : h;
    const shown = e && by('ensembles', e[1]); setTitle(tr(shown ? shown.name : e ? 'Ensembles' : Object.hasOwn(PAGES, page) ? PAGES[page] : 'Home'));
    html = `<div>${e ? client.ensemble(e[1]) : a ? client.musicians(a[1]) : (Object.hasOwn(client, page) && page !== 'ensemble' ? client[page] : client.home)()}${siteFoot()}</div>`;
  }
  if (navAt === 'musicians' && h.startsWith('musicians') ) setTitle(pickTitle());
  if (m && S.me[m[1]]) navAt = null;
  bar(); app.innerHTML = html; fillNews(); startPreviews();
  if (last !== h) { if (last !== undefined) scrollTo(0, 0); last = h; $('.side [aria-current], .site nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
}
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
const homeOf = () => S.me.admin ? 'admin-quotes' : S.me.musician && !S.me.client ? 'musician-calendar' : S.me.client ? 'my-event' : 'home';

// ---------- Music choices save by themselves, one request at a time ----------
let mt, saving = false, again = false;
function saveMusic(b) { clearTimeout(mt); mt = setTimeout(async () => {
  if (saving) { again = true; return; } saving = true;
  try { await api('POST', `/my-events/${b.id}/music`, { rep: b.rep, repNote: b.repNote }); } catch (e) { toast(e.message); load(); }
  saving = false; if (again) { again = false; saveMusic(b); }
}, 500); }

// ---------- Buttons ----------
const step = (d, s) => send('POST', `/admin/bookings/${d.id}/${s}`), listOf = { ensembles: 'ensemble', artists: 'artist' };
const act = {
  close: () => dlg.close(),
  signout: async d => { if (await send('POST', '/auth/signout', { everywhere: !!d.all }, false)) { DR = {}; await load(); go('home'); } },
  recode: () => { delete DR.code; render(); },
  play: async d => { DR = {}; month = null; if (await send('POST', '/demo/play', { role: d.role }, false)) go(homeOf()); },
  demoexit: async () => { DR = {}; month = null; if (await send('POST', '/demo/exit', {}, false)) go('admin-quotes'); },
  demoreset: () => sure('Reset the demo?', 'This puts all the sample data back and removes anything you added. The real site is not touched.', 'Reset demo', () => send('POST', '/demo/reset')),
  testmail: () => send('POST', '/demo/test-email'),
  video: d => { show(d.title, `<div class="pic mt1"><iframe class="frame" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="${esc(d.title)}" src="${esc(embed(d.url))}"></iframe></div>${d.sample ? '<p class="dim mt1">Sample video. Our own videos are coming soon.</p>' : ''}`, 'film'); },
  pick: d => picked.includes(d.id) ? pick(picked.filter(x => x !== d.id)) : picked.length < 8 ? pick([...picked, d.id]) : toast('You can choose up to 8 musicians.'),
  unpick: () => { pick([]); $('.faces button').focus(); },
  plan: () => $('#plan').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }),
  day: d => { DR.hire = { ...DR.hire, ...read($('#hire')), date: d.d }; drawDays(`.days [data-d="${d.d}"]`); },
  daymon: d => { keepHire(); monthList = false; dayMonth = new Date(dayMonth.getFullYear(), dayMonth.getMonth() + +d.d, 1, 12); drawDays(`[data-act=daymon][data-d="${d.d}"]:not(:disabled)`); },
  months: () => { keepHire(); monthList = !monthList; drawDays(monthList ? '.months [aria-pressed=true]' : '.mname'); },
  month: d => { keepHire(); const t = D(S.today); monthList = false; dayMonth = new Date(t.getFullYear(), t.getMonth() + +d.d, 1, 12); drawDays('.mname'); },
  ask: d => { DR.ask = { ...DR.ask, ens: d.id }; go('quote'); },
  myaccept: d => { const b = by('bookings', d.id); sure('Accept this quote', `${b.title}: ${money(b.total)}, ${money(b.dep)} deposit.`, 'Accept this quote', () => send('POST', `/my-events/${d.id}/accept`, { total: b.total })); },
  ack: d => send('POST', `/gigs/${d.id}/yes`),
  clearq: () => { delete DR.qq; render(); },
  price: d => { const b = by('bookings', d.id); DR.qq = { ...draftQuote(), clientId: b.clientId, type: b.type, ens: b.ens, date: b.date, start: b.start, hours: b.hours, venue: b.venue, opts: b.opts, amp: b.amp, miles: b.miles, discount: 0, rid: b.id }; go('admin-quotes'); scrollTo({ top: 0 }); },
  accept: d => step(d, 'accept'), deposit: d => step(d, 'deposit'), undeposit: d => step(d, 'undeposit'), balance: d => step(d, 'balance'), unbalance: d => step(d, 'unbalance'),
  decline: async d => { const b = by('bookings', d.id), no = async () => { if (DR.qq?.rid === b.id) delete DR.qq; if (await step(d, 'decline')) toast(`${b.title} removed.`, () => step(d, 'restore')); }; if (b.status === 'confirmed' || b.status === 'accepted') sure('Cancel this event', `${b.title} will leave your calendar and the musicians’ pages. No email is sent, so please tell them yourself.`, 'Cancel this event', no); else no(); },
  letter: async (id, kind) => { try { return await api('GET', `/admin/bookings/${id}/letter?kind=${encodeURIComponent(kind)}`); } catch (e) { toast(e.message); return null; } },
  follow: async d => { const m = await act.letter(d.id, 'Follow-up'); if (!m) return; onSave = v => send('POST', `/admin/bookings/${d.id}/email`, { kind: 'Follow-up', ...v }); show('Follow up', `<form id="ed" class="grid mt1"><p class="w6 m0">To ${esc(m.to)}</p>${field({ k: 's', l: 'Subject', w: 'w6', req: 1, max: 200 }, 'ed', m.s)}${field({ k: 't', l: 'Message', type: 'area', w: 'w6', req: 1, max: 5000, rows: 12 }, 'ed', m.t)}<div class="w6"><button class="go">Send follow-up</button></div></form>`); },
  mail: async d => { const b = by('bookings', d.id), e = d.i !== undefined ? b.emails[+d.i] : null, m = e?.t ? { ...e, to: by('clients', b.clientId)?.email } : await act.letter(d.id, e?.kind || d.kind); if (m) show(m.s, `<p class="dim mt1">To ${esc(m.to)}</p><div class="mail" translate="no">${esc(m.t)}</div>`); },
  resend: d => { const e = by('bookings', d.id).emails[+d.i]; send('POST', `/admin/bookings/${d.id}/email`, { kind: d.kind, s: e.s, t: e.t }); },
  mon: d => { month = +d.d ? new Date(month.getFullYear(), month.getMonth() + +d.d, 1) : D(S.today.slice(0, 8) + '01'); render(); },
  edit: d => { const b = by('bookings', d.id); editor('Event details', [{ k: 'title', l: 'Event name', w: 'w6', req: 1, max: 120 }, { k: 'date', l: 'Date', type: 'date', req: 1, w: 'w2' }, { k: 'call', l: 'Call time', type: 'time', w: 'w2 h' }, { k: 'start', l: 'Performance start', type: 'time', w: 'w2 h' }, { k: 'venue', l: 'Venue' }, { k: 'address', l: 'Venue address', max: 240 }, { k: 'dress', l: 'Dress code', max: 200 }, { k: 'equip', l: 'Equipment', max: 600 }, { k: 'parking', l: 'Parking', w: 'w6', max: 600 }, { k: 'crew', l: 'Musicians', type: 'checks', opts: S.artists.map(a => [a.id, `${a.name}, ${a.role}`]) }], b, v => send('PUT', `/admin/bookings/${b.id}`, v)); },
  del: d => sure('Delete this entry?', 'This can’t be undone.', 'Delete', () => send('DELETE', `/admin/${d.kind}/${d.id}`)),
  edens: d => { const e = d.id && by('ensembles', d.id); editor(e ? e.name : 'Add ensemble', [{ k: 'name', l: 'Name', req: 1, max: 80 }, { k: 'line', l: 'Instruments' }, { k: 'price', l: 'Price for 2 hours ($)', type: 'number' }, { k: 'hour', l: 'Each extra hour ($)', type: 'number' }, { k: 'art', l: 'Placeholder picture', type: 'select', w: 'w6', opts: ARTS }, { k: 'about', l: 'Description', type: 'area', w: 'w6' }, { k: 'ol', l: 'Options, one per line, with the price after a comma', type: 'area', w: 'w6' }], { art: 'quartet', price: 0, hour: 0, ...e, ol: (e?.options || []).map(o => `${o[0]}, ${o[1]}`).join('\n') }, v => { const { ol, ...r } = v; return send('PUT', `/admin/ensemble/${e ? e.id : 'new'}`, { tune: 'canon', videos: [], ...e, ...r, options: ol.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.*?)(?:,\s*\$?(\d+))?$/); return [m[1], +(m[2] || 0)]; }) }); }, e ? `<button type="button" class="txt" data-act="del" data-kind="ensemble" data-id="${esc(e.id)}">Delete</button>` : ''); },
  addvid: d => { const x = by(d.list, d.id); editor(`Add a video for ${x.name}`, [{ k: 'title', l: 'Title', req: 1, w: 'w6', max: 120 }, { k: 'url', l: 'Link, starting with https://', type: 'url', req: 1, w: 'w6', ph: 'https://', max: 400, hint: 'YouTube and Vimeo videos play right on the site.' }], {}, v => send('PUT', `/admin/${listOf[d.list]}/${x.id}`, { ...x, videos: [...x.videos, v] })); },
  delvid: d => { const x = by(d.list, d.id); send('PUT', `/admin/${listOf[d.list]}/${x.id}`, { ...x, videos: x.videos.filter((_, i) => i !== +d.i) }); },
  edart: d => { const a = d.id && by('artists', d.id); editor(a ? a.name : 'Add artist', [{ k: 'name', l: 'Name', req: 1, max: 80 }, { k: 'role', l: 'Instrument or role', req: 1, max: 80 }, { k: 'email', l: 'Email', type: 'email', hint: 'They sign in with this address.' }, { k: 'phone', l: 'Phone', type: 'tel', max: 40 }, { k: 'price', l: 'Price for 2 hours ($)', type: 'number', w: 'h' }, { k: 'hour', l: 'Each extra hour ($)', type: 'number', w: 'h' }, { k: 'photo', l: 'Photo', type: 'select', opts: [['', 'No photo'], ...S.photos] }, { k: 'art', l: 'Placeholder picture', type: 'select', opts: ARTS }, { k: 'place', l: 'City or area', max: 80 }, { k: 'website', l: 'Website', type: 'url', max: 400, ph: 'https://' }, { k: 'instagram', l: 'Instagram', type: 'url', max: 400, ph: 'https://' }, { k: 'youtube', l: 'YouTube', type: 'url', max: 400, ph: 'https://' }, { k: 'lang', l: 'Language of emails', type: 'select', opts: LANGSEL }, { k: 'bio', l: 'Bio', type: 'area', w: 'w6' }, { k: 'highlight', l: 'Highlight, such as a famous venue', max: 80 }, { k: 'highlightUrl', l: 'Link to it', type: 'url', max: 400, ph: 'https://' }, { k: 'highlightText', l: 'About the highlight', max: 300, w: 'w6' }, { k: 'public', l: 'Show on the Choose Musician page', type: 'check', w: 'w6' }], a || { art: 'violin', lang: 'en' }, v => send('PUT', `/admin/artist/${a ? a.id : 'new'}`, { tune: 'canon', videos: [], ...a, ...v }), a ? `<button type="button" class="txt" data-act="del" data-kind="artist" data-id="${esc(a.id)}">Delete</button>` : ''); },
  edcli: d => { const c = d.id && by('clients', d.id), used = c && S.bookings.some(b => b.clientId === c.id); editor(c ? c.name : 'Add client', [{ k: 'name', l: 'Name', req: 1, max: 80 }, { k: 'type', l: 'Type', type: 'select', opts: CTYPES }, { k: 'org', l: 'Company', max: 120 }, { k: 'website', l: 'Website', max: 200 }, { k: 'email', l: 'Email', type: 'email', req: 1, hint: 'They sign in with this address.' }, { k: 'phone', l: 'Phone', type: 'tel', max: 40 }, { k: 'lang', l: 'Language of emails', type: 'select', w: 'w6', opts: LANGSEL }, { k: 'notes', l: 'Notes', type: 'area', w: 'w6', max: 2000 }], c || { type: 'Individual', lang: 'en' }, v => send('PUT', `/admin/client/${c ? c.id : 'new'}`, v), c ? used ? '<small>Has bookings, so it cannot be deleted.</small>' : `<button type="button" class="txt" data-act="del" data-kind="client" data-id="${esc(c.id)}">Delete</button>` : ''); },
  delmsg: d => send('DELETE', `/admin/message/${d.id}`),
  addrep: () => editor('Add piece', [{ k: 'title', l: 'Title', req: 1 }, { k: 'by', l: 'Composer or artist', max: 120 }, { k: 'genre', l: 'Genre', w: 'w6', req: 1, max: 60, hint: genres().join(', ') }], { genre: genres()[0] }, v => send('PUT', '/admin/repertoire/new', v)),
  delrep: d => { const r = by('repertoire', d.id); sure('Delete this entry?', r.title, 'Delete', () => send('DELETE', `/admin/repertoire/${d.id}`)); },
};

// ---------- Forms ----------
const submit = {
  start: async v => { const j = await send('POST', '/auth/start', { ...v, lang: LANG }, false); if (j) { DR.code = { email: v.email, message: j.message, test: j.testCode }; render(); $('#code-code')?.focus(); } },
  code: async v => { if (await send('POST', '/auth/verify', { email: DR.code.email, code: v.code }, false)) { DR = {}; S = await api('GET', '/state'); location.hash.startsWith('#my-event') && S.me.client ? render() : go(homeOf()); } },
  ask: async v => { if (await send('POST', '/requests', { ...v, lang: LANG }, false)) { delete DR.ask; if (S.me.email) S = await api('GET', '/state'); go('thanks'); } },
  hire: async v => {
    if (!v.date) { toast('Choose a day in the calendar first.'); $('#plan').scrollIntoView(); return; }
    if (await send('POST', '/requests', { ...v, ens: SOLO + chosen().map(x => x.id).join('+'), lang: LANG }, false)) { delete DR.hire; if (S.me.email) S = await api('GET', '/state'); go('thanks'); }
  },
  msg: async v => { if (await send('POST', '/messages', v, false)) { delete DR.msg; render(); toast('Thank you, your message is on its way.'); } },
  qq: async v => { const j = await send('POST', '/admin/quote', v, false); if (j) { delete DR.qq; render(); const b = by('bookings', j.open); act.mail({ id: b.id, i: b.emails.length - 1 }); } },
  set: async v => { if (await send('PUT', '/admin/settings', v, false)) { delete DR.set; render(); } },
  ed: async v => { const fn = onSave, r = await fn(v); if (r !== null && onSave === fn) dlg.close(); },
};
document.addEventListener('click', e => {
  if (e.target.closest('a.brand')) scrollTo(0, 0);
  const b = e.target.closest('[data-act]'); if (b) { if (Object.hasOwn(act, b.dataset.act)) act[b.dataset.act](b.dataset); } else if (e.target === dlg) dlg.close();
});
document.addEventListener('submit', e => { e.preventDefault(); if (Object.hasOwn(submit, e.target.id)) submit[e.target.id](read(e.target)); });
document.addEventListener('input', e => {
  const t = e.target, f = t.form;
  if (f?.hasAttribute('data-draft')) { DR[f.id] = { ...DR[f.id], ...read(f) }; if (f.id === 'qq') $('#ticket').innerHTML = ticket(draftQuote()); }
  if (t.id === 'cq' || t.id === 'ct') $('#clist').innerHTML = clientTable($('#cq').value.trim(), $('#ct').value);
  if (t.id === 'repNote') { const b = by('bookings', t.dataset.id); b.repNote = t.value; saveMusic(b); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'mine') { DR.mine = t.value; render(); }
  if (t.id === 'playas') { month = null; if (await send('POST', '/demo/play', { role: S.me.demo.role, as: t.value }, false)) render(); }
  if (['qq-clientId', 'qq-ens', 'ask-ens'].includes(t.id)) { if (t.id === 'qq-ens') DR.qq.opts = []; render(); document.getElementById(t.id)?.focus(); }
  if (t.classList.contains('pick')) { const b = by('bookings', t.closest('[data-id]').dataset.id); b.rep = t.checked ? [...b.rep, t.value] : b.rep.filter(x => x !== t.value); saveMusic(b); const s = $('.steps li:last-child'); s.classList.toggle('on', !!b.rep.length); s.querySelector('small').textContent = b.rep.length ? `${b.rep.length} pieces chosen` : 'Not chosen yet'; }
});
document.addEventListener('langchange', () => { if (S) render(); });
dlg.addEventListener('close', () => { if (dlg.open) return; onSave = null; document.body.append($('#toast')); dlg.innerHTML = ''; });
addEventListener('hashchange', () => { month = null; if (dlg.open) dlg.close(); render(); });
load().catch(e => { app.innerHTML = '<p class="loading"></p>'; app.firstChild.textContent = e.message; });
}
