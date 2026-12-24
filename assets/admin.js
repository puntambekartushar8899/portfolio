// The website editor. It is separate from the public site and is not linked from it.
{
const S = window.Store, { app } = S, { live, config } = window.Backend, demo = S.demo, { https, defaults, copy } = window.Content, root = document.getElementById('adminRoot');
const client = { db: null };
const IDLE = 30 * 60 * 1000; // signs out after 30 minutes without activity

const h = (tag, props, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props || {})) { if (k.startsWith('aria-') && v !== null && v !== undefined) { n.setAttribute(k, String(v)); continue; } if (v === null || v === undefined || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'cls') n.className = v; else if (k in n && !['list', 'form'].includes(k)) n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...kids.flat(9).filter(x => x || x === 0)); return n; };
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(9).filter(x => x || x === 0));
const b = (t, f, cls = 'btn', p) => h('button', { type: 'button', cls, onclick: f, ...p }, t);
const MARK = () => { const d = h('span', { cls: 'mk' }); d.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M3 6h19v5.300h-6.800V27H9.800V11.300H3z"/><circle cx="25" cy="23.500" r="3.500" fill="#f4c51c"/></svg>'; return d; };
const when = (s, long) => { const d = new Date(s), t = new Date(), days = Math.round((new Date(t.toDateString()) - new Date(d.toDateString())) / 864e5), time = d.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' }); if (long) return d.toLocaleString('en-IE', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); return days === 0 ? 'Today, ' + time : days === 1 ? 'Yesterday, ' + time : d.toLocaleDateString('en-IE', { day: 'numeric', month: 'short' }); };
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, unread = () => app.messages.filter(m => !m.read && !m.archived).length;
const toastBox = h('div', { cls: 'toasts', role: 'status' });
const toast = (t, action, f, bad) => { const n = h('div', { cls: 'toast' + (bad ? ' bad' : '') }, h('span', null, t), action ? b(action, () => { n.remove(); f(); }, 'lk') : null, b('Close', () => n.remove(), 'lk')); toastBox.replaceChildren(n); setTimeout(() => n.remove(), action ? 10000 : 5000); };
const oops = e => toast(e?.merged ? 'The site was also changed in another tab. Both sets of changes are here now. Check them, then publish.' : e?.stale ? 'The site was changed in another tab or device. The newest version is open now. Please check it and try again.' : e?.clash ? (e.one ? 'These words have another change. Use Publish changes to publish them together.' : 'These words were changed again later. Undo the newer change first.') : 'That did not save. Check your connection and try again.', null, null, true);
const act = async (f, done, action, g) => { try { await f(); if (done) toast(done, action, g); return true; } catch (e) { if (!e?.clash) console.warn(e); oops(e); return false; } };

/* ---- what can be edited on each slide ---- */
const F = (k, label, max, o = {}) => ({ k, label, max, ...o }), area = { area: 1 }, link = { kind: 'url', hint: 'Starts with https://' };
const DEG = [F('degree', 'Degree', 70), F('grade', 'Grade', 60, { empty: 1 }), F('school', 'College or university', 60), F('where', 'Place and years', 60), F('extra', 'One more line', 60, { empty: 1 }), F('subjects', 'Subjects', 48, { list: 10, one: 'subject' })];
const PIC = ['The moving picture always shows €1.87.', 'The moving picture always shows 45% and 84%.', 'The moving picture always shows 20% from 2016 to 2025.'];
const FILMS = [['numbers', 'Behind the numbers', 'Behind every number is a real person. I help you see them.'], ['answer', 'Find the answer', 'One number is a clue. Many make a pattern. I find it.'], ['dublin', 'Found in Dublin', 'Need a data analyst? In Ireland? Found.']];
const VERSIONS = [['pictures', 'Moving pictures', 'A coin, a crowd and a road play one after another.'], ['simple', 'Simple', 'Three rows of text with the main result of each project.']];
const SLIDES = {
  intro: { name: 'Intro', lede: 'The first thing visitors see, after the film.', parts: c => [
    { at: 'intro', name: 'Headline', sub: 'Role and main sentence', f: [F('role', 'Role', 50), F('say', 'Main sentence', 90, area)] },
    ...c.intro.facts.map((x, i) => ({ at: `intro.facts.${i}`, name: x.label || 'Fact', sub: x.main, f: [F('label', 'Label', 16), F('main', 'Main line', 44), F('small', 'Small line', 50, { empty: 1 })] }))] },
  experience: { name: 'Experience', lede: 'The job, and four pieces of work with moving pictures.', parts: c => [
    { at: 'experience', name: 'The job', sub: c.experience.company, f: [F('company', 'Company', 24), F('role', 'Role', 60, { area: 1, hint: 'Press Enter to choose where the line breaks.' }), F('team', 'Team', 60), F('dates', 'Dates', 50)] },
    ...c.experience.work.map((x, i) => ({ at: `experience.work.${i}`, name: x.title || 'Work', sub: `Picture ${i + 1} of 4`, f: [F('title', 'What he did', 34), F('text', 'One line about it', 90, area)] }))] },
  projects: { name: 'Projects', lede: 'Two versions of the slide, each with its own words.', parts: c => VERSIONS.flatMap(([v, n]) => c.projects[v].map((x, i) => ({ at: `projects.${v}.${i}`, version: v, group: n, tagged: c.projects.version === v ? 'On the site' : 'Saved', name: v === 'simple' ? x.name || 'Project' : x.title || 'Project', sub: v === 'simple' ? x.title : x.tools, note: v === 'pictures' ? PIC[i] : '',
    f: v === 'simple' ? [F('name', 'Project name', 60), F('title', 'Main result', 90, area), F('text', 'One line about it', 180, area), F('tools', 'Tools', 80), F('link', 'Link', 200, link)] : [F('title', 'Main result', 60, area), F('text', 'One line about it', 130, area), F('tools', 'Tools', 60), F('link', 'Link', 200, link)] }))) },
  education: { name: 'Education', lede: 'Degrees, newest first. The first one is shown largest.', list: 'education', max: 4, one: 'degree', blank: { degree: 'New degree', grade: '', school: 'College', where: 'Place, years', extra: '', subjects: [] }, parts: c => c.education.map((x, i) => ({ at: `education.${i}`, name: x.degree || 'Degree', sub: x.where, f: DEG })) },
  skills: { name: 'Skills', lede: 'Three short lists and the languages.', parts: c => [...c.skills.groups.map((x, i) => ({ at: `skills.groups.${i}`, name: x.title || 'List', sub: many(x.items.length, 'skill'), f: [F('title', 'Heading', 24), F('items', 'Skills', 34, { list: 10, one: 'skill' })] })), { at: 'skills', name: 'Languages', sub: c.skills.languages, f: [F('languages', 'Languages', 120, area)] }] },
  contact: { name: 'Contact details', lede: 'Used in the footer, the buttons and the contact form.', parts: () => [{ at: 'contact', name: 'Email and phone', sub: 'Footer and contact form', f: [F('email', 'Email', 100, { kind: 'email' }), F('phone', 'Phone', 24, { empty: 1, hint: 'Leave empty to hide it.' })] }, { at: 'contact', key: 'links', name: 'LinkedIn and GitHub', sub: 'Footer and first slide', f: [F('linkedin', 'LinkedIn', 200, link), F('github', 'GitHub', 200, link)] }] }
};
const problem = (f, v) => typeof v !== 'string' ? '' : !v.trim() ? (f.empty ? '' : 'This cannot be empty.') : f.kind === 'url' && !https(v.trim()) ? 'Start the link with https://' : f.kind === 'email' && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]{2,}$/.test(v) ? 'Add an email address like name@example.com.' : '';
const problems = () => Object.entries(SLIDES).flatMap(([id, s]) => s.parts(app.draft).flatMap(p => p.f.filter(f => problem(f, S.get(app.draft, p.at + '.' + f.k))).map(f => ({ id, p, f }))));

/* ---- live preview: the real page, in a frame, showing the draft ---- */
const SIZES = { computer: ['Computer', 1366, 768], tablet: ['Tablet', 820, 1180], phone: ['Phone', 390, 844], big: ['Large monitor', 1920, 1080], turned: ['Phone, turned sideways', 844, 390], wide: ['Tablet, turned sideways', 1180, 820], fold: ['Folding phone, open', 690, 829], small: ['Small phone', 320, 568] };
const live$ = (() => {
  let size = innerWidth < 700 ? 'phone' : 'computer', ready = false, want = {}, timer = 0;
  const frame = h('iframe', { title: 'Live preview of the website. Click anything in it to edit it.' }), hold = h('div', { cls: 'hold' }, frame), stage = h('div', { cls: 'stage' }, hold), state = h('span', { cls: 'soft' });
  if (demo) { frame.setAttribute('sandbox', 'allow-scripts'); }
  const quick = ['computer', 'tablet', 'phone'].map(k => b(SIZES[k][0], () => choose(k), 'sz', { 'data-s': k })), more = h('select', { 'aria-label': 'Other screens', onchange: () => choose(more.value || 'computer') }, h('option', { value: '' }, 'More screens'), Object.keys(SIZES).slice(3).map(k => h('option', { value: k }, SIZES[k][0])));
  const full = b('Full screen', () => { el.classList.toggle('full'); full.textContent = el.classList.contains('full') ? 'Close full screen' : 'Full screen'; fit(); }, 'lk');
  const el = h('section', { cls: 'card live', 'aria-label': 'Live preview' }, h('div', { cls: 'bar' }, h('b', null, 'Live preview'), h('span', { cls: 'szs', role: 'group', 'aria-label': 'Preview size' }, quick), more, full), stage, h('div', { cls: 'tip' }, h('p', { cls: 'soft' }, 'Click any words in the preview to edit them.'), h('span', { cls: 'cmp' }, h('span', { cls: 'szs', role: 'group', 'aria-label': 'Compare with the live site' }, 'BA'))));
  const fit = () => { const [, w, ht] = SIZES[size], room = stage.clientWidth, tall = el.classList.contains('full') ? stage.clientHeight : Math.max(320, Math.min(innerHeight - 230, 760)); if (!room) return; const k = Math.min(1, room / w, tall / ht); frame.style.width = w + 'px'; frame.style.height = ht + 'px'; frame.style.transform = `scale(${k})`; hold.style.width = w * k + 'px'; hold.style.height = ht * k + 'px'; };
  const choose = k => { size = k; quick.forEach(x => x.setAttribute('aria-pressed', x.dataset.s === k)); more.value = quick.some(x => x.dataset.s === k) ? '' : k; fit(); };
  let past = false; const src = () => copy(past ? app.live : app.draft), now = b('Now', () => side2(false), 'sz', { 'aria-pressed': true }), before = b('Before', () => side2(true), 'sz', { 'aria-pressed': false }), side2 = v => { past = v; now.setAttribute('aria-pressed', !v); before.setAttribute('aria-pressed', v); post({ content: src(), ...want }); };
  const post = m => ready && frame.contentWindow.postMessage(m, demo ? '*' : location.origin);
  const push = () => { clearTimeout(timer); if (past) side2(false); timer = setTimeout(() => post({ content: src(), ...want }), 120); };
  addEventListener('message', e => { if (e.source !== frame.contentWindow || (!demo && e.origin !== location.origin) || !e.data) return; if (e.data.ready) { ready = true; push(); } else if (typeof e.data.pick === 'string') { el.classList.contains('full') && full.click(); openPath(e.data.pick); } });
  el.querySelector('.cmp .szs').replaceChildren(before, now);
  new ResizeObserver(fit).observe(stage); addEventListener('resize', fit); addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('full')) full.click(); }); choose(size);
  return { el, push, fit, close() { if (el.classList.contains('full')) full.click(); }, start() { if (frame.dataset.on) return; frame.dataset.on = 1; if (demo) frame.srcdoc = window.PREVIEW_PAGE; else frame.src = '../?preview'; }, show(path, version, flash) { want = { show: path, version }; clearTimeout(timer); post({ content: src(), show: path, version, flash }); }, film: k => post({ content: copy(app.draft), show: 'intro', film: k }) };
})();

/* ---- the editor for one slide ---- */
let picked = {}, showLive = innerWidth > 1099, sure = null;
const label = (slide, p) => `${slide.name}: ${p.name}`;
const field = (slide, p, f, redraw) => {
  const path = `${p.at}.${f.k}`, id = 'f-' + path.replace(/\./g, '-'), what = label(slide, p), err = h('p', { cls: 'err', id: id + '-e' });
  if (f.list) {
    const list = S.get(app.draft, path), change = (fn, focus) => { S.edit(what, d => fn(S.get(d, path))); redraw(focus); };
    const row = (t, i) => { const inp = h('input', { type: 'text', value: t, maxLength: f.max, 'aria-label': `${f.label} ${i + 1}`, 'data-path': `${path}.${i}`, oninput: () => S.edit(what, d => { S.get(d, path)[i] = inp.value; }), onkeydown: e => { if (e.key === 'Enter' && list.length < f.list) { e.preventDefault(); change(l => l.splice(i + 1, 0, ''), `${path}.${i + 1}`); } } });
      return h('li', null, inp, b('↑', () => change(l => l.splice(i - 1, 0, l.splice(i, 1)[0]), `${path}.${i - 1}`), 'ic', { disabled: i === 0, 'aria-label': `Move ${t || f.one} up` }), b('↓', () => change(l => l.splice(i + 1, 0, l.splice(i, 1)[0]), `${path}.${i + 1}`), 'ic', { disabled: i === list.length - 1, 'aria-label': `Move ${t || f.one} down` }), b('×', () => { change(l => l.splice(i, 1), `${path}.${Math.max(0, i - 1)}`); const n = app.edits; toast('Removed.', 'Undo', () => { if (app.edits !== n) { toast('You changed something else since. Open History to undo it.', 'Open History', () => go('history')); return; } change(l => l.splice(i, 0, t), `${path}.${i}`); }); }, 'ic rm', { 'aria-label': `Remove ${t || f.one}`, title: 'Remove' })); };
    return h('fieldset', { cls: 'f' }, h('legend', null, f.label), h('ul', { cls: 'items' }, list.map(row)), list.length < f.list ? b(`Add a ${f.one}`, () => change(l => l.push(''), `${path}.${list.length}`), 'btn sm') : h('p', { cls: 'soft' }, `${f.list} is the most that fits on the slide.`));
  }
  const inp = h(f.area ? 'textarea' : 'input', { id, value: S.get(app.draft, path), maxLength: f.max, 'data-path': path, 'aria-describedby': id + '-e', oninput: () => { S.edit(what, d => S.set(d, path, f.k === 'role' && f.area ? inp.value : inp.value.replace(/\n/g, ' '))); check(); size(); } }), n = h('span', { cls: 'soft cnt' });
  if (f.area) inp.rows = 2; else inp.type = f.kind || 'text';
  const size = () => { const left = f.max - inp.value.length; n.textContent = left <= 15 ? (left ? `${left} left` : 'Full') : ''; }, check = () => { const m = problem(f, inp.value); err.textContent = m; inp.setAttribute('aria-invalid', Boolean(m)); }; check(); size();
  return h('div', { cls: 'f' }, h('label', { htmlFor: id }, f.label, n), inp, f.hint ? h('p', { cls: 'soft' }, f.hint) : null, err);
};
const slideScreen = (id, view) => {
  const slide = SLIDES[id], list = h('section', { cls: 'card parts' }), panel = h('section', { cls: 'card pad' }), key = p => p.key || p.at;
  const now = () => { const ps = slide.parts(app.draft); return ps.find(p => key(p) === picked[id]) || ps.find(p => p.tagged === 'On the site') || ps[0]; };
  const drawList = () => {
    const ps = slide.parts(app.draft), cur = now(), rows = []; let g = '';
    ps.forEach((p, i) => {
      if (p.group && p.group !== g) { g = p.group; rows.push(h('li', { cls: 'grp' }, h('b', null, g), h('span', { cls: 'pill ' + (p.tagged === 'Saved' ? 'undone' : 'live') }, p.tagged))); }
      const move = d => { S.edit(`${slide.name}: order`, x => { const l = S.get(x, slide.list); l.splice(i + d, 0, l.splice(i, 1)[0]); }); picked[id] = `${slide.list}.${i + d}`; draw(); list.querySelector(`[data-m="${i + d}${d < 0 ? 'u' : 'd'}"]:not(:disabled)`)?.focus(); };
      rows.push(h('li', { cls: key(p) === key(cur) ? 'on' : '' }, h('button', { type: 'button', cls: 'pick', 'aria-current': key(p) === key(cur) ? 'true' : null, onclick: () => { picked[id] = key(p); sure = null; draw(); live$.show(p.at, p.version, true); } }, h('b', null, p.name), h('span', { cls: 'soft' }, p.sub)),
        slide.list ? [b('↑', () => move(-1), 'ic', { disabled: i === 0, 'aria-label': `Move ${p.name} up`, 'data-m': i + 'u' }), b('↓', () => move(1), 'ic', { disabled: i === ps.length - 1, 'aria-label': `Move ${p.name} down`, 'data-m': i + 'd' })] : null));
    });
    list.replaceChildren(h('h2', null, id === 'projects' ? 'Projects' : 'On this slide'), h('ul', null, rows));
    if (slide.list && ps.length < slide.max) list.append(h('div', { cls: 'add' }, b(`Add a ${slide.one}`, () => { S.edit(`${slide.name}: added a ${slide.one}`, d => S.get(d, slide.list).push(copy(slide.blank))); picked[id] = `${slide.list}.${ps.length}`; draw(); panel.querySelector('input').select(); live$.show(picked[id], undefined, true); }, 'btn sm')));
  };
  const drawPanel = focus => {
    const p = now(); fill(panel, h('h2', null, p.name), p.note ? h('p', { cls: 'note' }, p.note + ' If the result changes, ask for a new picture.') : null, ...p.f.map(f => field(slide, p, f, drawPanel)));
    if (slide.list && slide.parts(app.draft).length > 1) { const i = +p.at.split('.').pop(); panel.append(h('div', { cls: 'cut' }, sure === p.at ? [h('span', null, `Remove this ${slide.one}?`), b('Yes, remove it', () => { sure = null; S.edit(`${slide.name}: removed ${p.name}`, d => S.get(d, slide.list).splice(i, 1)); picked[id] = null; draw(); toast('Removed. You can bring it back in History.'); }, 'btn sm bad'), b('Keep it', () => { sure = null; drawPanel(); }, 'btn sm')] : b(`Remove this ${slide.one}`, () => { sure = p.at; drawPanel(); panel.querySelector('.cut .btn').focus(); }, 'lk bad'))); }
    if (focus) panel.querySelector(`[data-path="${focus}"]`)?.focus();
  };
  const draw = () => { drawList(); drawPanel(); };
  fill(view, head('Your website', slide.name, slide.lede), list, panel); draw();
  view.names = drawList; view.focusPath = path => { const p = slide.parts(app.draft).filter(p => path === p.at || path.startsWith(p.at + '.')).filter(p => p.at !== 'contact' || p.f.some(f => path === 'contact.' + f.k)).sort((a, z) => z.at.length - a.at.length)[0]; if (p) { picked[id] = key(p); draw(); } const box = panel.querySelector(`[data-path="${path}"]`); if (box) { box.focus({ preventScroll: true }); box.closest('.f,li').classList.add('flash'); setTimeout(() => box.closest('.f,li')?.classList.remove('flash'), 1500); } (box || panel).scrollIntoView({ block: 'center' }); };
  const p = now(); live$.show(p.at, p.version);
};
let jumped = false;
const openPath = path => { live$.close(); const id = path.split('.')[0]; if (!SLIDES[id]) return; if (route() !== id) { jumped = true; location.hash = '#/' + id; S.flush(); render(); } if (path !== id) view.focusPath?.(path); };

/* ---- the other screens ---- */
const head = (top, title, lede, ...right) => h('div', { cls: 'head' }, h('div', null, h('p', { cls: 'soft' }, top), h('h1', { tabIndex: -1 }, title), lede ? h('p', { cls: 'lede' }, lede) : null), right.length ? h('div', { cls: 'acts' }, right) : null);
const clip = v => v === null || v === '' ? '' : typeof v === 'string' ? (v.length > 90 ? v.slice(0, 88) + '…' : v) : Array.isArray(v) ? many(v.length, 'item') : v.name || v.degree || 'details';
const undoOne = async e => act(() => S.undo(e), e.state === 'Undone' ? 'Put back as a draft. Publish to show it.' : e.state === 'Live' ? 'Undone. The site is back to how it was.' : 'Undone.');
const change = (e, full) => { const ks = Object.keys(e.after), one = ks.length === 1 && !/film|version/.test(ks[0]);
  return h('li', { cls: 'chg' }, h('span', { cls: 'soft' }, when(e.at)), h('div', null, h('b', null, e.what), ' ', h('span', { cls: 'pill ' + e.state.toLowerCase() }, e.state), full && one ? h('p', { cls: 'ba' }, clip(e.before[ks[0]]) ? [h('span', { cls: 'sr' }, 'Before: '), h('del', null, clip(e.before[ks[0]])), ' '] : null, h('span', { cls: 'sr' }, 'After: '), clip(e.after[ks[0]])) : full && ks.length > 1 ? h('p', { cls: 'soft' }, many(ks.length, 'change')) : null),
    h('div', { cls: 'acts' }, e.state === 'Draft' ? b('Publish', () => publish(e), 'btn sm', { 'aria-label': 'Publish: ' + e.what }) : null, b(e.state === 'Undone' ? 'Put back' : 'Undo', () => undoOne(e), 'btn sm', { 'aria-label': (e.state === 'Undone' ? 'Put back: ' : 'Undo: ') + e.what }))); };
const publish = async e => {
  const bad = problems(); if (bad.length) { const x = bad[0]; toast(`Fix one thing first: ${SLIDES[x.id].name}, ${x.p.name}, ${x.f.label.toLowerCase()}.`, 'Open it', () => openPath(x.p.at + '.' + x.f.k), true); return; }
    await act(() => e ? S.publishOne(e) : S.publish(), demo ? 'Published in this demo.' : 'Published. Visitors see it now.', 'See history', () => { location.hash = '#/history'; });
};
const REPLIES = [['Empty reply', ''], ['Yes, let us talk', 'Thank you for your message. I would be glad to talk. Which times suit you this week?'], ['Send my CV', 'Thank you for getting in touch. You can download my CV from my website, and I am happy to answer any questions.'], ['More details please', 'Thank you for your message. Could you tell me a little more about the role, the team and the location?'], ['Not this time', 'Thank you for thinking of me. This one is not the right fit for me now, but I would be glad to stay in touch.']];
let reply = 0; const mailto = m => `mailto:${encodeURIComponent(m.email).replace('%40', '@')}?subject=${encodeURIComponent('Re: your message')}&body=${encodeURIComponent(`Hi ${m.name},\n\n${REPLIES[reply][1]}\n\nKind regards,\nTushar\n\n> ${m.message.replace(/\n/g, '\n> ')}`)}`;
const SCREENS = {
  dashboard(view) {
    const t = new Date(), hr = t.getHours(), c = app.live, ms = app.messages.filter(m => !m.archived).slice(0, 3);
    const quick = [['Skill', 'Add it to a list', () => { picked.skills = 'skills.groups.0'; go('skills'); }], ['Degree', 'With its subjects', () => { picked.education = 'education.0'; go('education'); }], ['New CV', 'Upload a PDF', () => go('cv')], ['Project text', 'Results, tools and links', () => go('projects')]];
    const nums = [[c.projects.pictures.length, 'projects'], [c.education.length, 'degrees'], [c.skills.groups.reduce((n, g) => n + g.items.length, 0), 'skills'], [app.messages.length, 'messages']];
    fill(view, head(t.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' }), `Good ${hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening'}, Tushar`, '', h('a', { cls: 'btn', href: demo ? demo.site : '../', target: '_blank', rel: 'noopener' }, 'View your website')),
      h('section', { cls: 'card pad' }, h('h2', null, 'How it works'), h('ol', { cls: 'steps' }, [['Pick a slide', 'Choose it in the menu, then the part to change.'], ['Change it', 'The live preview shows it as you type. It saves by itself.'], ['Publish', 'Visitors see nothing new until you press Publish.']].map(([a, z], i) => h('li', null, h('span', { cls: 'num', 'aria-hidden': 'true' }, i + 1), h('div', null, h('b', null, a), h('p', { cls: 'soft' }, z)))))),
      h('section', null, h('h2', null, 'Change something'), h('div', { cls: 'quick' }, quick.map(([a, z, f]) => h('button', { type: 'button', cls: 'card', onclick: f }, h('span', { cls: 'plus', 'aria-hidden': 'true' }, '+'), h('b', null, a), h('span', { cls: 'soft' }, z))))),
      h('div', { cls: 'duo' }, h('section', { cls: 'card pad' }, h('div', { cls: 'sh' }, h('h2', null, 'New messages'), h('a', { href: '#/messages' }, 'All messages')), ms.length ? h('ul', { cls: 'rows' }, ms.map(m => h('li', null, h('button', { type: 'button', cls: 'mi' + (m.read ? '' : ' new'), onclick: () => { msgId = m.id; if (!m.read) { act(() => S.change(m, { read: true })); m.read = true; } go('messages'); } }, h('span', { cls: 'tp' }, m.topic), h('b', null, m.name), h('span', { cls: 'soft' }, when(m.created_at)))))) : h('p', { cls: 'soft' }, 'No messages yet.')),
        h('section', { cls: 'card pad' }, h('h2', null, 'Your site in numbers'), h('dl', { cls: 'nums' }, nums.map(([n, l]) => h('div', null, h('dt', null, l), h('dd', null, n)))))),
      extra.map(f => f()),
      h('section', { cls: 'card pad' }, h('div', { cls: 'sh' }, h('h2', null, 'Recent changes'), h('a', { href: '#/history' }, 'Full history')), app.history.length ? h('ul', { cls: 'rows' }, app.history.slice(0, 5).map(e => change(e))) : h('p', { cls: 'soft' }, 'No changes yet.')));
  },
  messages(view) {
    const shown = app.messages.filter(m => !look || (m.name + m.company + m.email + m.message + m.topic).toLowerCase().includes(look.toLowerCase())).filter(m => folder === 'archive' ? m.archived : !m.archived && (folder === 'all' || !m.read || m.id === msgId)), cur = app.messages.find(m => m.id === msgId), n = unread(), tab = (k, t) => b(t, () => { folder = k; msgId = null; render(); }, 'tab', { 'aria-pressed': folder === k });
    const read = h('section', { cls: 'card pad read' }, !cur ? h('p', { cls: 'soft' }, 'Pick a message to read it.') : [b('Back to messages', () => { msgId = null; render(); }, 'lk back'), h('p', { cls: 'tp' }, cur.topic), h('h2', { id: 'msg', tabIndex: -1 }, cur.name), h('p', { cls: 'soft' }, h('a', { href: 'mailto:' + encodeURIComponent(cur.email).replace('%40', '@') }, cur.email), cur.company ? h('span', null, ', ' + cur.company) : null, h('br'), when(cur.created_at, true)), h('p', { cls: 'txt' }, cur.message),
      h('div', { cls: 'acts' }, h('label', { cls: 'sr', htmlFor: 'ans' }, 'Start the reply with'), h('select', { id: 'ans', cls: 'sel', onchange: e => { reply = +e.target.value; document.getElementById('send').href = mailto(cur); } }, REPLIES.map(([n], k) => h('option', { value: k, selected: k === reply }, n))), h('a', { cls: 'btn main', id: 'send', href: mailto(cur) }, 'Reply by email'), window.Jobs ? b('Add to applications', () => window.Jobs.fromMessage(cur)) : null,
        b(cur.archived ? 'Move to inbox' : 'Archive', () => act(async () => { await S.change(cur, { archived: !cur.archived }); msgId = null; }, cur.archived ? 'Moved to the inbox.' : 'Archived.').then(() => redraw('messages'))), b('Mark as unread', () => { msgId = null; act(() => S.change(cur, { read: false })).then(() => redraw('messages')); }),
        sure === cur.id ? [h('span', null, 'Delete it for good?'), b('Keep it', () => { sure = null; render(); }, 'btn'), b('Yes, delete it', () => { sure = null; act(async () => { await S.remove(cur); if (msgId === cur.id) msgId = null; }, 'Deleted.').then(() => redraw('messages')); }, 'btn bad')] : b('Delete', () => { sure = cur.id; render(); }, 'btn bad'))]);
    fill(view, head('Inbox', 'Messages', `From the contact form. ${n ? `${many(n, 'message')} unread.` : 'All read.'}`, live && !demo ? b('Refresh', () => act(() => S.loadMessages()).then(() => redraw('messages'))) : null), h('div', { cls: 'tabs' }, tab('all', 'All'), tab('unread', 'Unread'), tab('archive', 'Archive'), h('input', { type: 'search', cls: 'look', id: 'look', value: look, placeholder: 'Search messages', 'aria-label': 'Search messages', oninput: e => { look = e.target.value; const at = e.target.selectionStart; render(); const n = document.getElementById('look'); n.focus(); n.setSelectionRange(at, at); } })),
      h('div', { cls: 'mail' + (cur ? ' open' : '') }, h('section', { cls: 'card' }, shown.length ? h('ul', { cls: 'rows' }, shown.map(m => h('li', null, h('button', { type: 'button', cls: 'mi' + (m.read ? '' : ' new'), 'aria-current': m === cur ? 'true' : null, onclick: () => { msgId = m.id; sure = null; if (!m.read) { m.read = true; act(() => S.change(m, { read: true })).then(ok => { if (!ok) { m.read = false; redraw('messages'); } }); badges(); } render(); document.getElementById('msg')?.focus({ preventScroll: true }); } }, h('span', { cls: 'tp' }, m.topic), h('b', null, m.name, m.company ? `, ${m.company}` : ''), h('span', { cls: 'soft' }, when(m.created_at)), m.read ? null : h('span', { cls: 'sr' }, 'Unread'))))) : h('p', { cls: 'soft pad' }, folder === 'archive' ? 'Nothing archived.' : folder === 'unread' ? 'No unread messages.' : 'No messages yet. New ones appear here and in your email.')), read));
  },
  design(view) {
    const cards = (title, name, at, list, what) => { const cur = S.get(app.draft, at), on = S.get(app.live, at); return h('section', { cls: 'card pad' }, h('fieldset', null, h('legend', null, title), h('div', { cls: 'opts' }, list.map(([k, n, d]) => h('label', { cls: 'opt' }, h('input', { type: 'radio', name, value: k, checked: k === cur, onchange: () => { S.edit(what, x => S.set(x, at, k)); at === 'intro.film' ? live$.film(k) : live$.show('projects', k); } }), h('span', null, h('b', null, n), on === k ? h('span', { cls: 'pill live' }, 'On the site') : null, h('span', { cls: 'soft' }, d)))))), name === 'film' ? h('div', { cls: 'acts' }, b('Play the film in the preview', () => live$.film(S.get(app.draft, at)), 'btn sm')) : b('Edit the words', () => { picked.projects = `projects.${S.get(app.draft, at)}.0`; go('projects'); }, 'btn sm')); };
    fill(view, head('Look and feel', 'Design', 'Every option is kept, so you can switch back at any time.'), cards('Intro film', 'film', 'intro.film', FILMS, 'Design: intro film'), cards('Projects slide', 'version', 'projects.version', VERSIONS, 'Design: Projects slide')); live$.show('intro');
  },
  cv(view) {
    const cv = app.draft.cv, original = !cv.name, err = h('p', { cls: 'err', role: 'alert' }), go = async file => {
      err.textContent = ''; if (!file) return; const top = await file.slice(0, 5).text(); if (top !== '%PDF-') { err.textContent = 'Choose a PDF file.'; return; } if (file.size > 5 * 1024 * 1024) { err.textContent = 'That file is over 5 MB. Export a smaller PDF.'; return; }
      up.disabled = true; up.textContent = 'Uploading…'; try { const r = await S.upload(file); S.edit('CV: new file', d => { d.cv = r; }); toast('Saved as a draft. Publish to change the Download CV button.'); redraw('cv'); } catch (e) { console.warn(e); up.disabled = false; up.textContent = 'Upload a new CV'; err.textContent = 'The file did not upload. Please try again.'; }
    }, inp = h('input', { type: 'file', accept: 'application/pdf,.pdf', hidden: true, onchange: () => { const x = inp.files[0]; inp.value = ''; go(x); } }), up = b('Upload a new CV', () => inp.click(), 'btn main');
    const drop = h('section', { cls: 'card pad cv', ondragover: e => { e.preventDefault(); drop.classList.add('over'); }, ondragleave: () => drop.classList.remove('over'), ondrop: e => { e.preventDefault(); drop.classList.remove('over'); go(e.dataTransfer.files[0]); } }, h('p', { cls: 'soft' }, 'The Download CV button gives visitors'), h('h2', null, original ? 'Tushar-Puntambekar-Data-Analyst-CV.pdf' : cv.name), h('p', { cls: 'soft' }, demo && !original ? 'In this demo only the file name is kept.' : 'Visitors always receive it as Tushar-Puntambekar-Data-Analyst-CV.pdf.'), h('div', { cls: 'acts' }, up, inp, original ? null : b('Use the original CV', () => { S.edit('CV: original file', d => { d.cv = { name: '', url: '' }; }); render(); })), h('p', { cls: 'soft' }, 'Or drop a PDF here, up to 5 MB.'), err);
    fill(view, head('Library', 'CV', 'One file, used by the Download CV button on the first slide.'), drop);
  },
  history(view) {
    const rows = app.history.filter(e => filter === 'all' || (filter === 'live' ? e.state === 'Live' : e.state === 'Draft')), n = S.count(), tab = (k, t) => b(t, () => { filter = k; render(); }, 'tab', { 'aria-pressed': filter === k });
    fill(view, head('Library', 'History and undo', 'Every change is kept here. Undo puts back what was there before.'), h('div', { cls: 'tabs' }, tab('all', 'All'), tab('live', 'Published'), tab('draft', 'Drafts')), h('section', { cls: 'card pad' }, rows.length ? h('ul', { cls: 'rows' }, rows.map(e => change(e, true))) : h('p', { cls: 'soft' }, 'No changes yet. Edit a slide and it shows here.')),
      n ? h('div', { cls: 'cut' }, sure === 'all' ? [h('span', null, `Throw away ${many(n, 'unpublished change')}?`), b('Yes, throw away', () => { sure = null; act(() => S.discard(), 'The editor shows the live site again.'); }, 'btn sm bad'), b('Keep', () => { sure = null; render(); }, 'btn sm')] : b('Throw away all unpublished changes', () => { sure = 'all'; render(); }, 'lk bad')) : null);
  }
};
let look = '', msgId = null, folder = 'all', filter = 'all';
for (const id in SLIDES) SCREENS[id] = view => slideScreen(id, view);

/* ---- the shell: side menu, status strip, screen, preview ---- */
const NAV = [['', [['dashboard', 'Dashboard'], ['messages', 'Messages']]], ['Your website', Object.entries(SLIDES).map(([k, s]) => [k, s.name])], ['Look and feel', [['design', 'Design']]], ['Library', [['cv', 'CV'], ['history', 'History and undo']]]];
const redraw = r => { if (stage === 'in' && route() === r) render(); };
const go = id => { if (route() === id) render(); else location.hash = '#/' + id; }, route = () => { const r = location.hash.replace(/^#\//, ''); return SCREENS[r] ? r : 'dashboard'; };
const view = h('div', { cls: 'view' }), strip = h('div', { cls: 'strip' }), badge = h('span', { cls: 'badge' }), links = {}, peek = b('', () => { showLive = !showLive; frameState(); }, 'btn');
const side = h('nav', { cls: 'side', 'aria-label': 'Website editor' }), burger = b('Menu', () => { const o = shell.classList.toggle('menu'); burger.setAttribute('aria-expanded', o); }, 'btn', { 'aria-expanded': 'false' });
const buildNav = () => { for (const [g, items] of NAV) side.append(g ? h('p', { cls: 'grpn' }, g) : '', h('ul', null, items.map(([k, n]) => h('li', null, links[k] = h('a', { href: '#/' + k, onclick: () => { shell.classList.remove('menu'); if (route() === k) render(); } }, n, k === 'messages' ? badge : null))))); };
const leave = () => { S.forget(); if (demo) { stage = 'login'; enter(); } else client.db.auth.signOut({ scope: 'local' }); };
const mainEl = h('main', null, strip, h('div', { cls: 'work' }, view, live$.el)), shell = h('div', { cls: 'shell' }, demo ? h('p', { cls: 'demo' }, 'Demo: changes stay in this browser until the database is connected. ', b('Start again', () => { S.reset(); S.load().then(S.loadMessages).then(() => { go('dashboard'); toast('Back to the original site.'); }); }, 'lk')) : null, h('header', null, h('b', null, MARK(), 'Website editor'), burger), h('div', { cls: 'cols' }, h('aside', null, h('div', { cls: 'menuin' }, h('div', { cls: 'brand' }, MARK(), h('span', null, h('b', null, 'Tushar Puntambekar'), h('br'), 'Website editor')), b([h('span', null, 'Find anything'), h('kbd', null, 'Ctrl K')], () => window.Admin.find(), 'finder'), side, h('div', { cls: 'end' }, h('a', { href: demo ? demo.site : '../', target: '_blank', rel: 'noopener' }, 'View your website'), b('Sign out', async () => { await S.flush(); if (S.unsaved()) toast('Your last change is not saved yet. Sign out and lose it?', 'Sign out anyway', leave, true); else leave(); }, 'lk')))), mainEl));
const frameState = () => { const slide = Boolean(SLIDES[route()]) || route() === 'design'; mainEl.classList.toggle('two', slide && showLive); live$.el.hidden = !(slide && showLive); peek.hidden = !slide; peek.textContent = showLive ? 'Hide live preview' : 'Show live preview'; if (slide && showLive) { live$.start(); live$.fit(); } };
const status = () => { const n = S.count(), bad = app.failed; strip.className = 'strip' + (bad ? ' bad' : n ? ' wait' : ''); strip.replaceChildren(h('p', { role: 'status' }, h('i', { cls: 'dot' }), bad ? [h('b', null, 'Not saved. '), 'Check your connection.'] : n ? [h('b', null, `${many(n, 'change')} not published. `), app.saving ? 'Saving…' : 'Saved as a draft.'] : [h('b', null, 'Live. '), 'Everything here is on your website.']), h('div', { cls: 'acts' }, peek, bad ? b('Try again', () => S.flush()) : null, h('button', { type: 'button', cls: 'btn main', disabled: !n, onclick: () => publish() }, 'Publish changes'))); };
const badges = () => { const n = unread(); badge.textContent = n; badge.hidden = !n; badge.title = many(n, 'unread message'); };
let shownRoute = '';
const render = () => { const r = route(); view.names = view.focusPath = null; for (const k in links) k === r ? links[k].setAttribute('aria-current', 'page') : links[k].removeAttribute('aria-current'); frameState(); SCREENS[r](view); badges(); if (shownRoute && shownRoute !== r) { scrollTo(0, 0); view.querySelector('h1')?.focus({ preventScroll: true }); } shownRoute = r; };
S.on((k, x) => { if (stage !== 'in' || !app.draft) return; if (k === 'hold') { view.inert = x; return; } if (k === 'merged') toast('The site was also changed in another tab or device. Both sets of changes are here now.', 'See history', () => go('history')); if (k === 'published') { status(); if (['dashboard', 'history', 'design'].includes(route())) render(); return; } if (k === 'draft') { status(); view.names?.(); live$.push(); } if (k === 'saved') { status(); if (route() === 'dashboard' || route() === 'history') render(); } if (k === 'messages') badges(); if (k === 'reload') { status(); render(); live$.push(); } });
addEventListener('hashchange', () => { if (jumped) { jumped = false; if (route() === shownRoute) return; } if (stage === 'in' && app.draft) { sure = null; S.flush(); render(); } }); addEventListener('beforeunload', e => { if (app.saving || app.failed) { S.flush(); e.preventDefault(); } });

/* ---- signing in ---- */
let stage = demo || live ? 'login' : 'closed', user = null, factor = null, qr = null; const note = h('p', { cls: 'err', role: 'alert' });
const door = (...kids) => root.replaceChildren(h('div', { cls: 'door' }, h('div', { cls: 'left' }, h('div', { cls: 'brand' }, MARK(), h('b', null, 'Tushar Puntambekar')), h('div', null, h('h2', null, 'Your website, in your hands.'), h('p', null, 'Change any text, upload a new CV and answer messages. Nothing goes live until you press Publish, and every change can be undone.'))), h('main', null, h('div', { cls: 'in' }, kids, note))), toastBox);
const inp = (id, l, type, auto, p) => h('div', { cls: 'f' }, h('label', { htmlFor: id }, l), h('input', { type, id, name: id, autocomplete: auto, required: true, ...p }));
const who = v => v.includes('@') ? v : config.usernames?.[v.toLowerCase()] || v;
const enter = () => {
  if (stage === 'in') { root.replaceChildren(shell, toastBox); if (app.draft) { status(); render(); } return; }
  if (stage === 'closed') return door(h('h1', null, 'Website editor'), h('p', null, 'This page is not set up yet.'));
  if (stage === 'wait') return door(h('h1', null, 'Opening…'));
  if (stage === 'denied') return door(h('h1', null, 'No access'), h('p', null, 'This account cannot open the editor.'), b('Sign out', () => client.db.auth.signOut({ scope: 'local' })));
  if (stage === 'retry') return door(h('h1', null, 'It did not load'), h('p', null, 'Check your connection and try again.'), b('Try again', open, 'btn main'));
  if (demo) {
    const f = h('form', { onsubmit: e => { e.preventDefault(); const d = new FormData(f); if (d.get('email').trim().toLowerCase() !== demo.user || d.get('password') !== demo.pass) { note.textContent = 'That username and password do not match.'; return; } note.textContent = ''; stage = 'wait'; enter(); open(); } }, inp('email', 'Username', 'text', 'off', { value: demo.user }), inp('password', 'Password', 'password', 'off', { value: demo.pass }), h('button', { type: 'submit', cls: 'btn main wide' }, 'Sign in'));
    f.querySelector('#password').after(b('Show password', e => { const i = f.querySelector('#password'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; e.currentTarget.textContent = on ? 'Hide password' : 'Show password'; }, 'lk'));
    return door(h('h1', null, 'Sign in'), h('p', { cls: 'soft' }, 'Demo sign-in, already filled in. The real site has its own password.'), f);
  }
  if (stage === 'code') {
    const f = h('form', { onsubmit: async e => { e.preventDefault(); const go = f.querySelector('button'), i = f.querySelector('#otp'); go.disabled = true; note.textContent = ''; const { error } = await client.db.auth.mfa.challengeAndVerify({ factorId: factor, code: i.value.replace(/\D/g, '') }); go.disabled = false; if (error) { i.value = ''; i.focus(); note.textContent = 'That code did not work. Enter the newest one from your app.'; } } },
      qr ? [h('p', null, 'Scan this with an authenticator app on your phone, then enter the code it shows. You do this once.'), h('img', { src: 'data:image/svg+xml,' + encodeURIComponent(qr.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, '')), alt: 'QR code for your authenticator app', width: 200, height: 200 }), h('p', { cls: 'soft' }, 'No camera? Enter this key: ', h('code', null, qr.secret))] : h('p', null, 'Enter the code from your authenticator app.'), inp('otp', '6-digit code', 'text', 'one-time-code', { inputMode: 'numeric', maxLength: 7 }), h('button', { type: 'submit', cls: 'btn main wide' }, 'Continue'));
    door(h('h1', null, 'One more step'), f); f.querySelector('#otp').focus(); return;
  }
  const f = h('form', { onsubmit: async e => { e.preventDefault(); const d = new FormData(f), go = f.querySelector('button'); go.disabled = true; note.textContent = ''; const { error } = await client.db.auth.signInWithPassword({ email: who(d.get('email').trim()), password: d.get('password') }); go.disabled = false; if (error) note.textContent = error.status === 400 ? 'That username and password do not match.' : 'Could not sign in. Please try again.'; } }, inp('email', 'Username or email', 'text', 'username', { autocapitalize: 'none', spellcheck: false }), inp('password', 'Password', 'password', 'current-password'), h('button', { type: 'submit', cls: 'btn main wide' }, 'Sign in'));
  f.querySelector('#password').after(b('Show password', e => { const i = f.querySelector('#password'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; e.currentTarget.textContent = on ? 'Hide password' : 'Show password'; }, 'lk'));
  door(h('h1', null, 'Sign in'), f);
};
const open = async () => { try { if (!demo) { const { data, error } = await client.db.rpc('is_admin'); if (error) throw error; if (!data) { stage = 'denied'; enter(); return; } } await S.load(); await S.loadMessages(); stage = 'in'; note.textContent = ''; if (!demo) try { const x = JSON.parse(sessionStorage.getItem('unsaved')); sessionStorage.removeItem('unsaved'); if (x && x.id === user?.id && S.bring(x)) setTimeout(() => toast('Your last changes were brought back as a draft.', 'See history', () => go('history')), 300); } catch {} } catch (e) { console.warn(e); stage = 'retry'; } enter(); };
// A password alone never opens the editor: the database also checks the second step.
const gate = async s => {
  const db = client.db, id = s?.user?.id || null;
  if (!id) { const left = S.unsaved(); if (left && user) try { sessionStorage.setItem('unsaved', JSON.stringify({ ...left, id: user.id })); } catch {} user = null; qr = null; S.forget(); msgId = null; stage = 'login'; enter(); return; }
  if (user?.id === id && ['in', 'denied'].includes(stage)) return;
  user = s.user; const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) { stage = 'login'; enter(); note.textContent = 'Could not sign in. Please try again.'; return; }
  if (data.currentLevel === 'aal2') { qr = null; stage = 'wait'; enter(); open(); return; }
  if (stage === 'code') return; stage = 'code';
  const list = (await db.auth.mfa.listFactors()).data?.all || [], done = list.find(f => f.status === 'verified');
  if (done) { factor = done.id; enter(); return; }
  for (const f of list) await db.auth.mfa.unenroll({ factorId: f.id });
  const made = await db.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'admin', issuer: 'Tushar portfolio' });
  if (made.error) { stage = 'login'; enter(); note.textContent = 'Could not set up the second step. Please sign in again.'; return; }
  factor = made.data.id; qr = made.data.totp; enter();
};
if (window.top !== window.self && !demo) stage = 'closed'; // never run inside someone else's page
// Other parts of the editor (part-*.js) add their own pages and dashboard cards here, before the page has finished loading.
const extra = [];
window.Admin = { openMessage: m => { msgId = m.id; folder = 'all'; if (m.archived) folder = 'archive'; if (!m.read) { m.read = true; act(() => S.change(m, { read: true })); } go('messages'); }, h, b, fill, head, toast, act, many, when, clip, go, render: () => render(), store: S, demo, SLIDES, SCREENS, openPath, live: live$, db: () => client.db,
  add({ id, name, group, render: draw, before }) { SCREENS[id] = draw; const g = NAV.find(x => x[0] === group) || (NAV.push([group, []]), NAV[NAV.length - 1]); const at = before ? g[1].findIndex(x => x[0] === before) : -1; g[1].splice(at < 0 ? g[1].length : at, 0, [id, name]); },
  card: f => extra.push(f) };
addEventListener('DOMContentLoaded', () => {
buildNav(); enter();
if (!demo && stage !== 'closed') {
  try { const t = +sessionStorage.getItem('last-used'); if (!t || Date.now() - t > IDLE) for (const k of Object.keys(sessionStorage)) if (k.startsWith('sb-')) sessionStorage.removeItem(k); } catch {}
  const db = client.db = window.supabase.createClient(config.supabaseUrl, config.supabaseKey, { auth: { storage: sessionStorage, detectSessionInUrl: false } }); S.connect(db);
  db.auth.onAuthStateChange((e, s) => setTimeout(() => gate(s), 0));
  let last = Date.now(), kept = 0; const mark = () => { last = Date.now(); if (last - kept > 5000) { kept = last; try { sessionStorage.setItem('last-used', last); } catch {} } }; mark(); for (const n of ['pointerdown', 'keydown', 'scroll']) addEventListener(n, mark, { passive: true });
  setInterval(async () => { if (user && Date.now() - last > IDLE) { await S.flush(); await db.auth.signOut({ scope: 'local' }); setTimeout(() => { note.textContent = 'Signed out after 30 minutes without activity.'; }, 50); } }, 15000);
}
});
}
