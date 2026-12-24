// Slides, the Amazon picture and the contact popup.
{
const $ = i => document.getElementById(i), { build, page, preview } = window.Content, mail = () => window.SITE.content.contact.email;
// One screen at a time. A section that does not fit the window is split into as many full slides as it needs, never cutting an item in half.
const originals = [...document.querySelectorAll('.sec')].map(s => [s, s.querySelector('.w').cloneNode(true)]);
// Projects has two versions, moving pictures and simple text. #projects-simple and #projects-pictures preview either one.
const templates = originals.map(o => o[1]); let asked = (location.hash.match(/^#projects-(simple|pictures)$/) || [])[1];
const words = () => { const c = window.SITE.content; originals.forEach((o, i) => { o[1] = templates[i].cloneNode(true); build[o[0].id](o[1], c[o[0].id], asked || c.projects.version); }); page(c); }; words();
const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;height:100vh;height:100svh'; document.body.append(probe);
const slide = (sec, w) => { const d = document.createElement('div'); d.className = 'slide'; d.append(w); sec.append(d); return d; };
const layout = () => {
  const nav = document.querySelector('.top').offsetHeight, foot = document.querySelector('.foot').offsetHeight, room = probe.offsetHeight - nav;
  document.documentElement.style.setProperty('--foot', foot + 'px');
  for (const [sec, o] of originals) {
    const last = sec.id === 'skills', space = room - (last ? foot : 0); sec.classList.toggle('last', last);
    let fits = false;
    for (const size of ['', 'c1', 'c2']) {
      sec.classList.remove('c1', 'c2'); if (size) sec.classList.add(size); sec.replaceChildren();
      const one = slide(sec, o.cloneNode(true)); one.style.minHeight = '0'; fits = one.offsetHeight <= space + 1; one.style.minHeight = ''; if (fits) break;
    }
    if (fits) continue;
    sec.classList.remove('c1', 'c2');
    const title = o.querySelector('h2').textContent, list = o.querySelector('dl');
    // fills slides up to a limit and returns how many were needed
    const fill = limit => {
      const src = o.cloneNode(true), parts = [], take = n => { for (const c of [...n.children]) { if (c.matches('.rec')) take(c); else if (c.matches('.cols, .cards')) parts.push(...c.children); else parts.push(c); } }; take(src); sec.replaceChildren();
      let d, w, n; const fresh = first => { d = slide(sec, document.createElement('div')); d.style.minHeight = '0'; const box = d.firstChild; box.className = 'w' + (o.querySelector('.tight') ? ' tight' : ''); n = 0; if (first) box.append(parts.shift()); else { const t = document.createElement('p'); t.className = 'cont'; t.textContent = title; box.append(t); } w = document.createElement(list ? 'dl' : 'div'); box.append(w); };
      fresh(true);
      while (parts.length) { const p = parts[0]; w.append(p); if (n && d.offsetHeight > limit) { p.remove(); fresh(false); continue; } parts.shift(); n++; }
      for (const x of sec.children) x.style.minHeight = ''; return sec.children.length;
    };
    // same number of slides, but shared out evenly so none is left nearly empty
    const need = fill(space); let lo = space * .4, hi = space; for (let k = 0; k < 6; k++) { const mid = (lo + hi) / 2; if (fill(mid) === need) hi = mid; else lo = mid; } fill(hi);
  }
};
// Amazon: the same dots act out four pieces of work. Every picture depends only on the time T, and the dots glide from one to the next.
let lit = false, chosen = 0, stopFlow = () => {};
const CAPTIONS = [
  [['Messy data in', 0], ['SQL and Python', 33.5], ['Problems caught', 56, 1], ['Clear answers', 100]],
  [['Reports made by hand', 0], ['One trusted source of numbers', 100]],
  [['Cause found', 11, 1], ['Data', 37], ['Model', 63], ['Live', 89]],
  [['Business', 14], ['Delivered', 50, 1], ['Technical', 86]]];
const flow = () => {
  stopFlow(); const box = document.querySelector('.work'); if (!box) return;
  const sec = box.closest('.sec'), cv = box.querySelector('canvas'), cap = box.querySelector('.flow p'), items = [...box.querySelectorAll('li')], c = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const W = cv.clientWidth, H = cv.clientHeight, dp = Math.min(devicePixelRatio || 1, 2); cv.width = W * dp; cv.height = H * dp;
  const gap = Math.max(10.5, Math.min(W / 38, H / 11, 27)), rows = Math.max(5, Math.round(H * .8 / gap)), cols = Math.ceil(W / gap) + 2, N = rows * cols, top = (H - (rows - 1) * gap) / 2, r = gap * .17, GATE = .335;
  const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, frac = x => x - Math.floor(x);
  const PALE = '#9db2dd', WHITE = '#fff', GOLD = '#f4c51c', R = [...Array(N)].map((_, i) => [rnd(i + 1), rnd(i + 901), rnd(i + 1801), rnd(i + 2701)]);
  // where the dots rest in pictures 2, 3 and 4
  const grid = (cx, w, y0, y1, g) => { const a = []; const nx = Math.max(2, Math.round(w / g)), ny = Math.max(2, Math.round((y1 - y0) / g)); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) a.push([cx + (x - (nx - 1) / 2) * g, y1 - y * g]); return a; };
  const disc = (cx, cy, n, g) => [...Array(n)].map((_, k) => { const q = Math.sqrt(k + .5) * g * .58, a = k * 2.39996; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
  const g2 = Math.min(gap * .8, W * .62 / 24), bars = [.5, .78, .6, .92, .7, 1, .66, .86].flatMap((v, k) => grid(W * (.42 + k * .0785), g2 * 2, H * (.96 - .88 * v), H * .95, g2));
  const g3 = Math.min(gap * .98, W * .2 / 5, H / 9), blocks = [.11, .37, .63, .89].flatMap(x => grid(W * x, g3 * 5, H * .5 - g3 * 3.5, H * .5 + g3 * 2.5, g3)), per = blocks.length / 4;
  const many = Math.floor(N * .27), g4 = Math.min(gap * .82, H * .8 / 2 / (Math.sqrt(many) * .58), W * .125 / (Math.sqrt(many) * .58)), discs = [...disc(W * .14, H / 2, many, g4), ...disc(W * .86, H / 2, many, g4)];
  const tick = []; { const u = Math.min(H * .8, W * .3), at = (x, y) => [W / 2 + (x - .5) * u * 1.15, H / 2 + (y - .5) * u], P = [at(.08, .55), at(.38, .86), at(.94, .14)], g = Math.min(gap * .8, u / 11); for (const [a, b] of [[P[0], P[1]], [P[1], P[2]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / g), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L; for (let k = 0; k <= n; k++) for (let w = -1; w <= 1; w++) { const p = [a[0] + dx * k * g - dy * w * g, a[1] + dy * k * g + dx * w * g]; if (tick.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > g * .85)) tick.push(p); } } }
  const out = [0, 0, 0, 0, ''], set = (x, y, z, a, k) => { out[0] = x; out[1] = y; out[2] = z; out[3] = a; out[4] = k; };
  const PICTURES = [
    (i, T) => {
      const k = Math.floor(i / rows), j = i % rows, raw = k * gap + T * gap * 1.5, whole = cols * gap, lap = Math.floor(raw / whole), at = raw - lap * whole - gap, [a, b, d] = R[i], tidy = ease(GATE - .05, GATE + .16, at / W), mess = 1 - tidy, bad = rnd(i * 3 + lap * 7) < .045;
      let x = at + (a - .5) * gap * 5 * mess, y = (top + j * gap) * tidy + (H * (.04 + .92 * b) + Math.sin(T * (.6 + d) + a * 9) * gap * .9) * mess, z = r * (tidy + mess * (.55 + d * 1.7));
      if (bad) { const o = ease(GATE + .06, GATE + .33, at / W); y += (H + r * 4 - y) * o * o; z *= 1 + .7 * ease(GATE - .02, GATE + .05, at / W); }
      set(x, y, z, Math.min(1, tidy + mess * (.35 + .5 * d)) * ease(0, .03, at / W) * (1 - ease(.985, 1, at / W)), bad && at / W > GATE - .01 ? GOLD : tidy > .6 ? WHITE : PALE);
    },
    (i, T) => {
      const [a, b, d, e] = R[i]; if (i < bars.length) { set(bars[i][0], bars[i][1], g2 * .3, 1, WHITE); return; }
      const p = i % 5, cx = W * (.05 + .2 * frac(p * .4)), cy = H * (.12 + .19 * p), q = Math.sqrt(a) * gap * 1.5, w = b * 6.28 + Math.sin(T * .8 + d * 6) * .5;
      if (i % 3) { set(cx + Math.cos(w) * q, cy + Math.sin(w) * q, r * (.7 + d), .8, PALE); return; }
      const u = frac(T * .16 + e), v = ease(0, 1, u); set(cx + (W * .39 - cx) * v, cy + (H * (.3 + .5 * b) - cy) * v, r * .8, Math.sin(u * 3.14) * .9, PALE);
    },
    (i, T) => {
      const [a, , d] = R[i]; if (i < blocks.length) { const live = i >= per * 3; set(blocks[i][0], blocks[i][1], g3 * .27, live ? 1 : .8, live ? WHITE : PALE); return; }
      const u = frac(T * .1 + a), g = i % 3, x = W * (.16 + .73 * u), inside = [.11, .37, .63, .89].some(b => Math.abs(x / W - b) < g3 * 3 / W); set(x, H / 2 + (g - 1) * g3 * 1 - g3 * .5, r * .75, inside ? 0 : .55, PALE);
    },
    (i, T) => {
      const [a, b, , e] = R[i], n = i - tick.length; if (n < 0) { set(tick[i][0], tick[i][1], gap * .27, 1, GOLD); return; }
      if (n < discs.length) { const left = n < many, q = discs[n]; set(q[0] + Math.sin(T * .9 + a * 6) * .8, q[1] + Math.cos(T * .8 + b * 6) * .8, g4 * .27, 1, left ? PALE : WHITE); return; }
      const u = frac(T * .2 + e), side = i % 2 ? 1 : -1, x0 = W * (.5 + side * .27), x1 = W * (.5 + side * .13); set(x0 + (x1 - x0) * u, H * (.38 + .24 * b), r * .8, Math.sin(u * 3.14) * .8, i % 2 ? WHITE : PALE);
    }];
  const auto = !still; let on = false, T = 20, last = 0, left = 0, from = chosen, to = chosen, mix = 1, since = 0;
  const draw = () => {
    c.setTransform(dp, 0, 0, dp, 0, 0); c.clearRect(0, 0, W, H);
    const gate = (to === 0 ? mix : 0) + (from === 0 && to !== 0 ? 1 - mix : 0); if (gate > 0) { c.globalAlpha = gate; c.fillStyle = '#8ea2c9'; for (let y = 2; y < H; y += 7) c.fillRect(GATE * W - 1, y, 2, 3); }
    for (let i = 0; i < N; i++) {
      PICTURES[to](i, T); let [x, y, z, a, k] = out;
      if (mix < 1) { const m = ease(0, 1, mix * 1.5 - R[i][3] * .5); PICTURES[from](i, T); x = out[0] + (x - out[0]) * m; y = out[1] + (y - out[1]) * m; z = out[2] + (z - out[2]) * m; a = out[3] + (a - out[3]) * m; if (m < .5) k = out[4]; }
      if (a < .01) continue; c.globalAlpha = a; c.fillStyle = k; c.beginPath(); c.arc(x, y, z, 0, 6.2832); c.fill();
    }
    if (to === 2 && mix > .9) { // the problem shows in the model, then is followed back to where it began
      const t = still ? 9 : since - .65, go = ease(.1, 1.1, t), A = blocks[per * 2 + 17 % per], B = blocks[12 % per], D = [[A[0], A[1]], [A[0], H / 2 + g3 * 3.6], [B[0], H / 2 + g3 * 3.6], [B[0], B[1]]], L = D.slice(1).map((p, k) => Math.hypot(p[0] - D[k][0], p[1] - D[k][1])), all = L.reduce((x, y) => x + y), show = (x, y, z) => { c.beginPath(); c.arc(x, y, z, 0, 6.2832); c.fill(); };
      c.globalAlpha = 1; c.fillStyle = GOLD; if (t > 0) show(A[0], A[1], g3 * .42);
      for (let q = 0; q < all * go; q += g3 * .62) { let k = 0, w = q; while (w > L[k]) { w -= L[k]; k++; } const f = w / L[k]; show(D[k][0] + (D[k + 1][0] - D[k][0]) * f, D[k][1] + (D[k + 1][1] - D[k][1]) * f, g3 * .15); }
      if (go === 1) { show(B[0], B[1], g3 * .45); c.strokeStyle = GOLD; c.lineWidth = Math.max(2, g3 * .14); c.globalAlpha = 1; c.beginPath(); c.arc(B[0], B[1], g3 * (.95 + .12 * Math.sin(T * 3)), 0, 6.2832); c.stroke(); }
    }
    c.globalAlpha = 1;
  };
  const words = () => {
    items.forEach((li, k) => { li.classList.toggle('now', k === to); li.firstElementChild.setAttribute('aria-pressed', k === to); });
    cap.replaceChildren(...CAPTIONS[to].map(([t, x, hot]) => { const n = document.createElement('span'); n.textContent = t; if (hot) n.className = 'hit'; const mid = to > 1; if (x === 100) n.style.right = 0; else n.style.left = x + '%'; if (mid) n.style.transform = 'translateX(-50%)'; n.style.textAlign = mid ? 'center' : x === 100 ? 'right' : 'left'; return n; }));
  };
  const pick = k => { if (k === to && mix === 1) return; from = to; to = chosen = k; mix = still ? 1 : 0; since = 0; words(); if (still) draw(); };
  // moves on by itself, round and round, for as long as the slide is on screen; it waits only while someone is using the keyboard here
  const SHOW = 4, held = () => box.querySelector('button:focus-visible');
  const step = n => {
    if (!on) return; const dt = Math.min(.05, (n - last) / 1000); last = n; T += dt * Math.min(1, Math.max(0, left / 3)); left -= dt; if (!held() || mix < 1 || since < 2) since += dt; if (mix < 1) mix = Math.min(1, mix + dt / .8);
    if (auto) { items[to].style.setProperty('--go', Math.min(1, since / SHOW)); if (since >= SHOW) { items[to].style.removeProperty('--go'); pick((to + 1) % 4); } left = 24; }
    draw(); if (left > 0) requestAnimationFrame(step); else on = false;
  };
  const go = () => { left = 24; if (!on && !still) { on = true; last = performance.now(); requestAnimationFrame(step); } };
  items.forEach((li, k) => li.firstElementChild.addEventListener('click', () => { items.forEach(x => x.style.removeProperty('--go')); pick(k); since = 0; go(); }));
  words(); draw(); if (still) { sec.classList.add('lit'); stopFlow = () => {}; return; } if (lit) sec.classList.add('lit');
  const eye = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { lit = true; sec.classList.add('lit'); if (e.target === box) go(); } else if (e.target === box) on = false; }, { threshold: .5 }); eye.observe(box); eye.observe(document.querySelector('.job')); cv.addEventListener('pointerenter', go);
  stopFlow = () => { on = false; eye.disconnect(); };
};
// Projects: a coin, a crowd and a road, played one after another while the slide is on screen.
const { DRAW, E } = (() => {
const N = '#13233f', Y = '#f4c51c', P = '#c3cde0', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const E = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const text = (c, s, x, y, z, k = N, al = 'center') => { c.fillStyle = k; c.font = `700 ${z}px "Schibsted Grotesk",system-ui,sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
const coin = (c, x, y, r, part = 1, mark = true) => {
  if (part <= 0) return; c.lineWidth = Math.max(1.5, r * .07);
  if (part < 1) { c.setLineDash([r * .09, r * .11]); c.strokeStyle = N; c.beginPath(); c.arc(x, y, r * .97, 0, 6.2832); c.stroke(); c.setLineDash([]); }
  c.fillStyle = Y; c.beginPath(); if (part < 1) c.moveTo(x, y); c.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * part); c.closePath(); c.fill();
  c.strokeStyle = N; if (part === 1) { c.beginPath(); c.arc(x, y, r * .97, 0, 6.2832); c.stroke(); }
  if (mark) text(c, '€', x, y + r * .05, r * 1.05);
};
const person = (c, x, y, s, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y - s * .3, s * .2, 0, 6.2832); c.fill(); c.beginPath(); c.moveTo(x - s * .34, y + s * .42); c.arc(x, y + s * .26, s * .34, Math.PI, 0); c.lineTo(x + s * .34, y + s * .42); c.closePath(); c.fill(); };
const lorry = (c, x, y, s, gone) => { // s = length
  const h = s * .4; c.save(); c.translate(x - s / 2, y - h / 2);
  if (gone > 0) { c.globalAlpha = gone; c.strokeStyle = N; c.lineWidth = Math.max(1.2, s * .02); c.setLineDash([s * .04, s * .04]); c.strokeRect(0, 0, s * .68, h * .8); c.strokeRect(s * .72, h * .24, s * .26, h * .56); c.setLineDash([]); }
  c.globalAlpha = 1 - gone; c.fillStyle = N; c.fillRect(0, 0, s * .68, h * .8); c.beginPath(); c.moveTo(s * .72, h * .8); c.lineTo(s * .72, h * .22); c.lineTo(s * .87, h * .22); c.lineTo(s * .98, h * .5); c.lineTo(s * .98, h * .8); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s * .78, h * .32); c.lineTo(s * .855, h * .32); c.lineTo(s * .92, h * .5); c.lineTo(s * .78, h * .5); c.fill();
  for (const w of [.13, .3, .84]) { c.fillStyle = N; c.beginPath(); c.arc(s * w, h * .84, h * .17, 0, 6.2832); c.fill(); c.fillStyle = Y; c.beginPath(); c.arc(s * w, h * .84, h * .07, 0, 6.2832); c.fill(); }
  c.restore();
};
const DRAW = [
  (c, W, H, t) => { // one coin goes through, almost two come back
    const r = Math.min(W * .128, H * .25), y = H * .42, line = W * .36, z = Math.max(13, Math.min(W * .055, 21)), go = E(.3, 1.2, t), x = W * .17 + (W * .57 - W * .17) * go;
    c.globalAlpha = 1 - .0; c.fillStyle = P; c.beginPath(); c.arc(W * .17, y, r * .97, 0, 6.2832); c.globalAlpha = .45 * E(.5, 1, t); c.fill(); c.globalAlpha = 1;
    c.fillStyle = N; for (let q = y - r * 1.5; q < y + r * 1.5; q += 8) c.fillRect(line - 1.5, q, 3, 4);
    coin(c, x, y, r); coin(c, W * .855, y, r, .87 * E(1.2, 2, t));
    text(c, '€1 in', W * .17, H * .86, z); c.globalAlpha = E(1.4, 2, t); text(c, '€' + (1 + .87 * E(1.2, 2, t)).toFixed(2) + (W < 150 ? '' : ' back'), W * .71, H * .86, z * 1.25); c.globalAlpha = 1;
  },
  (c, W, H, t) => { // the crowd splits, and most coins land on the smaller group
    const s = Math.min(W / 11.5, H / 8.6), base = H * .72, m = E(.3, 1.1, t), z = Math.max(12, Math.min(W * .05, 19)), r = s * .3;
    for (let i = 0; i < 20; i++) { const mix = (i * 7) % 20, big = i < 9, k = big ? i : i - 9, per = big ? 5 : 6, x0 = W / 2 + ((mix % 10) - 4.5) * s * .92, y0 = base - Math.floor(mix / 10) * s * 1.02, cx = big ? W * .77 : W * .25, x1 = cx + ((k % per) - (per - 1) / 2) * s * .84, y1 = base - Math.floor(k / per) * s * 1.02; person(c, x0 + (x1 - x0) * m, y0 + (y1 - y0) * m, s, big && m > .4 ? N : m > .4 ? '#8b9ab8' : N); }
    for (let i = 0; i < 25; i++) { const big = i < 21, k = big ? i : i - 21, col = big ? 7 : 4, x = (big ? W * .77 : W * .25) + ((k % col) - (col - 1) / 2) * r * 2.12, y = base - s * 2 - Math.floor(k / col) * r * 2.05, f = E(1 + i * .03, 1.35 + i * .03, t); if (f > 0) { c.globalAlpha = f; coin(c, x, y - (1 - f) * H * .22, r, 1, false); } }
    c.globalAlpha = E(1.5, 2.1, t); const few = W < 230; text(c, few ? '55%' : '55% of shoppers', W * .25, H * .84, z * .9, '#56607a'); text(c, few ? '€ 16%' : '16%', W * .25, H * .94, z, '#56607a'); text(c, few ? '45%' : '45% of shoppers', W * .77, H * .84, z * .9); text(c, few ? '€ 84%' : '84% of the money', W * .77, H * .94, z); c.globalAlpha = 1;
  },
  (c, W, H, t, T) => { // ten lorries on the road, eight are left
    const s = Math.min(W / 5.1, H * .34), z = Math.max(14, Math.min(W * .07, 27)), year = 2016 + Math.round(9 * E(.3, 1.8, t)), drift = still ? 0 : Math.sin(T * 1.3) * s * .05;
    [0, 1].forEach(j => { const y = H * (.2 + j * .36); c.fillStyle = N; for (let q = 0; q < W; q += 14) c.fillRect(q, y + s * .3, 7, 2); for (let i = 0; i < 5; i++) { const lost = (j === 0 && i === 3) || (j === 1 && i === 1); lorry(c, W / 2 + (i - 2) * W * .197 + drift * (j ? -1 : 1), y, s * .9, lost ? E(j ? .9 : 1.3, j ? 1.4 : 1.8, t) : 0); } });
    text(c, year, W * .02, H * .9, z, N, 'left'); c.globalAlpha = E(1.6, 2.1, t); text(c, 'down 20%', W * .98, H * .9, z, N, 'right'); c.globalAlpha = 1;
  }];
return { DRAW, E };
})();
let stopCards = () => {};
const cards = () => {
  stopCards(); const all = [...document.querySelectorAll('.card')]; if (all.length < 3) return; const still = matchMedia('(prefers-reduced-motion:reduce)').matches, together = all[0].closest('.slide') === all[2].closest('.slide');
  const cs = all.map(a => { const k = a.firstElementChild, d = Math.min(devicePixelRatio || 1, 2), W = k.clientWidth, H = k.clientHeight; k.width = W * d; k.height = H * d; const c = k.getContext('2d'); c.scale(d, d); return [c, W, H, a, k]; });
  const TURN = 3, ROUND = together ? 10.5 : 5; let on = false, T = 0, last = 0; const seen = new Set();
  const paint = () => cs.forEach(([c, W, H, a, k], i) => { let t = still ? 9 : T - (together ? i * TURN : 0); const first = t < 0, again = t >= ROUND; if (t >= 0 && !still) t %= ROUND; c.clearRect(0, 0, W, H); c.save(); DRAW[i](c, W, H, Math.max(0, t), T); c.restore(); a.style.setProperty('--go', !still && !first && t <= TURN + .3 ? Math.min(1, t / TURN) : 0); k.style.opacity = again ? E(0, .3, t) : 1; });
  const step = n => { if (!on) return; T += Math.min(.05, (n - last) / 1000); last = n; paint(); requestAnimationFrame(step); };
  paint(); if (still) { stopCards = () => {}; return; }
  const eye = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); if (seen.size && !on) { on = true; T = 0; last = performance.now(); requestAnimationFrame(step); } else if (!seen.size) on = false; }, { threshold: .6 }); all.forEach(a => eye.observe(a)); stopCards = () => { on = false; eye.disconnect(); };
};
// The menu is white over blue slides and blue over white ones, and marks where you are.
const tint = () => { const mid = innerHeight * .5, s = [...document.querySelectorAll('#top,.sec')].find(e => { const b = e.getBoundingClientRect(); return b.top <= mid && b.bottom > mid; }); if (!s) return; document.body.classList.toggle('on-blue', s.classList.contains('dark')); document.querySelectorAll('.top nav a').forEach(a => a.hash === '#' + s.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
let due = false; addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; tint(); }); } }, { passive: true });
let was = '';
const relayout = () => { const k = innerWidth + 'x' + probe.offsetHeight; if (k === was) return; was = k; const at = [...document.querySelectorAll('#top,.sec')].filter(s => s.getBoundingClientRect().top < innerHeight / 2).pop(); layout(); flow(); cards(); if (at && at.id !== 'top') scrollTo({ top: at.getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight, behavior: 'instant' }); tint(); };
relayout(); addEventListener('resize', relayout); window.SITE_LOADED.catch(() => {}).then(() => { words(); was = ''; relayout(); if (asked) requestAnimationFrame(() => document.getElementById('projects').scrollIntoView({ behavior: 'instant' })); }); document.fonts?.ready.then(() => { was = ''; relayout(); });

// A turn of the mouse wheel or an arrow key moves exactly one slide. Touch uses the browser's own snapping.
{
  let moved = -1e4, seen = 0, rolling = false, key = -1e4; const last = [], mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const go = dir => {
    const top = document.querySelector('.top').offsetHeight, all = [...document.querySelectorAll('#top,.slide')], y = all.map(e => e.getBoundingClientRect().top - (e.id === 'top' ? Math.min(top, e.getBoundingClientRect().top + scrollY) : top));
    let i = 0; y.forEach((v, k) => { if (Math.abs(v) < Math.abs(y[i])) i = k; });
    const box = all[i].getBoundingClientRect(); if (dir > 0 && box.bottom > innerHeight + 8 && all[i + 1]) return false; if (dir < 0 && box.top < top - 8) return false;
    const to = all[i + dir]; if (!to) return true;
    scrollTo({ top: to.id === 'top' ? 0 : to.getBoundingClientRect().top + scrollY - top, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); return true;
  };
  addEventListener('wheel', e => {
    if (e.ctrlKey || document.querySelector('dialog[open]') || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    // One turn or swipe is one slide, however long it rolls on. The next one counts after a short pause, or when a new swipe is clearly stronger than the fading end of the last.
    const now = performance.now(), quiet = now - seen > 260; seen = now; if (quiet) last.length = 0; last.push(Math.abs(e.deltaY)); if (last.length > 24) last.shift();
    const fresh = quiet || (last.length > 15 && mean(last.slice(-3)) > 25 && mean(last.slice(-3)) > mean(last.slice(-15, -3)) * 2.2);
    if (now - moved < 750 || (!fresh && now - moved < 6000 && rolling)) { e.preventDefault(); return; }
    rolling = go(Math.sign(e.deltaY)); if (rolling) { e.preventDefault(); moved = now; last.length = 0; }
  }, { passive: false });
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || e.target.closest?.('input,textarea,select')) return;
    const dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]; if (!dir || (e.key === ' ' && e.target.closest?.('button,a'))) return;
    if (performance.now() - key < 450) { e.preventDefault(); return; }
    if (go(dir)) { e.preventDefault(); key = performance.now(); }
  });
}

// Menu links fade straight to their slide instead of scrolling past the others.
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1)); if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); const main = document.querySelector('main');
  const jump = () => { scrollTo({ top: to.id === 'top' ? 0 : to.getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight, behavior: 'instant' }); tint(); to.tabIndex = -1; to.focus({ preventScroll: true }); };
  try { history.replaceState(null, '', a.hash); } catch {}
  if (document.startViewTransition) document.startViewTransition(jump);
  else { main.classList.add('swap'); setTimeout(() => { jump(); main.classList.remove('swap'); }, 170); }
});

// Inside the editor's live preview: show the words it sends, and tell it which words were clicked.
if (preview) {
  const from = e => e.source === parent && (window.PREVIEW_INLINE || e.origin === location.origin), to = window.PREVIEW_INLINE ? '*' : location.origin; let film = null, spot = '';
  document.documentElement.classList.add('previewing');
  const end = () => $('skip').click(), show = path => {
    const n = document.querySelector(`[data-p="${path}"]`) || document.querySelector(`[data-p^="${path}."]`), part = path.split('.')[0]; if (part === 'contact') { scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }); return n; }
    const s = n?.closest('.slide') || $(part)?.querySelector('.slide'); scrollTo({ top: part === 'intro' || !s ? 0 : s.getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight, behavior: 'instant' }); tint(); return n;
  };
  addEventListener('message', e => {
    const m = e.data; if (!from(e) || !m) return;
    if (m.content) { window.Backend.use(m.content); asked = m.version || null; words(); was = ''; relayout(); }
    if (m.film) { window.film?.play(m.film); film = m.film; return; }
    if (m.show) { const n = show(m.show); if (m.show !== spot || m.flash) { spot = m.show; document.querySelectorAll('.spot').forEach(x => x.classList.remove('spot')); if (n && m.flash) { void n.offsetWidth; n.classList.add('spot'); } } }
  });
  document.addEventListener('click', e => { if (e.target.closest?.('#skip') && !e.isTrusted) return; const n = e.target.closest?.('[data-p]'), sec = e.target.closest?.('#top,.sec,.foot'), nav = e.target.closest?.('.top nav a,#again'); if (nav) return; e.preventDefault(); e.stopImmediatePropagation(); const id = n?.dataset.p || { top: 'intro' }[sec?.id] || sec?.id || (sec ? 'contact' : ''); if (id) parent.postMessage({ pick: id }, to); }, true);
  const wait = setInterval(() => { if (window.film || document.body.classList.contains('done')) { clearInterval(wait); if (!film) end(); } }, 60);
  parent.postMessage({ ready: true }, to);
}

// The CV link is an ordinary download. Inside a claude.ai preview the page has to ask for it instead.
$('cv').addEventListener('click', async e => {
  const at = $('cv').getAttribute('href'); if (!window.claude?.use || !at.startsWith('assets/')) return; e.preventDefault();
  try { const [d, file] = await Promise.all([window.claude.use('downloads'), fetch(at).then(r => { if (!r.ok) throw new Error('missing'); return r.blob(); })]); if (!d) throw new Error('unavailable'); await d.save({ filename: at.split('/').pop(), data: file }); }
  catch (x) { if (!/declin|cancel|denied|dismiss/i.test(`${x?.code} ${x?.name} ${x?.message}`)) window.open(at, '_blank', 'noopener'); }
});

const box = $('contact'), form = $('cf'), FIELDS = ['cn', 'co', 'ce', 'cm'], live = window.Backend.live;
$('cs').textContent = live ? 'Send message' : 'Continue in my email app';
const read = () => { const d = Object.fromEntries(new FormData(form)); for (const k in d) d[k] = d[k].trim(); return d; };
const mark = (id, m) => { $(id + '-e').textContent = m; $(id).setAttribute('aria-invalid', m ? 'true' : 'false'); return !m; };
const check = d => {
  const ok = [mark('cn', d.name ? '' : 'Add your name.'), mark('ce', /^[^\s@?&,;<>"]+@[^\s@?&,;<>"]+\.[^\s@?&,;<>"]{2,}$/.test(d.email) ? '' : 'Add an email address like name@company.ie.'), mark('cm', d.message ? '' : 'Write a short message.')];
  const first = ['cn', 'ce', 'cm'][ok.indexOf(false)]; if (first) $(first).focus(); return !first;
};
try { (JSON.parse(sessionStorage.getItem('draft')) || []).forEach((v, i) => { $(FIELDS[i]).value = v; }); } catch {}
FIELDS.forEach(i => $(i).addEventListener('input', () => { if ($(i + '-e')) mark(i, ''); try { sessionStorage.setItem('draft', JSON.stringify(FIELDS.map(k => $(k).value))); } catch {} }));
let sending = false, sentNow = false, failed = false; const hold = v => { sending = v; $('cs').disabled = v; form.querySelectorAll('input,textarea').forEach(x => { x.readOnly = v; }); };
const open = () => { if (sending) { box.showModal(); return; } if (sentNow) { sentNow = false; form.hidden = true; $('cd').hidden = false; box.showModal(); $('cd').focus(); return; } form.hidden = false; $('cd').hidden = true; if (!failed) $('ct').textContent = ''; failed = false; box.showModal(); $('cn').focus(); };
document.querySelectorAll('[data-contact]').forEach(b => b.addEventListener('click', open));
box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); });
form.addEventListener('submit', async e => {
  e.preventDefault(); if (sending) return; const d = read(), say = m => { $('ct').textContent = m; }; if (!check(d)) return;
  if (!live) {
    const a = document.createElement('a'), sign = [d.name, d.company, d.email].filter(Boolean).join('\n');
    a.href = `mailto:${mail()}?subject=${encodeURIComponent(d.topic + (d.company ? ' at ' + d.company : ''))}&body=${encodeURIComponent(d.message + '\n\n' + sign)}`; a.click();
    say(`Your email app should open with the message ready to send. If it does not, write to ${mail()}.`); return;
  }
  hold(true); $('cs').textContent = 'Sending…'; say('');
  try {
    await window.Backend.send(d); dispatchEvent(new Event('contact-sent')); form.reset(); try { sessionStorage.removeItem('draft'); } catch {}
    $('cdt').textContent = `Thank you, ${d.name}. I will reply to ${d.email}.`; form.hidden = true; $('cd').hidden = false; sentNow = !box.open; if (box.open) $('cd').focus();
  } catch (x) { failed = !box.open; say(x.status === 429 ? 'Too many messages just now. Please try again in ten minutes.' : `Not sent. Your message is still here, so please try again, or write to ${mail()}.`); }
  hold(false); $('cs').textContent = 'Send message';
});
if (/^#[\w-]+$/.test(location.hash) && !/^#film-/.test(location.hash)) requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })));
}
