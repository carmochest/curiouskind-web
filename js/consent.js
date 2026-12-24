/* Ad pixels, and the question that comes before them.
   Paste an ID below to switch a pixel on. Nothing from Meta, Google or TikTok loads until a visitor presses Accept.
   On curiouskind.org the question appears only once there is at least one ID; anywhere else (a preview) it always appears. */
(() => {
  const PIXELS = {
    meta: '',   /* Meta Pixel ID, e.g. 123456789012345 */
    google: '', /* Google tag ID, e.g. AW-123456789 or G-ABC123 */
    tiktok: ''  /* TikTok Pixel ID */
  };
  const KEY = 'ck-ads', MONTHS = 6; /* ask again after this long */
  const box = document.getElementById('consent'), on = Object.values(PIXELS).some(Boolean), live = /(^|\.)curiouskind\.org$/.test(location.hostname);
  let answer = null, loaded = false;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Date.now() - s.at < MONTHS * 2.63e9) answer = s.say; } catch { /* no storage: ask each visit */ }

  function script(src) { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); }
  function load() {
    if (loaded || !on) return; loaded = true;
    if (PIXELS.meta) {
      const f = window.fbq = window._fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      script('https://connect.facebook.net/en_US/fbevents.js'); f('init', PIXELS.meta); f('track', 'PageView');
    }
    if (PIXELS.google) {
      window.dataLayer = window.dataLayer || []; const gtag = window.gtag = function () { dataLayer.push(arguments); };
      gtag('consent', 'default', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
      gtag('js', new Date()); gtag('config', PIXELS.google); script('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(PIXELS.google));
    }
    if (PIXELS.tiktok) {
      const t = window.ttq = window.ttq || []; window.TiktokAnalyticsObject = 'ttq';
      for (const m of ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']) t[m] = (...a) => t.push([m, ...a]);
      const url = 'https://analytics.tiktok.com/i18n/pixel/events.js'; t._i = { [PIXELS.tiktok]: Object.assign([], { _u: url }) }; t._t = { [PIXELS.tiktok]: +new Date() }; t._o = { [PIXELS.tiktok]: {} };
      script(`${url}?sdkid=${encodeURIComponent(PIXELS.tiktok)}&lib=ttq`); t.page();
    }
  }
  /* changing to Reject after Accept: clear what the pixels left and start the page clean */
  function forget() {
    const host = location.hostname.replace(/^www\./, '');
    for (const c of document.cookie.split(';')) { const n = c.split('=')[0].trim(); if (/^(_fbp|_fbc|_ga|_gcl|_gid|_ttp|_tt_)/.test(n)) for (const d of ['', `;domain=${host}`, `;domain=.${host}`]) document.cookie = `${n}=;max-age=0;path=/${d}`; }
    if (loaded) location.reload();
  }
  function say(what) {
    answer = what; box.hidden = true;
    try { localStorage.setItem(KEY, JSON.stringify({ say: what, at: Date.now() })); } catch { /* fine */ }
    what === 'yes' ? load() : forget();
  }
  box.querySelector('#yes').onclick = () => say('yes');
  box.querySelector('#no').onclick = () => say('no');
  if (answer === 'yes') load(); else if (!answer && (on || !live)) setTimeout(() => box.hidden = false, 1200);

  /* privacy and terms open over the canvas; they are also pages of their own */
  const sheet = document.getElementById('paper'), text = sheet.querySelector('.paper'), roll = sheet.querySelector('.scroll');
  document.addEventListener('click', async e => {
    const a = e.target.closest?.('a[href$="privacy.html"],a[href$="terms.html"],[data-cookies]'); if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    if (a.matches('[data-cookies]')) { if (sheet.open) sheet.close(); box.hidden = false; box.querySelector('#no').focus(); return; }
    try {
      const r = await fetch(a.getAttribute('href')); if (!r.ok) throw 0;
      text.replaceChildren(...new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main').childNodes);
      if (!sheet.open) sheet.showModal(); roll.scrollTop = 0; roll.focus({ preventScroll: true });
    } catch { location.href = a.href; }
  }, true);
  sheet.querySelector('button').onclick = () => sheet.close();
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  for (const el of [sheet, box]) el.addEventListener('keydown', e => e.stopPropagation());

  /* the year keeps itself up to date */
  document.querySelectorAll('.year').forEach(y => y.textContent = new Date().getFullYear());
})();
