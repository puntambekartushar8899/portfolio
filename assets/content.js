// Every word on the site that can be edited, and how it is put on the page.
// Saved text is always added as plain text and links must be https, so nothing saved can run as code.
window.Content = (() => {
  const defaults = {
    intro: {
      film: 'numbers', role: 'Data analyst in Dublin', say: 'I turn complex data into clear business decisions.',
      facts: [
        { label: 'Experience', main: 'Amazon, over 3 years', small: 'Data Associate, 2022 to 2025' },
        { label: 'Education', main: 'First Class MSc, Data Analytics', small: 'National College of Ireland, 2026' },
        { label: 'Tools', main: 'SQL, Python, Power BI, PySpark', small: '' }]
    },
    experience: {
      company: 'Amazon', role: 'Data Associate, \nML / AI-Data', team: 'Rufus and Alexa Shopping', dates: 'February 2022 to July 2025',
      work: [
        { title: 'Analysed shopping data', text: 'SQL and Python every day, for Rufus and Alexa Shopping.' },
        { title: 'Automated the reports', text: 'Replaced manual reporting with one trusted source of numbers.' },
        { title: 'Found the root cause', text: 'Traced data and model problems and fixed them before production.' },
        { title: 'Delivered with the teams', text: 'Scoped and finished the work with business and technical colleagues.' }]
    },
    projects: {
      version: 'pictures',
      pictures: [
        { title: 'Every €1 spent earned €1.87', text: 'The best of the marketing channels I compared, using Google’s simulated demo data.', tools: 'Python, Google Meridian, Streamlit', link: 'https://github.com/puntambekartushar8899/mmm-channel-effectiveness' },
        { title: '45% of shoppers bring in 84% of the money', text: 'For my MSc thesis, I grouped 4,338 online shoppers by how much and how regularly they buy.', tools: 'Python, scikit-learn, Streamlit', link: 'https://github.com/puntambekartushar8899/customer-behavioural-volatility-segmentation' },
        { title: 'Germany’s EU road freight fell by a fifth', text: 'I checked about 176,000 official records, from 2016 to 2025, and built the dashboard.', tools: 'PySpark, Databricks, SQL, Power BI', link: 'https://github.com/puntambekartushar8899/european-supply-chain-intelligence' }],
      simple: [
        { name: 'Marketing mix model', tools: 'Python, Google Meridian, Streamlit', link: 'https://github.com/puntambekartushar8899/mmm-channel-effectiveness', title: 'The best channel earned €1.87 for every €1 spent', text: 'The weakest earned €1.13 on about four times the budget. Built on Google’s simulated demo data.' },
        { name: 'Customer segmentation, MSc thesis', tools: 'Python, scikit-learn, Streamlit', link: 'https://github.com/puntambekartushar8899/customer-behavioural-volatility-segmentation', title: 'Adding buying rhythm made customer groups 13% clearer', text: 'I looked at how regularly 4,338 online shoppers buy, as well as how much they spend.' },
        { name: 'European supply chain', tools: 'PySpark, Databricks, SQL, Power BI', link: 'https://github.com/puntambekartushar8899/european-supply-chain-intelligence', title: 'Germany’s road freight with the EU fell 20% in nine years', text: 'I checked about 176,000 official records and set aside 74 that contradicted each other.' }]
    },
    education: [
      {degree: "MSc in Data Analytics", grade: "First Class Honours", school: "National College of Ireland", where: "Dublin, Ireland, 2025 to 2026", extra: "Elected Class Representative", subjects: ["Analytics Programming and Data Visualisation", "Business Intelligence and Business Analytics", "Data Governance, Ethics and Sustainability", "Data Mining and Machine Learning", "Deep Learning and Generative AI", "Data Intensive Scalable Systems", "Statistics and Optimisation", "Research Practicum"]},
      {degree: "Master of Computer Applications", grade: "First Class with Distinction, CGPA 8.03", school: "Savitribai Phule Pune University", where: "Pune, India, 2021 to 2023", extra: "", subjects: ["Software Engineering and Project Management", "Major Project with Industrial Internship", "Discrete Mathematics and Statistics", "Data Structures and Algorithms", "Database Management System", "Big Data Analytics", "Data Science", "Cloud Computing", "Python Programming"]},
      {degree: "Bachelor of Business Administration, Computer Applications", grade: "First Class with Distinction", school: "Savitribai Phule Pune University", where: "Pune, India, 2017 to 2020", extra: "", subjects: ["Relational Database Management Systems", "Data Structures Using C", "Software Engineering", "Business Mathematics", "Java Programming", "Web Technologies", "Computer Networking", "Software Testing"]}],
    skills: {groups: [{title: "At Amazon", items: ["SQL", "Python", "BI reporting", "Report automation", "Data integrity checks", "Root-cause analysis", "Working with stakeholders"]}, {title: "In my MSc", items: ["Statistics and optimisation", "Data mining, machine learning", "Deep learning, generative AI", "Business intelligence", "Data visualisation", "Scalable data systems", "Data governance and ethics"]}, {title: "In my projects", items: ["Power BI and DAX", "PySpark and Databricks", "Bayesian modelling", "Customer segmentation", "ROI and budget modelling", "Streamlit dashboards", "Data quality checks"]}], languages: "English and Hindi (fluent), Marathi (native), German (A1)"},
    contact: { email: 'puntambekartushar@gmail.com', phone: '+353 89 200 7600', linkedin: 'https://www.linkedin.com/in/tushar-puntambekar-41b312200', github: 'https://github.com/puntambekartushar8899' },
    cv: { name: '', url: '' }
  };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v), copy = v => JSON.parse(JSON.stringify(v));
  // saved content on top of the original; anything missing or of the wrong kind keeps the original
  const merge = (a, b) => { if (b === undefined || b === null) return copy(a); if (obj(a)) { if (!obj(b)) return copy(a); return Object.fromEntries(Object.keys(a).map(k => [k, merge(a[k], b[k])])); } if (Array.isArray(a)) { if (!Array.isArray(b)) return copy(a); return b.map(x => obj(a[0]) ? merge(Object.fromEntries(Object.keys(a[0]).map(k => [k, Array.isArray(a[0][k]) ? [] : ''])), x) : String(x)); } return typeof b === typeof a ? b : a; };
  const https = u => /^https:\/\/[^\s"'<>]+$/.test(u) ? u : null;
  const preview = window !== window.parent && (window.PREVIEW_INLINE || location.search === '?preview');

  const put = (n, text, path) => { if (!n) return; n.textContent = text; tag(n, path); };
  const tag = (n, path) => { if (preview && n) n.dataset.p = path; };
  const link = (n, url, path) => { const u = https(url); if (u) n.href = u; else n.remove(); tag(n, path); };
  // text with line breaks, inside spans only while previewing so each line can be clicked
  const lines = (n, parts) => { n.replaceChildren(); parts.filter(p => p[0]).forEach(([t, path, bold], i) => { if (i) n.append(document.createElement('br')); if (bold || preview) { const s = document.createElement(bold ? 'b' : 'span'); put(s, t, path); n.append(s); } else n.append(t); }); };
  const repeat = (box, list, fill) => { const base = box.children[0].cloneNode(true); while (box.children.length > list.length) box.lastElementChild.remove(); while (box.children.length < list.length) box.append(base.cloneNode(true)); list.forEach((v, i) => fill(box.children[i], v, i)); };
  const items = (ul, list, path) => { ul.replaceChildren(...list.map((t, i) => { if (!t.trim()) return null; const li = document.createElement('li'); put(li, t, `${path}.${i}`); return li; }).filter(Boolean)); };

  // each takes the slide's own markup and fills in the words
  const build = {
    experience(w, c) {
      const co = w.querySelector('.co'), [r1, ...r2] = c.role.split('\n'), h = w.querySelector('h3'); put(co, c.company, 'experience.company'); if (c.company.length > 7) co.style.setProperty('--fit', 7 / c.company.length);
      h.replaceChildren(r1, ...(r2.length ? [document.createElement('br'), r2.join(' ')] : [])); tag(h, 'experience.role');
      lines(w.querySelector('.job .soft'), [[c.team, 'experience.team'], [c.dates, 'experience.dates']]);
      w.querySelectorAll('.work li').forEach((li, i) => { const x = c.work[i]; if (!x) return; put(li.querySelector('b'), x.title, `experience.work.${i}.title`); put(li.querySelector('span'), x.text, `experience.work.${i}.text`); });
    },
    projects(w, c, version) {
      if (version === 'simple') {
        const make = (t, cls) => { const n = document.createElement(t); if (cls) n.className = cls; return n; }, rec = make('div', 'rec'); w.querySelector('.cards').replaceWith(rec);
        c.simple.forEach((p, i) => { const row = make('article', 'row'), lab = make('div', 'lab'), res = make('div', 'res'), at = `projects.simple.${i}.`, k = make('p', 'k'), s = make('p', 'soft'), h = make('h3'), t = make('p'); put(k, p.name, at + 'name'); put(s, p.tools, at + 'tools'); put(h, p.title, at + 'title'); put(t, p.text, at + 'text'); lab.append(k, s); if (https(p.link)) { const a = make('a', 'go'); a.textContent = 'See it on GitHub'; a.setAttribute('aria-label', `See it on GitHub: ${p.name}`); link(a, p.link, at + 'link'); lab.append(a); } res.append(h, t); row.append(lab, res); rec.append(row); });
        return;
      }
      w.querySelectorAll('.card').forEach((n, i) => { const p = c.pictures[i], at = `projects.pictures.${i}.`; if (!p) return; put(n.querySelector('h3'), p.title, at + 'title'); const [t, tl] = n.querySelectorAll('p'); put(t, p.text, at + 'text'); put(tl, p.tools, at + 'tools'); link(n.querySelector('a'), p.link, at + 'link'); });
    },
    education(w, c) {
      const box = w.querySelector('.edu'), rows = [...box.children], first = rows[0], other = rows[1];
      box.replaceChildren(...c.map((d, i) => { const n = (i ? other : first).cloneNode(true), at = `education.${i}.`; put(n.querySelector('h3,h4'), d.degree, at + 'degree'); const g = n.querySelector('.gr'); if (d.grade) put(g, d.grade.replace(/CGPA (?=\d)/, 'CGPA\u00a0'), at + 'grade'); else g.remove(); lines(n.querySelector('.pl'), [[d.school, at + 'school', 1], [d.where, at + 'where'], [d.extra, at + 'extra']]); const ul = n.querySelector('ul'); if (d.subjects.some(Boolean)) items(ul, d.subjects, at + 'subjects'); else ul.remove(); return n; }));
    },
    skills(w, c) {
      repeat(w.querySelector('.cols'), c.groups, (n, g, i) => { put(n.querySelector('h3'), g.title, `skills.groups.${i}.title`); items(n.querySelector('ul'), g.items, `skills.groups.${i}.items`); });
      const p = w.querySelector('.lang'); if (c.languages) { p.lastChild.textContent = ' ' + c.languages; tag(p, 'skills.languages'); } else p.remove();
    }
  };
  // the intro, the footer and the contact popup sit directly on the page
  let spots = null;
  const page = c => {
    const all = s => [...document.querySelectorAll(s)];
    spots = spots || { mail: all('a[href^="mailto:"]'), tel: all('a[href^="tel:"]'), li: all('a[href*="linkedin.com"]'), gh: all('.tx a[aria-label=GitHub],.foot a[aria-label=GitHub]'), cv: document.getElementById('cv').getAttribute('href') };
    put(document.querySelector('.tx .role'), c.intro.role, 'intro.role'); put(document.querySelector('.tx .say'), c.intro.say, 'intro.say');
    all('.tx .frow').forEach((r, i) => { const f = c.intro.facts[i], at = `intro.facts.${i}.`; if (!f) return; put(r.querySelector('.k'), f.label, at + 'label'); put(r.querySelector('b'), f.main, at + 'main'); let s = r.querySelector('small'); if (f.small) { if (!s) r.lastElementChild.append(s = document.createElement('small')); put(s, f.small, at + 'small'); } else s?.remove(); });
    const say = (a, t) => { const n = [...a.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()); if (n) n.textContent = t; };
    if (/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(c.contact.email)) spots.mail.forEach(a => { a.href = 'mailto:' + c.contact.email; say(a, c.contact.email); tag(a, 'contact.email'); });
    spots.tel.forEach(a => { a.hidden = !c.contact.phone; a.href = 'tel:' + c.contact.phone.replace(/[^+\d]/g, ''); say(a, c.contact.phone); tag(a, 'contact.phone'); });
    for (const [k, l] of [['linkedin', spots.li], ['github', spots.gh]]) l.forEach(a => { const u = https(c.contact[k]); a.hidden = !u; if (u) a.href = u; tag(a, 'contact.' + k); });
    // a new CV is only taken from this site's own file store
    const own = (window.CONFIG?.supabaseUrl || '-') + '/storage/v1/object/public/site/', cv = document.getElementById('cv'); cv.href = c.cv.url.startsWith(own) ? c.cv.url + '?download=Tushar-Puntambekar-Data-Analyst-CV.pdf' : spots.cv;
  };
  return { defaults, merge, copy, https, preview, build, page };
})();
