/* The register interest pop-up for the Early Years House.
   Replies go to a Google Sheet, through the script described in the README. Only curiouskind.org sends them: a preview sends nothing. */
(() => {
  const REPLIES = 'https://script.google.com/macros/s/AKfycbz4BDTWtXl_QrwyncbkBoJKzFL4j1OpjwHngi-bk0F6ZfvzetyJShcmF1IiBFvWjd0TNA/exec';
  const MAIL = 'praew@curiouskind.org', live = /(^|\.)curiouskind\.org$/.test(location.hostname);
  const box = document.getElementById('register'), form = box.querySelector('form'), done = box.querySelector('.done'), say = form.querySelector('.say'), send = form.querySelector('.send');
  const f = form.elements, now = new Date();

  for (let y = now.getFullYear(); y >= now.getFullYear() - 5; y--) f.year.add(new Option(y, y));

  /* a real day, and not in the future */
  function checkDate() {
    const [d, m, y] = [f.day, f.month, f.year].map(s => +s.value), t = new Date(y, m - 1, d);
    f.day.setCustomValidity(d && m && y && (t.getMonth() !== m - 1 || t > now) ? 'Please check this date.' : '');
  }
  for (const s of [f.day, f.month, f.year]) s.addEventListener('change', checkDate);

  function open() { form.hidden = false; done.hidden = true; say.textContent = ''; if (!box.open) box.showModal(); box.scrollTop = 0; if (matchMedia('(pointer:fine)').matches) f.first.focus(); }
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-register]')) return;
    e.preventDefault(); e.stopPropagation(); open();
  }, true);
  box.querySelectorAll('.shut').forEach(b => b.onclick = () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => e.stopPropagation());

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (f.website.value) return box.close(); /* only a robot fills in the hidden box */
    const two = n => String(n).padStart(2, '0');
    const v = { first: f.first.value.trim(), last: f.last.value.trim(), email: f.email.value.trim(), born: `${f.year.value}-${two(f.month.value)}-${two(f.day.value)}`, programme: f.programme.value };
    const title = `Thank you, ${v.first}.`, words = 'We’ve received your details and will be in touch with news about the House.'; let note = '';
    if (live) {
      send.disabled = true; say.textContent = 'Sending…';
      try { const r = await fetch(REPLIES, { method: 'POST', body: new URLSearchParams(v) }); if (!(await r.json()).ok) throw 0; }
      catch { say.textContent = `That didn’t go through. Please try again, or write to ${MAIL}.`; return; }
      finally { send.disabled = false; }
    } else note = 'Preview only: nothing was sent or saved.';
    const [p, small] = done.querySelectorAll('p'); done.querySelector('h2').textContent = title; p.textContent = words; small.textContent = note; small.hidden = !note;
    form.hidden = true; done.hidden = false; form.reset(); done.querySelector('button').focus();
  });
})();
