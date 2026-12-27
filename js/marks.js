/* The marks in three project logos move: SPARK's four sparks take turns to draw themselves, the Today We Read butterfly folds its wings,
   and the Curious Kind snailbird walks a few steps and flutters back.
   The lettering stays a sharp still picture. Only the mark is a small canvas on top of it, so nothing else is redrawn.
   To go back to the still logos, change MOVING to false. Without this script, or for anyone who asks for less motion, they are still too. */
const MOVING = true;
(async () => {
  if (!MOVING || !window.MARKS || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
  await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }));
  const { spark, butterfly, snailbird } = MARKS, clamp = v => Math.min(1, Math.max(0, v)), soft = t => t * t * t * (t * (t * 6 - 15) + 10), out = t => 1 - (1 - t) ** 3;

  /* ---- SPARK: a pen draws the spark, it stays a while, the pen takes it back, and the next one comes ---- */
  for (const m of spark) m.shape = new Path2D(m.art);
  const LOOP = 30000, BACK = 900, GAP = 120, DRAW = 1500, SWAP = 4000; /* one long loop, shared with js/raisin.js, in which one logo moves at a time */
  /* the pen follows each line of the spark, far enough to cover all of it. `pace` makes the spark itself grow evenly: the pen hurries where it goes over a part twice */
  const along = (list, v) => { v = clamp(v) * (list.length - 1); const i = Math.min(list.length - 2, v | 0); return list[i] + (list[i + 1] - list[i]) * (v - i); };
  const pen = (g, s, p) => {
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#000';
    s.rays.forEach((line, i) => {
      const n = line.map((q, k) => k ? Math.hypot(q[0] - line[k - 1][0], q[1] - line[k - 1][1]) : 0), lag = s.rays.length > 1 ? .3 : 0;
      let left = n.reduce((a, b) => a + b) * clamp((p - i / s.rays.length * lag) / (1 - lag)); if (left <= 0) return;
      g.lineWidth = s.width * Math.min(1, left / s.width / .8); /* it starts as a point, not as a blot */
      g.beginPath(); g.moveTo(...line[0]);
      for (let k = 1; k < line.length && left > 0; k++) { const [a, b] = line[k - 1], [c, d] = line[k], v = Math.min(1, left / n[k]); g.lineTo(a + (c - a) * v, b + (d - b) * v); left -= n[k]; }
      g.stroke();
    });
  };
  window.sparkPen = pen; /* for source/pace.js */
  const drawSpark = (g, t) => { /* it starts with the first spark complete, like the still logo */
    const k = t % LOOP - SWAP, round = Math.floor(t / LOOP), m = spark[(round + (k >= BACK ? 1 : 0)) % spark.length];
    const p = k < 0 ? 1 : k < BACK ? 1 - k / BACK : clamp((k - BACK - GAP) / DRAW); if (p <= 0) return;
    g.translate(m.x, m.y); g.scale(m.s, m.s); g.translate(-m.from[0], -m.from[1]); g.fillStyle = m.color;
    if (p < 1) {
      pen(g, m.spine, along(m.spine.pace, .4 * p + .6 * p * p * (3 - 2 * p)));
      g.globalCompositeOperation = 'source-in'; g.fill(m.shape); g.globalCompositeOperation = 'source-over'; /* the spark shows only where the pen has been */
    } else g.fill(m.shape);
  };
  const sparkRests = t => { const k = t % LOOP - SWAP; return k < 0 || k > BACK + GAP + DRAW; };

  /* ---- Today We Read: the butterfly rests, then opens and closes its wings once, softly ---- */
  const fold = t => { const u = (t % LOOP - 9500) / 2200; return u > 0 && u < 1 ? (.5 - .5 * Math.cos(u * 2 * Math.PI)) * .42 : 0; };
  const drawButterfly = (g, t) => {
    const f = fold(t), wing = ({ a, b }) => { for (let i = 0; i < a.length; i += 2) { const x = a[i] + (b[i] - a[i]) * f, y = a[i + 1] + (b[i + 1] - a[i + 1]) * f; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
    const fill = (list, color) => { g.fillStyle = color; for (const q of list) { g.beginPath(); wing(q); g.fill(); } };
    g.translate(AT[0], AT[1]); g.scale(AT[2], AT[2]);
    fill(butterfly.fan.slice(0, 1), '#935577'); g.globalCompositeOperation = 'destination-out'; fill(butterfly.fan.slice(1), '#000'); g.globalCompositeOperation = 'source-over';
    fill(butterfly.ant, '#935577'); g.strokeStyle = '#935577'; g.lineWidth = 30; g.lineJoin = 'round'; g.fillStyle = '#ffd469';
    for (const q of butterfly.covers) { g.beginPath(); wing(q); g.fill(); g.stroke(); }
    fill(butterfly.face, '#935577');
  };
  const AT = [315.66, 134.9, .1617]; /* where the butterfly sits in the logo, and its size */

  /* ---- Curious Kind: the snailbird walks a few steps, then flaps its wings and flutters back to its place ---- */
  const START = 22300, STEP = 1100, STEPS = 3, LAG = 340, FLY = STEP * STEPS + LAG + 260, FLIGHT = 2100, FAR = 58, HOP = 15, GROUND = 161;
  const trace = (p, subs) => { for (const s of subs) { s.forEach((r, i) => !i ? p.moveTo(...r) : r.length > 2 ? p.bezierCurveTo(...r) : p.lineTo(...r)); p.closePath(); } return p; };
  const parts = snailbird.map(([color, subs]) => ({ color, subs, path: trace(new Path2D(), subs) })), ink = parts.at(-1);
  /* the drawing has thousands of points; while it moves, only the ones that show are used (within a tenth of a unit), so a slow phone keeps up */
  const slim = q => {
    const line = [q[0]]; let [x, y] = q[0];
    for (const r of q.slice(1)) { if (r.length > 2) for (let i = 1; i <= 6; i++) { const v = i / 6, w = 1 - v; line.push([0, 1].map(j => w * w * w * [x, y][j] + 3 * w * w * v * r[j] + 3 * w * v * v * r[j + 2] + v * v * v * r[j + 4])); } else line.push(r); [x, y] = r.slice(-2); }
    const keep = new Set([0, line.length - 1]), todo = [[0, line.length - 1]];
    while (todo.length) { const [i, j] = todo.pop(), [a, b] = line[i], [c, d] = line[j], n = Math.hypot(c - a, d - b); let far = .07, at = 0; for (let k = i + 1; k < j; k++) { const e = n ? Math.abs((c - a) * (line[k][1] - b) - (d - b) * (line[k][0] - a)) / n : Math.hypot(line[k][0] - a, line[k][1] - b); if (e > far) { far = e; at = k; } } if (at) { keep.add(at); todo.push([i, at], [at, j]); } }
    return line.filter((_, i) => keep.has(i));
  };
  for (const p of parts) { p.lean = p.subs.map(slim); p.quick = trace(new Path2D(), p.lean); await new Promise(r => setTimeout(r)); }
  const bend = (p, at, low) => { for (const s of p.lean) p.now = s.reduce((path, [x, y], i) => { const X = x + at(x), Y = GROUND - (GROUND - y) * low(x); i ? path.lineTo(X, Y) : path.moveTo(X, Y); return path; }, p.now), p.now.closePath(); };
  /* the feathers, back to front, with how far each one swings; in the drawing they are holes in the black line */
  const feathers = [[2, 1.12], [1, 1.06], [3, 1.03], [4, 1], [5, .94]].map(([i, much]) => ({ much, path: trace(new Path2D(), [ink.lean[i]]) })), SHOULDER = [44, 38];
  const neck = new Path2D('M47 30C56 44 63 63 66 84C69 96 82 98 97 104L99 129L102 126.5C105 123 109 119.5 114 116.5L122 119L123 151L60 150L34 100L26 72L27 44L36 29Z'), backline = new Path2D('M48 31C56 44 63 63 66 84C69 96 82 104 96 114'), shell = new Path2D('M97 104C97 112 96.5 119 97.5 124C98.5 129 100 129 102 126.5C105 123 109 119.5 114 116.5');
  const walked = t => { t = Math.max(0, t) / STEP; const n = Math.min(STEPS, Math.floor(t)); return n === STEPS ? 1 : (n + soft(t - n)) / STEPS; };
  const drawSnailbird = (g, t) => {
    const k = t % LOOP - START; g.translate(0, -195.2); g.scale(1.2406, 1.2406);
    const all = which => { for (const p of parts) { g.fillStyle = p.color; g.fill(p[which], p === ink ? 'evenodd' : 'nonzero'); } };
    if (k <= 0 || k >= FLY + FLIGHT) return all('path');
    if (k < FLY) { /* the front goes first and the shell follows, so it grows longer and shorter like a snail */
      const at = x => -FAR * walked(k - LAG * soft(clamp((x + 10) / 175))), low = x => 1 / (1 + (at(x + 6) - at(x - 6)) / 12) ** .7;
      const ats = [], lows = []; for (let x = 0; x <= 268; x++) { ats[x] = at(x); lows[x] = low(x); }
      const read = list => x => { x = Math.min(266.9, Math.max(0, x)); const i = x | 0; return list[i] + (list[i + 1] - list[i]) * (x - i); };
      for (const p of parts) { p.now = new Path2D(); bend(p, read(ats), read(lows)); }
      return all('now');
    }
    const u = (k - FLY) / FLIGHT, beat = u * 4, flap = (.5 - .5 * Math.cos(beat * 2 * Math.PI)) * [.7, 1, .9, .5][Math.min(3, Math.floor(beat))], along = soft(clamp((u - .12) / .72)), up = Math.sin(Math.PI * clamp((u - .1) / .76)) ** 1.5;
    const land = Math.sin(Math.PI * clamp((u - .84) / .16)) * .035;
    g.translate(-FAR * (1 - along), -HOP * up - 1.6 * flap * up); g.translate(130, GROUND); g.rotate(.05 * up); g.scale(1 + land, 1 - land); g.translate(-130, -GROUND);
    all('quick'); if (flap < .002) return;
    const swing = f => { g.translate(...SHOULDER); g.rotate(-.62 * flap * f.much); g.translate(-SHOULDER[0], -SHOULDER[1]); };
    /* the back feather has a bite out of it where the shell lies over it; that fills up as the wing lifts */
    const q = soft(clamp(flap * 4)), m = (a, b) => a + (b - a) * q, tail = new Path2D(`M75 96C82 100 89 104 95 ${m(110, 108)}C${m(95, 99)} ${m(117, 112)} ${m(95.5, 102)} ${m(131.5, 116)} ${m(99.5, 104.5)} ${m(131.5, 119)}C${m(102, 106)} ${m(131, 121)} ${m(106, 107.5)} ${m(124.5, 122.5)} ${m(108.5, 109)} ${m(123.6, 124.5)}C112 127 114.4 135 114.4 139C114 146 106 145 100 141.5C88 134 81 115 75 96Z`);
    g.lineJoin = g.lineCap = 'round'; g.lineWidth = 9.8; g.globalCompositeOperation = 'destination-out'; for (const f of feathers) { g.fill(f.path); g.stroke(f.path); }
    g.globalCompositeOperation = 'destination-over'; g.lineWidth = 4.2; g.strokeStyle = '#060606'; g.stroke(shell); g.stroke(backline); g.fillStyle = '#f499bd'; g.fill(neck); g.globalCompositeOperation = 'source-over';
    for (const f of feathers) { g.save(); swing(f); g.lineWidth = 8.2; g.strokeStyle = '#060606'; g.stroke(f === feathers[0] ? tail : f.path); g.restore(); }
    for (const f of feathers) { g.save(); swing(f); g.fillStyle = '#f172a8'; g.fill(f === feathers[0] ? tail : f.path); g.restore(); }
  };

  /* ---- all three ---- */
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
  await add('j1-h', 'assets/logo-curious-kind-words.svg', [-6, -201.2, 1514.4, 219.2], [-90, -250, 440, 275], drawSnailbird, t => { const k = t % LOOP - START; return k <= 0 || k >= FLY + FLIGHT; });
  await add('j2-h', 'assets/logo-spark-words.svg', [203, 518, 1594, 964], [625, 505, 405, 610], drawSpark, sparkRests);
  await add('j3-h', 'assets/logo-today-we-read-words.svg', [262, 173, 430, 620], [366, 170, 222, 250], drawButterfly, t => !fold(t));
})();
