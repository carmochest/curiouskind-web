/* The marks in the SPARK and Today We Read logos move: SPARK's four sparks take turns to draw themselves, and the butterfly flaps.
   The lettering stays a sharp still picture. Only the mark is a small canvas on top of it, so nothing else is redrawn.
   To go back to the still logos, change MOVING to false. Without this script, or for anyone who asks for less motion, they are still too. */
const MOVING = true;
(async () => {
  if (!MOVING || !window.MARKS || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
  await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }));
  const { spark, butterfly } = MARKS, clamp = v => Math.min(1, Math.max(0, v)), soft = t => t * t * t * (t * (t * 6 - 15) + 10), out = t => 1 - (1 - t) ** 3;

  /* ---- SPARK: a pen draws the spark, it stays a while, the pen takes it back, and the next one comes ---- */
  for (const m of spark) m.shape = new Path2D(m.art);
  const LOOP = 24000, BACK = 900, GAP = 120, DRAW = 1500, SWAP = 4000; /* one long loop, shared with js/raisin.js, in which one logo moves at a time */
  const drawSpark = (g, t) => { /* it starts with the first spark complete, like the still logo */
    const k = t % LOOP - SWAP, round = Math.floor(t / LOOP), m = spark[(round + (k >= BACK ? 1 : 0)) % spark.length];
    const p = k < 0 ? 1 : k < BACK ? 1 - k / BACK : clamp((k - BACK - GAP) / DRAW); if (p <= 0) return;
    g.translate(m.x, m.y); g.scale(m.s, m.s); g.translate(-m.from[0], -m.from[1]); g.fillStyle = m.color;
    if (p < 1) {
      const s = m.spine; g.lineWidth = s.width; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#000';
      if (s.type === 'rays') {
        g.beginPath(); g.arc(s.cx, s.cy, s.width * .45 * clamp(p * 6), 0, 7); g.fill();
        s.rays.forEach(([a, b, c, d], i) => { const q = out(clamp((p - i / s.rays.length * .35) / .65)); if (!q) return; g.beginPath(); g.moveTo(a, b); g.lineTo(a + (c - a) * q, b + (d - b) * q); g.stroke(); });
      } else {
        let left = s.points.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - s.points[i][0], q[1] - s.points[i][1]), 0) * soft(p); g.beginPath(); g.moveTo(...s.points[0]);
        for (let i = 1; i < s.points.length && left > 0; i++) { const [a, b] = s.points[i - 1], [c, d] = s.points[i], n = Math.hypot(c - a, d - b), q = Math.min(1, left / n); g.lineTo(a + (c - a) * q, b + (d - b) * q); left -= n; }
        g.stroke();
      }
      g.globalCompositeOperation = 'source-in'; g.fill(m.shape); g.globalCompositeOperation = 'source-over'; /* the spark shows only where the pen has been */
      g.globalAlpha = clamp((p - .78) / .22); g.fill(m.shape); g.globalAlpha = 1;
    } else g.fill(m.shape);
  };
  const sparkRests = t => { const k = t % LOOP - SWAP; return k < 0 || k > BACK + GAP + DRAW; };

  /* ---- Today We Read: the butterfly rests, then opens and closes its wings once, softly ---- */
  const fold = t => { const u = (t % LOOP - 9500) / 2200; return u > 0 && u < 1 ? (.5 - .5 * Math.cos(u * 2 * Math.PI)) * .42 : 0; };
  const drawButterfly = (g, t) => {
    const f = fold(t), trace = ({ a, b }) => { for (let i = 0; i < a.length; i += 2) { const x = a[i] + (b[i] - a[i]) * f, y = a[i + 1] + (b[i + 1] - a[i + 1]) * f; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
    const fill = (list, color) => { g.fillStyle = color; for (const q of list) { g.beginPath(); trace(q); g.fill(); } };
    g.translate(AT[0], AT[1]); g.scale(AT[2], AT[2]);
    fill(butterfly.fan.slice(0, 1), '#935577'); g.globalCompositeOperation = 'destination-out'; fill(butterfly.fan.slice(1), '#000'); g.globalCompositeOperation = 'source-over';
    fill(butterfly.ant, '#935577'); g.strokeStyle = '#935577'; g.lineWidth = 30; g.lineJoin = 'round'; g.fillStyle = '#ffd469';
    for (const q of butterfly.covers) { g.beginPath(); trace(q); g.fill(); g.stroke(); }
    fill(butterfly.face, '#935577');
  };
  const AT = [315.66, 134.9, .1617]; /* where the butterfly sits in the logo, and its size */

  /* ---- both ---- */
  const add = async (id, words, all, part, draw, rests) => {
    const name = document.getElementById(id), img = name.querySelector('img'), still = new Image(); still.src = words; await still.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d'), [X, Y, W, H] = part; c.className = 'moving-mark'; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `left:${(X - all[0]) / all[2] * 100}%;top:${(Y - all[1]) / all[3] * 100}%;width:${W / all[2] * 100}%;height:${H / all[3] * 100}%`;
    const sheet = name.closest('.sheet'), region = name.closest('.region'), project = name.closest('article');
    let time = logoClock(), on = false, resting = false, checked = 0;
    const paint = () => { g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); g.clearRect(0, 0, W, H); g.translate(-X, -Y); g.save(); draw(g, time); g.restore(); };
    /* as many dots as the screen shows; from the moment it is pressed, enough for its full size, so that is ready before the view starts to zoom */
    const fit = grow => { const wide = Math.min(1000, Math.ceil(c.getBoundingClientRect().width * devicePixelRatio * grow)); if (!wide || Math.abs(wide - c.width) < 2) return false; c.width = wide; c.height = Math.round(wide * H / W); paint(); return true; };
    let next = 0; const frame = now => {
      if (!on) return; time = logoClock();
      const rest = rests(time); if (!rest || !resting) paint(); resting = rest; /* nothing to redraw while it rests */
      if (now - checked > 500) { checked = now; fit(1); }
      next = requestAnimationFrame(frame);
    };
    const see = () => {
      const seen = sheet.classList.contains('on') && !document.documentElement.classList.contains('flying') && (!region.classList.contains('one') || project.classList.contains('open')); if (seen === on || on === null) return;
      on = seen; resting = false; cancelAnimationFrame(next); if (on) next = requestAnimationFrame(frame);
    };
    name.addEventListener('pointerdown', () => { if (!project.classList.contains('open')) fit(2.6); }); addEventListener('land', () => { if (sheet.classList.contains('on')) fit(1); });
    c.show = t => { on = null; time = t; paint(); }; /* for the tests: stop at one moment */
    c.width = 2; name.append(c); if (!fit(1)) { c.width = 300; c.height = Math.round(300 * H / W); paint(); } img.src = words;
    const watch = new MutationObserver(see); for (const e of [document.documentElement, sheet, region, project]) watch.observe(e, { attributes: true, attributeFilter: ['class'] }); see();
  };
  await add('j2-h', 'assets/logo-spark-words.svg', [203, 518, 1594, 964], [625, 505, 405, 610], drawSpark, sparkRests);
  await add('j3-h', 'assets/logo-today-we-read-words.svg', [262, 173, 430, 620], [366, 170, 222, 250], drawButterfly, t => !fold(t));
})();
