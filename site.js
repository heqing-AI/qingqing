'use strict';
(() => {
  document.documentElement.classList.add('js');
  const byId = id => document.getElementById(id);
  const menu = byId('menuBtn'), nav = byId('nav');
  function closeMenu() {
    nav.dataset.open = 'false'; menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', '打开导航');
  }
  menu.hidden = false;
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    nav.dataset.open = String(open); menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  });
  const links = [...nav.querySelectorAll('a')];
  const sections = [...document.querySelectorAll('main section[id]')];
  function indicateSection() {
    const current = sections.filter(section => section.getBoundingClientRect().top < innerHeight * .35).pop();
    for (const link of links) {
      if (current && link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', indicateSection, { passive: true });
  window.addEventListener('resize', indicateSection);
  indicateSection();
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && menu.getAttribute('aria-expanded') === 'true') closeMenu();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
  const steps = [...document.querySelectorAll('[data-demo]')], next = byId('demoNext');
  let step = 0;
  function showStep(index) {
    step = index;
    steps.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === step));
      byId(button.getAttribute('aria-controls')).hidden = i !== step;
    });
    next.textContent = ['核对文字 →', '查看反馈 →', '回看原稿'][step];
  }
  steps.forEach((button, i) => button.addEventListener('click', () => showStep(i)));
  next.addEventListener('click', () => showStep((step + 1) % steps.length));
  showStep(0);
  next.hidden = false;

  const tip = byId('cloudTip');
  const tips = ['错题先别看答案，试着说出卡在哪一步。', '读材料时，先圈出问题里的动词。', '看到增长率，先找清楚基期的数。', '休息一下，看看窗外的云。'];
  let tipIndex = 0, timer;
  byId('cloudButton').addEventListener('click', () => {
    clearTimeout(timer);
    tip.hidden = false;
    tip.textContent = tips[tipIndex++ % tips.length];
    timer = setTimeout(() => { tip.hidden = true; }, 5200);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') tip.hidden = true; });

  const featureIds = new Set(['practice', 'essay', 'ocr', 'review', 'sync', 'ai']);
  const isText = (s, max, empty = false) => typeof s === 'string' && s.length <= max && (empty || !!s.trim());
  function valid(site) {
    return site && isText(site.title, 70) && isText(site.description, 320) && isText(site.notice, 180, true) &&
      isText(site.statusTitle, 80) && isText(site.statusDescription, 500) && isText(site.contactEmail, 254, true) &&
      Array.isArray(site.features) && site.features.length > 0 && site.features.length <= 6 &&
      site.features.every(f => f && featureIds.has(f.id) && isText(f.title, 32) && isText(f.description, 180)) &&
      Array.isArray(site.updates) && site.updates.length <= 10 && site.updates.every(u => u && /^\d{4}-\d{2}-\d{2}$/.test(u.date) && isText(u.title, 80) && isText(u.description, 280)) &&
      Array.isArray(site.faqs) && site.faqs.length > 0 && site.faqs.length <= 8 && site.faqs.every(f => f && isText(f.question, 100) && isText(f.answer, 500));
  }
  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function render(site, publishedAt) {
    const heading = byId('heroTitle');
    const rows = site.title.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    heading.classList.toggle('long', rows.length > 2 || rows.some(line => Array.from(line).length > 6));
    heading.replaceChildren(...rows.map(line => node('span', line)));
    byId('heroDescription').textContent = site.description;
    byId('siteNotice').textContent = site.notice; byId('siteNotice').hidden = !site.notice.trim();
    byId('statusTitle').textContent = site.statusTitle;
    byId('statusDescription').textContent = site.statusDescription;
    byId('featureList').replaceChildren(...site.features.map(f => {
      const article = node('article', undefined, 'feature');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use'); use.setAttribute('href', '#icon-' + f.id); svg.append(use);
      const copy = node('div'); copy.append(node('h3', f.title), node('p', f.description)); article.append(svg, copy); return article;
    }));
    byId('updateList').replaceChildren(...site.updates.map(update => {
      const item = node('li'), time = node('time', update.date.replaceAll('-', '.')); time.dateTime = update.date;
      const copy = node('div'); copy.append(node('h4', update.title), node('p', update.description)); item.append(time, copy); return item;
    }));
    if (!site.updates.length) byId('updateList').append(node('li', '后续进展将在这里更新。'));
    const faqList = byId('faqList'), available = [...faqList.children];
    const focused = document.activeElement;
    const questions = site.faqs.map(f => {
      const index = available.findIndex(el => el.querySelector('summary')?.textContent === f.question);
      const details = index >= 0 ? available.splice(index, 1)[0] : node('details');
      if (!details.children.length) details.append(node('summary', f.question), node('p', f.answer));
      else if (details.querySelector('p').textContent !== f.answer) details.querySelector('p').textContent = f.answer;
      return details;
    });
    available.forEach(el => el.remove());
    questions.forEach((details, index) => {
      if (faqList.children[index] !== details) faqList.insertBefore(details, faqList.children[index] || null);
    });
    if (faqList.contains(focused) && document.activeElement !== focused) focused.focus({ preventScroll: true });
    const email = site.contactEmail.trim(), contact = byId('contactLink');
    if (email && /^[^\s@<>]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(email)) { contact.href = 'mailto:' + email; contact.hidden = false; }
    const date = new Date(publishedAt);
    if (publishedAt > 0 && Number.isFinite(date.getTime())) {
      byId('publishedDate').textContent = '内容更新于 ' + date.toLocaleDateString('zh-CN'); byId('publishedDate').hidden = false;
    }
  }
  async function loadPublishedContent() {
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch('https://api.qingyunzhikao.dpdns.org/api/site', { credentials: 'omit', cache: 'no-store', signal: controller.signal });
      if (!response.ok) return;
      const data = await response.json();
      if (data.ok === true && valid(data.site)) render(data.site, data.publishedAt);
    } catch { /* The complete static page remains available if published content cannot be loaded. */ }
    finally { clearTimeout(timeout); }
  }
  loadPublishedContent();
})();
