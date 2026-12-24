// How often the site is used, and a check for small mistakes.
{
const { h, b, fill, head, clip, many, store: S, demo, SLIDES, openPath, openMessage, db } = window.Admin, { app } = S;

/* ---- numbers: counted per day, nothing about who visited ---- */
const TILES = [['visit', 'Visits'], ['cv', 'CV downloads'], ['contact', 'Contact form opened'], ['sent', 'Messages sent'], ['linkedin', 'LinkedIn clicks'], ['github', 'GitHub clicks'], ['project', 'Project links']];
const REACH = [['slide_experience', 'Experience'], ['slide_projects', 'Projects'], ['slide_education', 'Education'], ['slide_skills', 'Skills']];
const num = n => n.toLocaleString('en-IE'), today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const lastDays = n => { const end = Date.parse(today() + 'T00:00:00Z'); return Array.from({ length: n }, (_, i) => new Date(end - (n - 1 - i) * 864e5).toISOString().slice(0, 10)); };
const say = (d, o) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IE', { timeZone: 'UTC', ...o }), LONG = { weekday: 'long', day: 'numeric', month: 'long' };
// the demo makes up the same numbers for the same day every time
const sample = () => lastDays(90).flatMap(day => {
  const t = Date.parse(day) / 864e5, r = k => { const x = Math.sin(t * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, weekend = [0, 6].includes(new Date(day).getUTCDay()), visit = Math.round((weekend ? 3 : 8) + r(1) * (weekend ? 5 : 13));
  return [['visit', 1], ['cv', .16], ['contact', .11], ['sent', .04], ['linkedin', .14], ['github', .1], ['project', .19], ['slide_experience', .84], ['slide_projects', .69], ['slide_education', .5], ['slide_skills', .41]].map(([name, p], k) => ({ day, name, n: k ? Math.min(visit, Math.floor(visit * p + r(k + 2))) : visit })).filter(x => x.n);
});
let kept = null, span = 30;
const load = async () => {
  if (demo) return sample(); if (kept && Date.now() - kept.at < 60000) return kept.rows;
  // 90 days of 11 names is 990 rows, under the 1000 the database gives at once
  const { data, error } = await db().from('counts').select('day,name,n').gte('day', lastDays(90)[0]).order('day', { ascending: false }); if (error) throw error;
  kept = { at: Date.now(), rows: data }; return data;
};
const sum = (rows, name, days) => rows.reduce((t, r) => r.name === name && r.day >= days[0] ? t + r.n : t, 0);

const chart = (rows, days) => {
  const per = Object.fromEntries(rows.filter(r => r.name === 'visit').map(r => [r.day, r.n])), vals = days.map(d => per[d] || 0), top = Math.max(...vals), step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find(s => top <= s * 4) || 5000, max = Math.max(1, Math.ceil(top / step)) * step, n = days.length;
  const tip = h('span', { cls: 'dtip', hidden: true, 'aria-hidden': 'true' }), box = h('div', { cls: 'dbars', role: 'group', 'aria-label': 'Visits each day. Use the arrow keys to move between days.' });
  const show = i => { bars.forEach((x, k) => x.classList.toggle('on', k === i)); tip.hidden = i < 0; if (i < 0) return; tip.textContent = `${say(days[i], { weekday: 'short', day: 'numeric', month: 'short' })}: ${many(vals[i], 'visit')}`; const w = tip.offsetWidth, at = (i + .5) / n * box.clientWidth; tip.style.left = Math.max(0, Math.min(box.clientWidth - w, at - w / 2)) + 'px'; };
  const rest = () => show(bars.indexOf(document.activeElement));
  const bars = days.map((d, i) => h('button', { type: 'button', cls: 'dbar', tabIndex: i === n - 1 ? 0 : -1, 'aria-label': `${say(d, LONG)}, ${many(vals[i], 'visit')}`, onpointerenter: () => show(i), onclick: () => show(i), onfocus: () => { bars.forEach((x, k) => { x.tabIndex = k === i ? 0 : -1; }); show(i); }, onblur: () => show(-1),
    onkeydown: e => { const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 }[e.key]; if (e.key === 'Escape') show(-1); if (to === undefined) return; e.preventDefault(); bars[Math.max(0, Math.min(n - 1, to))].focus(); } }, h('i', { style: `height:${vals[i] / max * 100}%` })));
  box.append(...bars, tip); box.addEventListener('pointerleave', rest);
  const marks = n === 7 ? days.map((_, i) => i) : [0, 1, 2, 3].map(k => Math.round(k * (n - 1) / 3)), lines = []; for (let v = 0; v <= max; v += step) lines.push(h('div', { cls: 'line' + (v ? '' : ' zero'), style: `bottom:${v / max * 100}%`, 'aria-hidden': 'true' }, h('span', null, num(v))));
  marks.forEach(i => { const edge = n > 7 && (i === 0 ? ' first' : i === n - 1 ? ' last' : ''); box.append(h('span', { cls: 'dlab' + (edge || ''), 'aria-hidden': 'true', style: `left:${edge === ' first' ? 0 : edge === ' last' ? 100 : (i + .5) / n * 100}%` }, say(days[i], n === 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' }))); });
  return [h('div', { cls: 'days d' + n }, lines, box), h('details', { cls: 'more' }, h('summary', null, 'See it as a table'), h('div', { cls: 'scroll', tabIndex: 0, role: 'region', 'aria-label': 'Visits each day' }, h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Day'), h('th', { scope: 'col' }, 'Visits'))), h('tbody', null, days.map((d, i) => h('tr', null, h('th', { scope: 'row' }, say(d, LONG)), h('td', null, num(vals[i])))).reverse()))))];
};
const failed = again => [h('p', null, 'The numbers did not load. Check your connection and try again.'), h('div', { cls: 'acts gap' }, b('Try again', again))];

window.Admin.add({ id: 'visits', name: 'Visits', group: '', render(view) {
  const body = h('div', { cls: 'view' }), tabs = [7, 30, 90].map(n => b(`Last ${n} days`, () => { span = n; draw(); }, 'tab')); let rows = null;
  const draw = () => {
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', [7, 30, 90][i] === span)); if (!rows) return;
    const days = lastDays(span), all = sum(rows, 'visit', days);
    if (!rows.some(r => r.day >= days[0])) { fill(body, h('section', { cls: 'card pad' }, h('h2', null, 'No visits counted yet.'), h('p', { cls: 'soft' }, rows.length ? 'Try a longer time.' : 'Numbers appear here after someone opens the site.'))); return; }
    fill(body, h('dl', { cls: 'tiles' }, TILES.map(([k, l]) => h('div', null, h('dt', null, l), h('dd', null, num(sum(rows, k, days)))))),
      h('section', { cls: 'card pad' }, h('h2', null, 'Visits each day'), chart(rows, days)),
      h('section', { cls: 'card pad' }, h('h2', null, 'Slides people reach'), h('ul', { cls: 'reached' }, REACH.map(([k, l]) => { const n = sum(rows, k, days), p = Math.min(100, Math.round(n / Math.max(1, all) * 100)); return h('li', null, h('p', null, h('b', null, l), h('span', null, all ? `${num(n)}, ${p}% of visits` : num(n))), h('div', { 'aria-hidden': 'true' }, h('i', { style: `width:${p}%` }))); }))));
  };
  const get = async () => { fill(body, h('p', { cls: 'soft', role: 'status' }, 'Loading…')); try { rows = await load(); draw(); } catch (e) { console.warn(e); fill(body, h('section', { cls: 'card pad', role: 'alert' }, failed(get))); } };
  fill(view, head('Your website', 'Visits', 'How often the site is used.'), h('div', { cls: 'vbar' }, h('div', { cls: 'tabs', role: 'group', 'aria-label': 'Time shown' }, tabs), demo ? h('span', { cls: 'pill draft' }, 'Sample numbers') : null), body,
    h('p', { cls: 'soft' }, 'Only totals are kept: no cookies and nothing about who visited. Each action counts once per browser tab. People who ask not to be tracked are left out, so the real numbers are a little higher. Your own visits count too.'));
  draw(); if (demo) { rows = sample(); draw(); } else get();
} });

window.Admin.card(() => {
  const body = h('div'), get = async () => { fill(body, h('p', { cls: 'soft' }, 'Loading…')); try { const rows = await load(), days = lastDays(7), v = sum(rows, 'visit', days), c = sum(rows, 'cv', days); fill(body, rows.some(r => r.day >= days[0]) ? h('dl', { cls: 'nums' }, [[v, 'visits'], [c, 'CV downloads']].map(([n, l]) => h('div', null, h('dt', null, l), h('dd', null, num(n))))) : h('p', { cls: 'soft' }, rows.length ? 'No visits in the last 7 days.' : 'No visits counted yet.'), demo ? h('p', { cls: 'gap' }, h('span', { cls: 'pill draft' }, 'Sample numbers')) : null); } catch (e) { console.warn(e); fill(body, failed(get)); } };
  get(); return h('section', { cls: 'card pad' }, h('div', { cls: 'sh' }, h('h2', null, 'This week'), h('a', { href: '#/visits' }, 'All visits')), body);
});

/* ---- site check: reads the draft, changes nothing ---- */
// change page first, then open the field, so the page change does not take the focus away again
const jump = path => { const to = '#/' + path.split('.')[0]; if (location.hash === to) return openPath(path); addEventListener('hashchange', () => openPath(path), { once: true }); location.hash = to; };
const okLink = v => { if (!window.Content.https(v)) return false; try { return new URL(v).hostname.includes('.'); } catch { return false; } };
const okPhone = v => /^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15;
const LEFT = /lorem ipsum|\b(?:todo|tbc|tbd|xxx+)\b/i, TWICE = /(?<![\p{L}\p{N}'’-])(\p{L}+)\s+\1(?![\p{L}\p{N}'’-])/iu;
const check = () => {
  const first = [], look = [], blank = SLIDES.education.blank, skills = new Map();
  for (const [id, s] of Object.entries(SLIDES)) for (const p of s.parts(app.draft)) for (const f of p.f) {
    const at = `${p.at}.${f.k}`, v = S.get(app.draft, at), where = [s.name, p.group, p.name, f.label].filter((x, i, l) => x && l.indexOf(x) === i).join(', ');
    const put = (list, what, path = at, text = '') => list.push({ what, where, text, path });
    const words = (t, path) => {
      const twice = t.match(TWICE); if (/ {2,}/.test(t)) put(look, 'Two spaces in a row', path, t); if (twice) put(look, `The word “${twice[1]}” is there twice`, path, t);
      if (LEFT.test(t) || (id === 'education' && blank[f.k] && t.trim() === blank[f.k])) put(first, 'Placeholder text is still there', path, t);
    };
    if (f.list) {
      const seen = id === 'skills' ? skills : new Map(), filled = v.filter(t => t.trim());
      if (!filled.length && id === 'skills') put(first, 'This list is empty');
      v.forEach((t, i) => { const path = `${at}.${i}`, k = t.trim().replace(/\s+/g, ' ').toLowerCase(); if (!k) { if (filled.length || id !== 'skills') put(look, 'An empty line in the list', path); return; } if (seen.has(k)) put(look, `This ${f.one} is listed twice`, path, t); seen.set(k, 1); words(t, path); });
      if (v.length > 10) put(look, `${v.length} items in one list. 10 is the most that fits.`, `${at}.10`);
      continue;
    }
    if (!v.trim()) { if (!f.empty) put(first, 'This is empty'); continue; }
    if (f.kind === 'url') { if (!okLink(v.trim())) put(first, 'This link does not start with https:// or is not complete', at, v); continue; }
    if (f.kind === 'email') { if (!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]{2,}$/.test(v)) put(first, 'This email address looks wrong', at, v); continue; }
    if (at === 'contact.phone') { if (!okPhone(v)) put(first, 'This phone number looks wrong', at, v); continue; }
    words(v, at);
  }
  for (const m of app.messages) { const days = Math.floor((Date.now() - new Date(m.created_at)) / 864e5); if (!m.read && !m.archived && Date.now() - new Date(m.created_at) > 3 * 864e5) look.push({ what: `Unread for ${days} days`, where: `Messages, ${m.name}`, text: m.message, open: () => openMessage(m) }); }
  return { first, look };
};
window.Admin.add({ id: 'check', name: 'Site check', group: 'Library', render(view) {
  const { first, look } = check(), box = (title, lede, list) => list.length ? h('section', { cls: 'card pad' }, h('h2', null, `${title} (${list.length})`), h('p', { cls: 'soft' }, lede), h('ul', { cls: 'rows found' }, list.map(x => h('li', null, h('div', null, h('b', null, x.what), h('p', { cls: 'soft' }, x.where), x.text ? h('p', null, clip(x.text)) : null), b('Open it', x.open || (() => jump(x.path)), 'btn sm', { 'aria-label': `Open it: ${x.what}, ${x.where}` }))))) : null;
  fill(view, head('Library', 'Site check', 'Looks through your draft for small mistakes each time you open this page.'),
    first.length + look.length ? [box('Fix first', 'Sort these out before you publish.', first), box('Worth a look', 'These may be fine. You decide.', look)] : h('section', { cls: 'card pad' }, h('h2', null, 'Nothing to fix.'), h('p', { cls: 'soft' }, 'No empty text, repeats or broken-looking links in your draft.')),
    h('p', { cls: 'soft' }, 'This does not check spelling, and it does not open your links to see if they work.'));
} });
}
