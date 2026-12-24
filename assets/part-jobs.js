// Applications: a private list of jobs Tushar is applying for. It is never shown on the website.
{
const { h, b, fill, head, toast, act, many, when, store: S, demo, db, go } = window.Admin, { https } = window.Content;
const STATUS = ['Saved', 'Applied', 'Interview', 'Offer', 'Closed'], KEYS = ['company', 'role', 'link', 'status', 'next_step', 'next_date', 'notes'];
const BLANK = { company: '', role: '', link: '', status: 'Saved', next_step: '', next_date: '', notes: '' };
const FIELDS = [
  { k: 'company', label: 'Company', max: 120, must: 1 }, { k: 'role', label: 'Role', max: 120 },
  { k: 'link', label: 'Link to the job', max: 500, hint: 'Starts with https://' },
  { k: 'next_step', label: 'Next step', max: 200, hint: 'For example: send CV, call back, prepare for interview.' }, { k: 'next_date', label: 'Next step date', type: 'date' },
  { k: 'notes', label: 'Notes', max: 5000, area: 1 }];

/* ---- dates are plain days, like 2027-01-31 ---- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ahead = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const late = r => Boolean(r.next_date) && r.status !== 'Closed' && r.next_date < ahead(0);
const dayWords = r => {
  const d = new Date(r.next_date + 'T12:00'), t = d.toLocaleDateString('en-IE', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }).replace(',', '');
  return late(r) ? `Overdue, was ${t}` : r.next_date === ahead(0) ? 'Today' : r.next_date === ahead(1) ? 'Tomorrow' : t;
};
const dayEl = r => h('span', { cls: late(r) ? 'late' : 'day' }, dayWords(r));
const pill = s => h('span', { cls: 'pill st-' + s.toLowerCase() }, s);

/* ---- where the records are kept ---- */
const SAMPLE = () => { const now = new Date().toISOString(), one = (id, o) => ({ ...BLANK, id, created_at: now, updated_at: now, ...o }); return [
  one('j1', { company: 'Example Bank', role: 'Data analyst', link: 'https://example.com/jobs/1', status: 'Interview', next_step: 'Prepare for the video call', next_date: ahead(2), notes: 'Sample record.\nAsk about the team and the tools they use.' }),
  one('j2', { company: 'Example Energy', role: 'Junior data analyst', status: 'Applied', next_step: 'Send a follow-up email', next_date: ahead(-1), notes: 'Sample record.' }),
  one('j3', { company: 'Example Foods', role: 'Reporting analyst', link: 'https://example.com/jobs/3', status: 'Saved', next_step: 'Send CV', next_date: ahead(6), notes: 'Sample record.' })]; };
let list = null, failed = false, writes = 0, loading = null, watching = false;
const tidy = r => ({ ...r, next_date: r.next_date || '' }), table = () => db().from('applications'), ok = ({ data, error }) => { if (error) throw error; return data; };
const keepDemo = l => { S.demoSet('jobs', l); list = l; };
const load = () => {
  if (demo) { list = S.demoGet('jobs', SAMPLE()); return Promise.resolve(); }
  if (!watching) { watching = true; db().auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT') { list = form = null; look = ''; tab = 'All'; writes++; } }); }
  if (loading) return loading;
  const at = writes;
  return loading = (async () => {
    try { const l = ok(await table().select('*').order('updated_at', { ascending: false }).limit(1000)).map(tidy); if (at === writes) list = l; failed = false; }
    catch (e) { console.warn(e); failed = true; }
    finally { loading = null; }
  })();
};
const store = async (id, v) => {
  let r; const now = new Date().toISOString(); writes++;
  if (demo) { load(); r = id ? { ...list.find(x => x.id === id), ...v, updated_at: now } : { ...BLANK, ...v, id: S.uid(), created_at: now, updated_at: now }; keepDemo([r, ...list.filter(x => x.id !== r.id)]); return r; }
  const row = { ...v }; if ('next_date' in row) row.next_date = row.next_date || null;
  r = tidy(ok(await (id ? table().update(row).eq('id', id) : table().insert(row)).select().single())); writes++;
  list = [r, ...(list || []).filter(x => x.id !== r.id)]; return r;
};
const erase = async id => { writes++; if (demo) { load(); keepDemo(list.filter(x => x.id !== id)); return; } ok(await table().delete().eq('id', id).select('id').single()); writes++; list = (list || []).filter(x => x.id !== id); };

/* ---- the open form lives here, so typed text stays when the page is drawn again ---- */
let form = null, ui = null, tab = 'All', look = '', sure = false;
const values = r => Object.fromEntries(KEYS.map(k => [k, r[k] || BLANK[k]])), dirty = () => Boolean(form) && KEYS.some(k => form.v[k] !== form.base[k]);
const start = (r, v) => { form = { id: r?.id || null, base: r ? values(r) : { ...BLANK }, v: r ? values(r) : { ...BLANK, ...v }, err: {}, note: '', busy: false, next: null }; sure = false; };
const place = f => { const el = f(); if (!el) return; el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); };
const title = () => place(() => ui.panel.querySelector('h2'));
// moves on only when nothing typed would be lost
const leave = next => { if (form?.busy) return; if (!dirty()) { next(); return; } form.next = next; draw(); place(() => ui.panel.querySelector('.ask .btn')); };
const openRow = r => leave(() => { start(r); draw(); title(); });
const add = () => leave(() => { start(); draw(); place(() => ui.panel.querySelector('#job-company')); });
const close = () => leave(() => { const id = form?.id; form = null; draw(); place(() => (id && ui.list.querySelector(`[data-id="${CSS.escape(id)}"]`)) || ui.root.querySelector('h1')); });

const check = v => {
  const e = {}, y = +v.next_date.slice(0, -6);
  if (!v.company) e.company = 'Add the company name.';
  if (v.link && !(/^https:\/\//i.test(v.link) && https(v.link))) e.link = 'Start the link with https://, or leave it empty.';
  if (v.next_date && (y < 2000 || y > 2100)) e.next_date = 'Check the year.';
  if (ui.panel.querySelector('#job-next_date')?.validity.badInput) e.next_date = 'Add the day, month and year, or clear the date.';
  return e;
};
const save = async () => {
  if (form.busy) return; const f = form, next = f.next; for (const k of KEYS) f.v[k] = f.v[k].trim(); f.err = check(f.v); f.note = '';
  if (Object.keys(f.err).length) { f.next = null; draw(); place(() => ui.panel.querySelector('[aria-invalid=true]')); return; }
  f.busy = true; draw();
  try { const r = await store(f.id, { ...f.v }); f.id = r.id; f.base = values(r); f.v = values(r); f.next = null; toast('Saved.'); }
  catch (e) { console.warn(e); f.note = 'Not saved. Your text is still here. Check your connection and try again.'; f.next = null; }
  f.busy = false; if (form !== f) return; draw(); if (!ui?.root.isConnected) return; f.note ? place(() => ui.panel.querySelector('[type=submit]')) : next ? next() : title();
};
const setStatus = async s => {
  const f = form; if (f.busy || f.v.status === s) return; if (!f.id) { f.v.status = s; draw(); refocus(s); return; }
  f.busy = true; const done = await act(() => store(f.id, { status: s }), `Status is now ${s}.`); f.busy = false; if (done) f.v.status = f.base.status = s; if (form !== f) return; draw(); refocus(s);
};
const refocus = s => ui?.root.isConnected && ui.panel.querySelector(`[data-s="${s}"]`)?.focus({ preventScroll: true });
const remove = async () => { const f = form; if (f.busy) return; f.busy = true; const done = await act(() => erase(f.id), 'Deleted.'); f.busy = false; sure = false; if (form !== f) return; if (done) form = null; draw(); if (ui?.root.isConnected) place(() => ui.root.querySelector(done ? 'h1' : '.read h2')); };

const field = f => {
  const id = 'job-' + f.k, err = h('p', { cls: 'err', id: id + '-e' }, form.err[f.k]), left = h('span', { cls: 'soft cnt' }), v = form.v;
  const count = () => { const n = f.max - v[f.k].length; left.textContent = f.max && n <= 15 ? (n ? `${n} left` : 'Full') : f.must ? 'Needed' : ''; };
  const input = h(f.area ? 'textarea' : 'input', { id, value: v[f.k], required: f.must, 'aria-describedby': (f.hint ? id + '-h ' : '') + id + '-e', 'aria-invalid': Boolean(form.err[f.k]), oninput: () => { v[f.k] = input.value; delete form.err[f.k]; err.textContent = ''; input.setAttribute('aria-invalid', false); count(); } });
  if (f.max) input.maxLength = f.max; if (f.area) input.rows = 5; else input.type = f.type || 'text'; if (f.k === 'link') input.inputMode = 'url'; if (f.type === 'date') input.value = v[f.k]; count();
  return h('div', { cls: 'f' }, h('label', { htmlFor: id }, f.label, left), input, f.hint ? h('p', { cls: 'soft', id: id + '-h' }, f.hint) : null, err);
};
const drawPanel = () => {
  ui.panel.hidden = !form && Boolean(list) && !list.length;
  if (!form) { fill(ui.panel, h('p', { cls: 'soft' }, 'Pick an application to see or change it.')); return; }
  const f = form, rec = f.id && list?.find(x => x.id === f.id), url = f.base.link && https(f.base.link) ? f.base.link : '';
  const body = h('form', { noValidate: true, onsubmit: e => { e.preventDefault(); save(); } }, FIELDS.map(field), f.note ? h('p', { cls: 'err gap', role: 'alert' }, f.note) : null,
    h('div', { cls: 'acts gap' }, h('button', { type: 'submit', cls: 'btn main', disabled: f.busy }, f.busy ? 'Saving…' : 'Save'), f.id ? null : b('Cancel', close)));
  body.inert = f.busy;
  fill(ui.panel, b('Back to applications', close, 'lk back'),
    f.next ? h('div', { cls: 'note ask', role: 'group', 'aria-label': 'Changes not saved' }, h('p', null, h('b', null, 'Your changes are not saved.')), h('div', { cls: 'acts' }, b('Save them', save, 'btn sm'), b('Throw them away', () => { const n = f.next; f.v = { ...f.base }; f.next = null; n(); }, 'btn sm bad'), b('Keep editing', () => { f.next = null; draw(); title(); }, 'btn sm'))) : null,
    h('h2', { tabIndex: -1 }, f.id ? f.base.company : 'New application'), rec ? h('p', { cls: 'soft' }, 'Last saved: ' + when(rec.updated_at)) : null, url ? h('a', { cls: 'advert', href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Open the job page') : null,
    h('div', { cls: 'f' }, h('p', { cls: 'lab', id: 'job-status' }, 'Status', f.id ? h('span', { cls: 'soft cnt' }, 'Saves at once') : null), h('div', { cls: 'tabs', role: 'group', 'aria-labelledby': 'job-status' }, STATUS.map(s => b(s, () => setStatus(s), 'tab', { 'aria-pressed': f.v.status === s, 'data-s': s })))),
    body, f.id ? h('div', { cls: 'cut' }, sure ? [h('span', null, `Delete ${f.base.company} for good?`), b('Yes, delete it', remove, 'btn sm bad'), b('Keep it', () => { sure = false; draw(); ui.panel.querySelector('.cut .lk').focus(); }, 'btn sm')] : b('Delete this application', () => { sure = true; draw(); ui.panel.querySelector('.cut .btn:last-child').focus(); }, 'lk bad')) : null);
};
const order = (a, z) => (a.status === 'Closed') - (z.status === 'Closed') || (a.next_date || '9999').localeCompare(z.next_date || '9999') || z.updated_at.localeCompare(a.updated_at);
const drawList = () => {
  const all = list || [], q = look.trim().toLowerCase(), count = s => all.filter(r => s === 'All' || r.status === s).length;
  const focused = ui.tabs.contains(document.activeElement) && document.activeElement.dataset.t;
  fill(ui.tabs, ['All', ...STATUS].map(s => b(`${s} (${count(s)})`, () => { tab = s; drawList(); }, 'tab', { 'aria-pressed': tab === s, 'data-t': s }))); if (focused) ui.tabs.querySelector(`[data-t="${focused}"]`).focus();
  ui.csv.disabled = !all.length;
  const shown = all.filter(r => (tab === 'All' || r.status === tab) && (!q || [r.company, r.role, r.next_step, r.notes, r.status].join(' ').toLowerCase().includes(q))).sort(order);
  ui.said.textContent = q ? `${many(shown.length, 'application')} found` : '';
  fill(ui.list, !list ? (failed ? h('div', { cls: 'pad' }, h('p', null, 'Your applications did not load. Check your connection and try again.'), b('Try again', () => { failed = false; draw(); load().then(draw); }, 'btn sm gap')) : h('p', { cls: 'soft pad' }, 'Loading…'))
    : !all.length ? h('div', { cls: 'pad' }, h('h2', null, 'No applications yet'), h('p', { cls: 'soft' }, 'Press Add an application and type the company name. You can fill in the rest later.'))
    : !shown.length ? h('p', { cls: 'soft pad' }, q ? 'Nothing found. Try a shorter word, or pick All.' : `Nothing under ${tab}. Pick All to see every application.`)
    : h('ul', { cls: 'rows' }, shown.map(r => h('li', null, h('button', { type: 'button', cls: 'job', 'data-id': r.id, 'aria-current': form?.id === r.id ? 'true' : null, onclick: () => openRow(r) }, h('span', { cls: 'top' }, h('b', null, r.company), pill(r.status)), r.role ? h('span', { cls: 'soft' }, r.role) : null, r.next_step || r.next_date ? h('span', { cls: 'nx' }, h('span', null, r.next_step || 'Next step'), r.next_date ? dayEl(r) : null) : null)))));
};
const draw = () => { if (!ui?.root.isConnected) return; if (form?.id && list && !form.busy && !list.some(r => r.id === form.id)) { if (dirty()) { form.id = null; form.base = { ...BLANK }; } else form = null; } for (const n of [ui.root, ui.root.lastChild]) n.classList.toggle('open', Boolean(form)); drawList(); drawPanel(); };

/* ---- a file for Excel or Google Sheets ---- */
const cell = v => { v = String(v ?? ''); if (/^\s*[=+\-@]/.test(v) || /^[\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
const csv = () => '\ufeff' + [['Company', 'Role', 'Link', 'Status', 'Next step', 'Next step date', 'Notes', 'Added', 'Updated'], ...[...list].sort(order).map(r => [r.company, r.role, r.link, r.status, r.next_step, r.next_date, r.notes, r.created_at.slice(0, 10), r.updated_at.slice(0, 10)])].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';

window.Admin.add({ id: 'jobs', name: 'Applications', group: '', render(view) {
  const search = h('input', { type: 'search', cls: 'look', value: look, placeholder: 'Search applications', 'aria-label': 'Search applications', oninput: () => { look = search.value; drawList(); } });
  const csvBtn = b('Download as CSV', () => act(() => window.Admin.download(`applications-${ahead(0)}.csv`, csv(), 'text/csv;charset=utf-8')));
  ui = { csv: csvBtn, tabs: h('div', { cls: 'tabs', role: 'group', 'aria-label': 'Show by status' }), list: h('section', { cls: 'card', 'aria-label': 'Applications' }), panel: h('section', { cls: 'card pad read', 'aria-label': 'Application details' }), said: h('p', { cls: 'sr', role: 'status' }) };
  ui.root = h('div', { cls: 'jobs' }, head('Private', 'Applications', 'Jobs you are applying for. Only you can see this list.', csvBtn, b('Add an application', add, 'btn main')), h('div', { cls: 'sift' }, ui.tabs, search), ui.said, h('div', { cls: 'mail' }, ui.list, ui.panel));
  fill(view, ui.root); const first = load(); draw(); if (!demo) first.then(() => { if (!ui.root.isConnected) return; if (dirty() || form?.busy) drawList(); else draw(); });
  if (form?.show) { form.show = false; setTimeout(() => ui.root.isConnected && (form?.v.company ? title() : place(() => ui.panel.querySelector('#job-company')))); }
} });

/* ---- dashboard ---- */
window.Admin.card(() => {
  const box = h('section', { cls: 'card pad', hidden: true });
  const show = () => { const l = (list || []).filter(r => r.next_date && r.status !== 'Closed').sort((a, z) => a.next_date.localeCompare(z.next_date)).slice(0, 3); box.hidden = !l.length;
    fill(box, h('div', { cls: 'sh' }, h('h2', null, 'Next steps'), h('a', { href: '#/jobs' }, 'All applications')), h('ul', { cls: 'rows' }, l.map(r => h('li', null, h('button', { type: 'button', cls: 'job', onclick: () => { if (!dirty() && !form?.busy) { start(r); form.show = true; } else if (form.id !== r.id) form.next = () => { start(list.find(x => x.id === r.id) || r); draw(); title(); }; go('jobs'); } }, h('span', { cls: 'top' }, h('b', null, r.next_step || 'Next step'), dayEl(r)), h('span', { cls: 'soft' }, r.company + (r.role ? ', ' + r.role : ''))))))); };
  const first = load(); show(); if (!demo) first.then(show); return box;
});

addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });
window.Jobs = { fromMessage(m) {
  const fresh = { company: (m.company || '').slice(0, 120), status: 'Saved', notes: `${m.name}, ${m.email}\n${m.topic || ''}\n\n${m.message || ''}`.slice(0, 5000) };
  const begin = () => { start(null, fresh); form.show = true; };
  if (dirty() || form?.busy) form.next = () => { begin(); form.show = false; draw(); title(); }; else begin();
  go('jobs');
} };
}
