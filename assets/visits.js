// Counts how often the site is used: one number per day for each name below, and nothing about the visitor.
// No cookies and no visitor id. Off when the browser asks not to be tracked. Each name counts once per tab.
(() => {
  const { live, config } = window.Backend;
  if (!live || window.Content.preview || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  const done = new Set();
  const count = name => {
    if (done.has(name)) return; done.add(name);
    try { if (sessionStorage.getItem('n-' + name)) return; sessionStorage.setItem('n-' + name, '1'); } catch {}
    try { fetch(`${config.supabaseUrl}/rest/v1/rpc/count_event`, { method: 'POST', headers: { apikey: config.supabaseKey, 'content-type': 'application/json' }, body: JSON.stringify({ p_name: name }), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {}); } catch {}
  };
  const start = () => {
    count('visit');
    // A slide is reached when it crosses the middle of the window, however tall it is.
    if (!window.IntersectionObserver) return;
    const eye = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { count('slide_' + e.target.id); eye.unobserve(e.target); } }), { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('#experience,#projects,#education,#skills').forEach(s => eye.observe(s));
  };
  // a page the browser loads ahead of time is not a visit until it is opened
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true }); else start();
  const click = e => {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const n = e.target.closest?.('a,button'); if (!n) return;
    if (n.id === 'cv') return count('cv');
    if (n.matches('[data-contact]')) return e.type === 'click' && count('contact');
    if (!/^https?:$/.test(n.protocol || '')) return;
    const at = h => n.hostname === h || n.hostname.endsWith('.' + h);
    if (n.closest('#projects') && n.hostname !== location.hostname) count('project');
    else if (at('linkedin.com')) count('linkedin');
    else if (at('github.com')) count('github');
  };
  document.addEventListener('click', click, true); document.addEventListener('auxclick', click, true);
  addEventListener('contact-sent', () => count('sent'));
})();
