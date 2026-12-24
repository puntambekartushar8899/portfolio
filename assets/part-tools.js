// Finding things quickly, backups, account and text size.
{
const { h, b, fill, head, toast, act, store: S, demo, SLIDES, SCREENS, openPath, go, db } = window.Admin, { app } = S, { merge, defaults, copy, https } = window.Content;
const save = (name, text, type) => { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const file = async (name, text, type) => { if (demo && window.claude?.use) { try { const d = await window.claude.use('downloads'); if (d) { await d.save({ filename: name, data: new Blob([text], { type }) }); return; } } catch { return; } } save(name, text, type); };
window.Admin.download = file;

/* ---- find anything: Ctrl K or the button in the menu ---- */
const box = h('dialog', { cls: 'find', 'aria-label': 'Find anything' }), input = h('input', { type: 'search', placeholder: 'Type a word, a page or a name', 'aria-label': 'Find anything', autocomplete: 'off' }), out = h('ul', { cls: 'rows' });
box.append(h('div', { cls: 'f' }, input), out, h('p', { cls: 'soft tip' }, 'Arrow keys to move, Enter to open, Esc to close.')); document.body.append(box);
const PAGES = () => Object.keys(SCREENS).map(k => ({ t: document.querySelector(`.side a[href="#/${k}"]`)?.firstChild.textContent, s: 'Page', f: () => go(k) })).filter(x => x.t);
const words = () => { const r = []; for (const id in SLIDES) for (const p of SLIDES[id].parts(app.draft)) for (const f of p.f) { const at = p.at + '.' + f.k, v = S.get(app.draft, at); (Array.isArray(v) ? v.map((t, i) => [t, at + '.' + i]) : [[v, at]]).forEach(([t, path]) => t && r.push({ t, s: `${SLIDES[id].name}, ${f.label.toLowerCase()}`, f: () => openPath(path) })); } return r; };
const search = () => { const q = input.value.trim().toLowerCase(), all = q ? [...PAGES(), ...words(), ...app.messages.map(m => ({ t: m.name + (m.company ? ', ' + m.company : ''), s: 'Message, ' + m.topic, more: m.message + m.email, f: () => window.Admin.openMessage(m) }))].filter(x => (x.t + ' ' + x.s + ' ' + (x.more || '')).toLowerCase().includes(q)).slice(0, 9) : PAGES();
  fill(out, all.length ? all.map(x => h('li', null, h('button', { type: 'button', cls: 'hit', onclick: () => { box.close(); x.f(); } }, h('b', null, x.t.length > 80 ? x.t.slice(0, 78) + '…' : x.t), h('span', { cls: 'soft' }, x.s)))) : h('li', { cls: 'soft pad' }, 'Nothing found. Try a shorter word.')); };
const find = () => { if (!app.draft || document.querySelector('.door')) return; input.value = ''; search(); box.showModal(); input.focus(); };
input.addEventListener('input', search); box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { const l = [...out.querySelectorAll('.hit')], i = l.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); (l[i + 1] || l[0])?.focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? l[i - 1] : input).focus(); } if (e.key === 'Enter' && document.activeElement === input) { e.preventDefault(); l[0]?.click(); } });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.open ? box.close() : find(); } });
window.Admin.find = find;

/* ---- text size, kept on this computer ---- */
const big = v => { try { if (v !== undefined) localStorage.setItem('tp-big', v ? '1' : ''); return Boolean(localStorage.getItem('tp-big')); } catch { return Boolean(v); } }; document.documentElement.classList.toggle('big', big());

/* ---- backup ---- */
window.Admin.add({ id: 'backup', name: 'Backup', group: 'Library', render(view) {
  const err = h('p', { cls: 'err', role: 'alert' }), pick = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async () => {
    const f = pick.files[0]; pick.value = ''; err.textContent = ''; if (!f) return; let d; try { if (f.size > 200000) throw 0; d = JSON.parse(await f.text()); const c = d?.content, plain = v => v && typeof v === 'object' && !Array.isArray(v); if (d?.kind !== 'tushar-portfolio' || !plain(c) || !['intro', 'experience', 'projects', 'skills', 'contact'].every(k => plain(c[k])) || !Array.isArray(c.education) || c.education.length > 4 || !c.education.every(x => plain(x) && Array.isArray(x.subjects))) throw 0; const m = merge(defaults, c); if (![...m.projects.pictures, ...m.projects.simple, { link: m.contact.linkedin }, { link: m.contact.github }].every(x => https(x.link))) throw 0; } catch { err.textContent = 'That is not a backup from this editor.'; return; }
    const next = merge(defaults, d.content), clean = v => typeof v === 'string' ? v.slice(0, 300) : Array.isArray(v) ? v.slice(0, 10).map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
    for (const k of ['pictures', 'simple']) if (next.projects[k].length !== 3) next.projects[k] = copy(defaults.projects[k]); if (next.experience.work.length !== 4) next.experience.work = copy(defaults.experience.work); if (next.intro.facts.length !== 3) next.intro.facts = copy(defaults.intro.facts); if (next.skills.groups.length !== 3) next.skills.groups = copy(defaults.skills.groups); for (const g of next.skills.groups) g.items = g.items.filter(t => t !== '[object Object]'); if (!['numbers', 'answer', 'dublin'].includes(next.intro.film)) next.intro.film = 'numbers'; if (!['pictures', 'simple'].includes(next.projects.version)) next.projects.version = 'pictures'; if (!next.education.length) next.education = copy(defaults.education);
    S.edit('Backup: brought back', x => Object.assign(x, clean(next))); await S.flush(); toast('Brought back as a draft. Check it, then publish.');
  } });
  fill(view, head('Library', 'Backup', 'Keep a copy of every word on the site, or bring one back.'),
    h('section', { cls: 'card pad' }, h('h2', null, 'Keep a copy'), h('p', { cls: 'soft' }, 'One small file with all the text and choices. Messages are not in it.'), h('div', { cls: 'acts gap' }, b('Download a backup', () => file(`tushar-portfolio-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ kind: 'tushar-portfolio', saved: new Date().toISOString(), content: app.draft }, null, 2), 'application/json'), 'btn main'))),
    h('section', { cls: 'card pad' }, h('h2', null, 'Bring one back'), h('p', { cls: 'soft' }, 'It becomes a draft first. Visitors see nothing until you publish.'), h('div', { cls: 'acts gap' }, b('Choose a backup file', () => pick.click()), b('Start from the original site', () => { S.edit('Original site text', x => Object.assign(x, copy(defaults))); toast('The original text is now a draft.', 'See history', () => go('history')); })), pick, err));
} });

/* ---- account ---- */
window.Admin.add({ id: 'account', name: 'Account', group: 'Library', render(view) {
  const err = h('p', { cls: 'err', role: 'alert' }), f = (id, l) => h('div', { cls: 'f' }, h('label', { htmlFor: id }, l), h('input', { type: 'password', id, autocomplete: 'new-password', required: true }));
  const form = h('form', { onsubmit: async e => { e.preventDefault(); const [p, q] = [...form.querySelectorAll('input')].map(i => i.value), go = form.querySelector('button'); err.textContent = p.length < 12 ? 'Use at least 12 characters. A short sentence is easy to remember.' : p !== q ? 'The two passwords are not the same.' : ''; if (err.textContent) return; go.disabled = true; const { error } = await db().auth.updateUser({ password: p }); go.disabled = false; if (error) { err.textContent = 'Not changed. Sign in again, then try once more.'; return; } form.reset(); toast('Password changed.'); } }, f('np', 'New password'), f('nq', 'The same password again'), err, h('div', { cls: 'acts gap' }, h('button', { type: 'submit', cls: 'btn main' }, 'Change password')));
  fill(view, head('Library', 'Account', 'Your sign-in and how the editor looks.'),
    h('section', { cls: 'card pad narrow' }, h('h2', null, 'Password'), demo ? h('p', { cls: 'soft' }, 'The demo sign-in cannot be changed. On the real site you change your password here.') : form),
    demo ? null : h('section', { cls: 'card pad narrow' }, h('h2', null, 'Other devices'), h('p', { cls: 'soft' }, 'Lost a phone or used a shared computer? Sign out everywhere, this one included.'), h('div', { cls: 'acts gap' }, b('Sign out everywhere', () => act(async () => { await S.flush(); const { error } = await db().auth.signOut({ scope: 'global' }); if (error) throw error; })))),
    h('section', { cls: 'card pad narrow' }, h('h2', null, 'Text size'), h('label', { cls: 'tick' }, h('input', { type: 'checkbox', checked: big(), onchange: e => document.documentElement.classList.toggle('big', big(e.target.checked)) }), 'Larger text in the editor')));
} });
}
