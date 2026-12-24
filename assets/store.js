// Where the editor keeps things: the database, or this browser only while showing the demo.
window.Store = (() => {
  const { merge, defaults, copy } = window.Content, demo = window.ADMIN_PREVIEW || null, uid = () => crypto.randomUUID ? crypto.randomUUID() : 'i' + Date.now() + Math.random().toString(36).slice(2);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), obj = v => v && typeof v === 'object';
  // the changes between two versions, as { 'path.to.value': [before, after] }
  const diff = (a, b, at = '', out = {}) => {
    if (same(a, b)) return out;
    if (obj(a) && obj(b) && Array.isArray(a) === Array.isArray(b) && (!Array.isArray(a) || a.length === b.length)) { for (const k of Object.keys(b)) diff(a[k], b[k], at ? at + '.' + k : k, out); return out; }
    out[at] = [a, b]; return out;
  };
  const get = (o, path) => path.split('.').reduce((v, k) => v?.[k], o), set = (o, path, v) => { const p = path.split('.'), last = p.pop(), box = p.reduce((x, k) => x?.[k], o); if (box) box[last] = copy(v); };
  const day = n => new Date(Date.now() - n * 864e5).toISOString();
  const SAMPLE = () => [
    { id: 's1', created_at: day(.1), name: 'Aoife Byrne', email: 'aoife@example.com', company: 'Example Bank', topic: 'Job opportunity', message: 'Hi Tushar,\n\nWe are hiring a data analyst in Dublin and your freight project stood out. Are you free for a call this week?', read: false, archived: false },
    { id: 's2', created_at: day(1.3), name: 'Mark Nolan', email: 'mark@example.com', company: '', topic: 'Project enquiry', message: 'Could you help us build a Power BI dashboard for our sales team?', read: false, archived: false },
    { id: 's3', created_at: day(6), name: 'Sara Quinn', email: 'sara@example.com', company: 'Example Energy', topic: 'Job opportunity', message: 'Thanks for your time today. I will send the next steps on Monday.', read: true, archived: false }];

  // demo: one record in this browser, or in memory where the browser keeps nothing
  const KEY = 'tp-editor-demo'; let mem = null;
  const box = () => { if (!mem) { try { mem = JSON.parse(localStorage.getItem(KEY)); } catch {} mem = mem || { draft: null, live: null, history: [], messages: SAMPLE() }; } return mem; }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const local = {
    async load() { const m = box(); return { draft: m.draft, live: m.live, history: copy(m.history) }; },
    async write({ draft, live, entries = [], drop = [] }) { const m = box(); if (draft) m.draft = copy(draft); if (live) m.live = copy(live); m.history = m.history.filter(e => !drop.includes(e.id) && !entries.some(x => x.id === e.id)).concat(copy(entries)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200); keep(); },
    async messages() { return copy(box().messages); },
    async change(id, patch) { Object.assign(box().messages.find(m => m.id === id), patch); keep(); },
    async remove(id) { box().messages = box().messages.filter(m => m.id !== id); keep(); },
    async upload(file) { return { name: file.name, url: '' }; },
    reset() { mem = null; try { localStorage.removeItem(KEY); } catch {} }
  };

  let db = null; const ok = ({ data, error }) => { if (error) throw error; return data; };
  const remote = {
    async load() {
      const [s, d, h] = await Promise.all([db.from('settings').select('content').eq('id', 1).single(), db.from('drafts').select('content,version').eq('id', 1).single(), db.from('history').select('*').order('at', { ascending: false }).limit(200)]);
      return { live: ok(s).content, draft: ok(d).content, version: d.data.version, history: ok(h) };
    },
    // all or nothing; refused when another tab or device has saved since this one last looked
    async write({ draft, live, entries = [], drop = [] }) {
      const { data, error, status } = await db.rpc('save_site', { p_version: app.version, p_entries: entries, p_drop: drop, ...(draft ? { p_draft: draft } : {}), ...(live ? { p_live: live } : {}) });
      if (error) throw Object.assign(new Error(error.message), { stale: status === 409 || error.code === 'PT409' }); app.version = data;
    },
    async messages() { return ok(await db.from('messages').select('*').order('created_at', { ascending: false }).limit(1000)); },
    async change(id, patch) { ok(await db.from('messages').update(patch).eq('id', id)); },
    async remove(id) { ok(await db.from('messages').delete().eq('id', id)); },
    async upload(file) { const name = `cv-${Date.now()}.pdf`; ok(await db.storage.from('site').upload(name, file, { contentType: 'application/pdf' })); return { name: 'New CV, ' + new Date().toLocaleDateString('en-IE', { day: 'numeric', month: 'long', year: 'numeric' }), url: db.storage.from('site').getPublicUrl(name).data.publicUrl }; }
  };
  const io = demo ? local : remote;

  // draft: being edited. saved: the draft as last stored. live: what visitors see.
  const app = { draft: null, saved: null, live: null, version: 0, history: [], messages: [], saving: false, failed: false, busy: false, edits: 0 }, subs = new Set(), tell = (k, x) => subs.forEach(f => f(k, x));
  const touch = (e, state) => ({ ...e, state }), patch = (o, v) => { const n = copy(o); for (const k in v) set(n, k, v[k]); return n; }, fits = (o, v) => Object.entries(v).every(([k, x]) => same(get(o, k) ?? null, x));
  const record = (id, what, from, to) => { const d = diff(from, to), ks = Object.keys(d); return ks.length ? { id, at: new Date().toISOString(), what, state: 'Draft', before: Object.fromEntries(ks.map(k => [k, d[k][0] ?? null])), after: Object.fromEntries(ks.map(k => [k, d[k][1] ?? null])) } : null; };
  const take = r => { app.live = merge(defaults, r.live); app.saved = merge(defaults, r.draft || r.live); app.version = r.version; app.history = r.history; };
  // queue: history entries waiting to be stored with the draft. null means the change was typed back and the entry goes away.
  let timer = 0, group = null, chain = Promise.resolve(); const queue = new Map(); let merges = 0;
  // another tab saved first: take its version and put this tab's unsaved changes on top
  const rebase = async () => { merges++; const mine = diff(app.saved, app.draft), what = [...queue.values()].filter(Boolean).pop()?.what || group?.what || 'Changes'; take(await io.load()); app.draft = patch(app.saved, Object.fromEntries(Object.entries(mine).map(([k, v]) => [k, v[1]]))); queue.clear(); group = { id: uid(), what, base: copy(app.saved), at: Date.now() }; queue.set(group.id, record(group.id, what, app.saved, app.draft)); tell('reload'); tell('merged'); };
  const send = async again => {
    if (!queue.size) return; const sent = [...queue], now = copy(app.draft);
    try { await io.write({ draft: now, entries: sent.map(x => x[1]).filter(Boolean), drop: sent.filter(x => !x[1]).map(x => x[0]) }); app.saved = now; for (const [id, e] of sent) { if (queue.get(id) === e) queue.delete(id); app.history = app.history.filter(x => x.id !== id); if (e) app.history.unshift(e); } app.failed = false; }
    catch (e) { if (e.stale && !again) { try { await rebase(); return send(true); } catch (x) { e = x; } } console.warn(e); app.failed = true; }
    app.saving = !app.failed && (queue.size > 0 || Boolean(group?.dirty)); tell('saved');
  };
  const flush = () => { clearTimeout(timer); if (group?.dirty) { group.dirty = false; queue.set(group.id, record(group.id, group.what, group.base, app.draft)); } if (queue.size) chain = chain.then(() => send()); return chain; };
  // typing in one place becomes one entry in History
  const edit = (what, change) => {
    if (group && (group.what !== what || Date.now() - group.at > 3e5)) { flush(); group = null; }
    if (!group) group = { id: uid(), what, base: copy(app.draft) };
    change(app.draft); app.edits++; group.at = Date.now(); group.dirty = true; app.saving = true; clearTimeout(timer); timer = setTimeout(flush, 700); tell('draft');
  };
  // publish, undo and the like. hold: nothing can be typed until it has finished.
  const run = async (f, hold) => {
    if (app.busy) return; app.busy = true; if (hold) tell('hold', true);
    // exactly what was on screen when the button was pressed; anything typed after that stays a draft
    const ready = flush(), shot = { draft: copy(app.draft), ids: new Set([...queue.keys(), ...app.history.map(e => e.id)]), merges }; group = null;
    try {
      await ready; if (app.failed) throw new Error('not saved'); if (shot.merges !== merges) throw Object.assign(new Error('merged'), { merged: true });
      const job = chain.then(() => f(shot)); chain = job.catch(() => {}); await job;
    } catch (e) { if (e.stale) { take(await io.load()); app.draft = copy(app.saved); queue.clear(); tell('reload'); } throw e; }
    finally { app.busy = false; if (hold) tell('hold', false); }
    tell(hold ? 'reload' : 'published');
  };
  const commit = async w => { await io.write(w); if (w.draft) { app.draft = w.draft; app.saved = copy(w.draft); } if (w.live) app.live = w.live; for (const e of w.entries || []) app.history = app.history.map(x => x.id === e.id ? e : x); };
  const clash = one => Object.assign(new Error('clash'), { clash: true, one });
  return {
    app, demo, get, set, diff, edit, flush, on: f => subs.add(f), connect: x => { db = x; },
    count: () => app.draft ? Object.keys(diff(app.live, app.draft)).length : 0,
    async load() { take(await io.load()); app.draft = copy(app.saved); group = null; queue.clear(); clearTimeout(timer); chain = Promise.resolve(); app.failed = app.saving = app.busy = false; tell('reload'); },
    unsaved: () => app.draft && (queue.size || group?.dirty) ? { saved: app.saved, draft: copy(app.draft) } : null,
    bring: x => { const d = diff(x.saved, x.draft); if (!Object.keys(d).length) return false; edit('Brought back after signing out', o => { for (const k in d) set(o, k, d[k][1]); }); return true; },
    forget: () => { app.draft = app.live = app.saved = null; app.messages = []; app.history = []; group = null; queue.clear(); clearTimeout(timer); app.failed = app.saving = false; },
    async loadMessages() { app.messages = await io.messages(); tell('messages'); },
    async change(m, p) { await io.change(m.id, p); Object.assign(m, p); tell('messages'); },
    async remove(m) { await io.remove(m.id); app.messages = app.messages.filter(x => x !== m); tell('messages'); },
    upload: f => io.upload(f), uid,
    // demo only: other parts of the editor keep their records here, by name
    demoGet: (k, first) => { const m = box(); m.more = m.more || {}; if (!(k in m.more)) m.more[k] = copy(first); return copy(m.more[k]); }, demoSet: (k, v) => { const m = box(); m.more = m.more || {}; m.more[k] = copy(v); keep(); },
    reset: () => local.reset(),
    publish: () => run(shot => commit({ live: shot.draft, entries: app.history.filter(e => e.state === 'Draft' && shot.ids.has(e.id)).map(e => touch(e, 'Live')) })),
    publishOne: e => run(() => { if (!fits(app.live, e.before) || !fits(app.draft, e.after)) throw clash(true); return commit({ live: patch(app.live, e.after), entries: [touch(e, 'Live')] }); }),
    // puts back what was there before; refuses when the same words were changed again later
    undo: e => run(() => {
      if (e.state === 'Undone') { if (!fits(app.draft, e.before)) throw clash(); return commit({ draft: patch(app.draft, e.after), entries: [touch(e, 'Draft')] }); }
      if (!fits(app.draft, e.after) || (e.state === 'Live' && !fits(app.live, e.after))) throw clash();
      return commit({ draft: patch(app.draft, e.before), ...(e.state === 'Live' ? { live: patch(app.live, e.before) } : {}), entries: [touch(e, 'Undone')] });
    }, true),
    discard: () => run(() => commit({ draft: copy(app.live), entries: app.history.filter(e => e.state === 'Draft').map(e => touch(e, 'Undone')) }), true)
  };
})();
