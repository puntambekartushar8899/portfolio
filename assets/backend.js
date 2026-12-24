// Talks to the database when config.js is filled in. Without it, the page still works and contact goes through email.
window.Backend = (() => {
  const c = window.CONFIG || {}, live = Boolean(c.supabaseUrl && c.supabaseKey), head = { apikey: c.supabaseKey, 'content-type': 'application/json' };
  const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const settings = async () => {
    const r = await fetch(`${c.supabaseUrl}/rest/v1/settings?id=eq.1&select=content`, { headers: head });
    if (!r.ok) throw new Error('settings'); return (await r.json())[0]?.content || {};
  };
  const send = async data => {
    const r = await wait(fetch(`${c.supabaseUrl}/functions/v1/contact`, { method: 'POST', headers: head, body: JSON.stringify(data) }), 15000);
    if (!r.ok) throw Object.assign(new Error('send'), { status: r.status });
  };
  const { merge, defaults, preview } = window.Content, use = s => { window.SITE = { content: merge(defaults, s) }; window.SITE.intro = window.SITE.content.intro.film; };
  use({});
  // SITE_LOADED: the saved words, whenever they arrive. SITE_READY: the film waits at most 0.7 s for them, then plays the usual one.
  window.SITE_LOADED = live && !preview ? wait(settings(), 10000).then(use) : Promise.resolve();
  window.SITE_READY = Promise.race([window.SITE_LOADED, new Promise(r => setTimeout(r, 700))]).catch(() => {});
  return { live, send, use, config: c };
})();
