import { initChirp, initSky, initSleep, initPso, initFre } from './viz.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

initChirp($('.gw__canvas'));
initSky($('.sky__canvas'), $('[data-sky-list]'));
initSleep($('.sleep__canvas'), $('#sleep-h'), $('[data-sleep-out]'));
initPso($('.pso__canvas'));
initFre($('.fre__canvas'), $('#fre-year'), $('[data-fre-out]'), $('[data-fre-play]'));

/* nav: scrolled state, current section */
const nav = $('[data-nav]');
const onScroll = () => {
  nav.classList.toggle('is-scrolled', scrollY > 24);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const navLinks = $$('.spine__links a');
const sectionObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    navLinks.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${e.target.id}`)));
  }
}, { rootMargin: '-45% 0px -50% 0px' });
['record', 'work', 'skills', 'contact'].forEach((id) => sectionObserver.observe(document.getElementById(id)));

/* scroll reveals */
const revealObserver = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); revealObserver.unobserve(e.target); }
}, { rootMargin: '0px 0px -12% 0px' });
$$('.ex').forEach((el) => revealObserver.observe(el));

/* panel index: the exhibit in view opens its panel */
const panels = new Map($$('.panels li').map((li) => [li.querySelector('a').hash.slice(1), li]));
const panelObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    panels.forEach((li, id) => li.classList.toggle('is-current', id === e.target.id));
  }
}, { rootMargin: '-40% 0px -55% 0px' });
$$('.ex').forEach((el) => panelObserver.observe(el));

/* role filter */
const filterButtons = $$('.filter button');
const status = $('[data-filter-status]');
const items = $$('article[data-roles]');
const roleName = { ds: 'Data Scientist', da: 'Data Analyst', mle: 'ML Engineer' };
filterButtons.forEach((btn) => btn.addEventListener('click', () => {
  const role = btn.dataset.role;
  filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  let shown = 0;
  for (const el of items) {
    const match = role === 'all' || el.dataset.roles.split(' ').includes(role);
    el.hidden = !match;
    if (match) { shown++; el.classList.add('is-in'); }
  }
  panels.forEach((li) => li.classList.toggle('is-dim', role !== 'all' && !li.dataset.panel.split(' ').includes(role)));
  status.textContent = role === 'all' ? '' : `${shown} of ${items.length} items relevant to ${roleName[role]}`;
}));

/* tabs (pipeline stages): click + arrow keys */
for (const group of $$('[data-tabs]')) {
  const tabs = $$('[role="tab"]', group);
  const select = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const next = tabs[(i + d + tabs.length) % tabs.length];
      select(next); next.focus();
    });
  });
}
