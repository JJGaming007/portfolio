/* Visitor analytics.
   1. Vercel Web Analytics: visitors, page views, referrers, countries, devices, browsers, plus the custom events below.
      Turn it on once: Vercel dashboard → jibin-jose-portfolio → Analytics → Enable.
   2. Microsoft Clarity (optional, free): session recordings, heatmaps, scroll maps, rage clicks.
      Create a project at https://clarity.microsoft.com, then paste its project ID below. Empty = Clarity off. */
(() => {
  const CLARITY_ID = 'zpvkxhnkjk';

  const host = location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || location.protocol === 'file:') return;

  // Vercel Web Analytics (first-party script served by Vercel at /_vercel/insights)
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  const load = src => { const s = document.createElement('script'); s.src = src; s.defer = true; document.head.appendChild(s); };
  load('/_vercel/insights/script.js');

  // Microsoft Clarity
  if (CLARITY_ID) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    load('https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY_ID));
  }

  const track = (name, data) => {
    try { window.va('event', data ? { name, data } : { name }); } catch (_) {}
    if (CLARITY_ID) try { window.clarity('event', name); } catch (_) {}
  };
  window.track = track;

  const clip = s => (s || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const sectionOf = el => el.closest('section[id]')?.id || (el.closest('.nav') ? 'nav' : el.closest('footer') ? 'footer' : el.closest('.modal') ? 'modal' : 'page');

  // Clicks: resume, certificates, trailers, outbound links, email copy, localization tool
  document.addEventListener('click', e => {
    const el = e.target.closest('a, button, [data-yt]');
    if (!el) return;
    const where = sectionOf(el);

    if (el.matches('a[href$=".pdf"]')) {
      const file = el.getAttribute('href').split('/').pop();
      return track(/resume/i.test(file) ? 'Resume download' : 'Certificate PDF', { file, where });
    }
    if (el.dataset.img) return track('Certificate viewed', { title: clip(el.dataset.title) });
    if (el.dataset.yt) return track('Trailer played', { title: clip(el.dataset.title), where });
    if (el.id === 'copyMail') return track('Email clicked');
    if (el.closest('#lDrop')) {
      const label = el.id === 'lFixAll' ? 'Fix safe issues' : el.id === 'lRevert' ? 'Revert' : el.id === 'lReport' ? 'Export CSV'
        : el.dataset.fix !== undefined ? 'Single fix' : el.dataset.l ? 'Language tab' : null;
      if (label) track('L10n tool', { action: label });
      return;
    }
    if (el.tagName === 'A') {
      const href = el.getAttribute('href') || '';
      if (/^https?:\/\//.test(href) && !href.startsWith(location.origin)) {
        const url = new URL(href);
        return track('Outbound link', { to: url.hostname + url.pathname.replace(/\/$/, ''), label: clip(el.textContent), where });
      }
      if (href.startsWith('#')) return track('Nav click', { to: href, where });
    }
  }, true);

  // Localization tool: a visitor's own file opened or dropped
  document.addEventListener('change', e => { if (e.target.id === 'lFile' && e.target.files?.length) track('L10n tool', { action: 'Open file' }); });
  document.addEventListener('drop', e => { if (e.target.closest?.('#lDrop')) track('L10n tool', { action: 'Drop file' }); });

  // Which sections people actually reach (once each per visit)
  const seen = new Set();
  const io = 'IntersectionObserver' in window && new IntersectionObserver(entries => entries.forEach(en => {
    const id = en.target.id;
    if (en.isIntersecting && !seen.has(id)) { seen.add(id); track('Section viewed', { section: id }); io.unobserve(en.target); }
  }), { rootMargin: '-45% 0px -45% 0px' });
  const watch = () => document.querySelectorAll('main section[id]').forEach(s => io && io.observe(s));
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', watch) : watch();

  // Scroll depth milestones
  const marks = [25, 50, 75, 100], hit = new Set();
  addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max <= 0) return;
    const pct = (scrollY / max) * 100;
    for (const m of marks) if (pct >= m - 1 && !hit.has(m)) { hit.add(m); track('Scroll depth', { percent: m }); }
  }, { passive: true });

  // Time spent, sent once when the visitor leaves or hides the tab
  const start = Date.now(); let sent = false;
  const bucket = s => s < 10 ? '<10s' : s < 30 ? '10-30s' : s < 60 ? '30-60s' : s < 180 ? '1-3m' : s < 600 ? '3-10m' : '10m+';
  addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden' || sent) return;
    sent = true; track('Time on page', { duration: bucket((Date.now() - start) / 1000) });
  });
})();
