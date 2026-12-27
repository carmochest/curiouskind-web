/* The raisin in the Raisin Children Books logo sits down, a page of its book turns, and it stands up again, over and over.
   Body, legs, foot and pages are separate drawings that only slide, turn and stretch, so the browser moves them by itself, in step
   with the screen. The movement comes from springs worked out once at the start. Without this script, or for anyone who asks
   for less motion, the logo stays as it was drawn, standing. */
(async () => {
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true })); await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 })); /* after everything else is ready */
  const name = document.querySelector('#j4-h'), img = name?.querySelector('img'); if (!img || matchMedia('(prefers-reduced-motion:reduce)').matches || !Element.prototype.animate) return;
  const X = 284, Y = 246, WIDE = 196, TALL = 184, INK = '#88470b'; /* the part of the logo with the raisin and the book, in the logo's own measurements */
  const BODY = 'M 334.95 385 C 346.47 377.1 352.52 360.78 348.95 346.83 C 347.26 340.24 344.49 321.82 332.7 319.67 C 331.2 319.39 329.73 319.01 328.31 318.46 C 323.82 316.7 318.31 317.57 313.73 318.77 C 301.94 321.83 297.82 336.46 294.99 346.87 C 290.64 362.87 295.53 384.27 312.85 388.88 C 317.6 390.2 322.6 390.2 327.48 388.62 C 330.1 387.8 332.6 386.6 334.95 385 Z M 332.14 357.54 C 331.16 357.74 329.98 357.88 329.09 357.88 C 323.54 357.88 320.29 354.9 318.61 351.53 C 318.12 350.54 317.79 349.39 318.78 348.9 C 319.77 348.41 321.11 349.2 321.72 350.12 C 322.38 351.11 324.95 355.46 331.23 354.22 C 334.57 353.56 337.39 350.93 338.07 347.29 C 338.27 346.2 339.07 345.33 340.16 345.54 C 341.24 345.74 341.43 346.79 341.23 347.87 C 340.25 353.14 337.09 356.57 332.14 357.54 Z M 322.99 334.79 C 324.06 334.54 324.86 335.48 325.07 336.57 L 325.27 338.61 C 325.48 339.69 325.04 340.55 323.95 340.76 C 323.83 340.78 323.7 340.79 323.57 340.79 C 322.63 340.79 322.09 340.17 321.91 339.21 L 321.7 337.17 C 321.49 336.39 321.91 335.04 322.99 334.79 Z M 333.02 334.23 C 334.12 334.14 334.75 334.91 334.85 336.01 L 335.12 337.88 C 335.22 338.98 334.65 339.76 333.55 339.86 C 333.48 339.87 333.42 339.88 333.36 339.88 C 332.34 339.88 331.78 338.91 331.69 337.88 L 331.52 336.23 C 331.42 335.12 331.91 334.34 333.02 334.23 Z';
  const LEG = { l: 'M326.95 380.51C316.4 390 316.6 398 316.7 414.3', r: 'M334.85 376.45C331.6 388 332 396 332.3 404.9' }, FOOT = { l: 'M316.7 414.3C320 414.8 324 414.8 328.3 414.3', r: 'M332.3 404.9C336 405.2 340 405.3 344 404.8' };
  const HIP = { l: [326.95, 380.51], r: [334.85, 376.45] }, ANKLE = [316.7, 414.3], SEAT = [321, 389];

  /* ---- the movement ---- */
  const LOOP = 30000, HZ = 60, n = LOOP / 1000 * HZ; /* a long, calm loop, shared with js/marks.js: the sparks move at 4 s, the butterfly at 9.5 s, the raisin from 13.5 s and the snailbird from 22.3 s */
  /* each part follows its targets like a weight on a spring: [when in ms, where to] */
  const spring = (speed, damp, ...to) => {
    let v = 0, p = 0; const out = [p], sub = 8, dt = 1 / HZ / sub;
    for (let i = 1; i <= n; i++) { for (let k = 0; k < sub; k++) { const t = (i - 1 + k / sub) / HZ * 1000, goal = to.findLast(q => q[0] <= t)?.[1] ?? 0; v += ((goal - p) * speed * speed - 2 * damp * speed * v) * dt; p += v * dt; } out.push(p); }
    return out;
  };
  const SIT = 13500, UP = 20300;
  const down = spring(8.5, .86, [SIT, -2.5], [SIT + 240, 16.6], [UP, 18.2], [UP + 260, 0]);    /* a small rise, then down on to its bottom; a push, then up */
  const along = spring(7, .95, [SIT + 170, -4], [UP + 200, 0]);
  const legR = spring(8, .85, [SIT + 160, -90], [UP + 170, 0]), legL = spring(8, .85, [SIT + 220, -70], [UP + 210, 0]), foot = spring(7, .75, [SIT + 280, -20], [UP + 240, 0]);
  const lean = spring(6, .8, [SIT, 2.5], [SIT + 280, -3], [SIT + 720, 0], [UP, 6], [UP + 340, -1.5], [UP + 720, 0]);
  const tall = spring(10, .7, [SIT, .025], [SIT + 270, .015], [SIT + 460, -.05], [SIT + 640, 0], [UP, -.045], [UP + 270, .04], [UP + 540, 0]); /* stretch and squash */
  for (const a of [down, along, legR, legL, foot, lean, tall]) { const gap = a[n] - a[0]; for (let i = 0; i <= n; i++) a[i] -= gap * i / n; } /* the end meets the start exactly */

  /* ---- the page that turns ----
     Seen from here a page is a top line, fixed at the spine, and an outer edge that disappears behind the page in front of it.
     The middle page goes over to the back cover while the next one comes up from behind the front cover and takes its place. */
  const SPINE = [470, 279.7], CORNER = [389.3, 275.9], BACK = [402.8, 250.4], TURN = 16700, LASTS = 1900, MID = .567;
  const TOP = [[389.3, 275.9], [404, 275.5], [433, 276.5], [445, 277.2], [456, 278], [470, 279.7]], FRONT = [[378, 311.8], [392, 307], [426, 294.9], [460, 282.4], [470, 279.7]];
  const at = (line, x) => { let k = 1; while (k < line.length - 1 && line[k][0] < x) k++; const [a, b] = [line[k - 1], line[k]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
  /* where a page's corner is: 0 at the front cover, MID in the middle, 1 at the back cover */
  const bend = (u, f, m, b) => f * (u - MID) * (u - 1) / MID + m * u * (u - 1) / (MID * (MID - 1)) + b * u * (u - MID) / (1 - MID);
  const page = u => { const x = bend(u, 378.4, CORNER[0], BACK[0]), y = bend(u, 311.7, CORNER[1], BACK[1]); return { x, y, a: (SPINE[0] - x) / (SPINE[0] - CORNER[0]), b: (y - CORNER[1]) / (CORNER[0] - SPINE[0]) }; };
  const top = (p, x) => { const m = SPINE[0] + (x - SPINE[0]) / p.a; return at(TOP, m) + p.b * (m - SPINE[0]); };
  const soft = t => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }, FULL = 32;
  const turn = [...Array(n + 1)].map((_, i) => {
    const t = i / HZ * 1000, over = soft((t - TURN) / LASTS), next = soft((t - TURN - 260) / LASTS), done = t > TURN + LASTS + 400, last = t > LOOP - 100;
    const a = page(done ? MID : MID + (1 - MID) * over), b = page(MID * next), show = v => Math.min(1, Math.max(0, v));
    return {
      a, b, aShown: last ? 1 : done ? 0 : 1 - soft((t - TURN - LASTS + 300) / 600), bShown: i === n ? 0 : show(next / .004),
      aEdge: Math.max(0, (done || next === 0 ? at(FRONT, a.x) : top(b, a.x)) - a.y) / FULL, bEdge: Math.max(0, at(FRONT, b.x) - b.y) / FULL,
      back: Math.max(0, (t > TURN + LASTS - 300 ? top(b, BACK[0]) : top(a, BACK[0])) - BACK[1]) / FULL
    };
  });

  /* ---- the parts ---- */
  const NS = 'http://www.w3.org/2000/svg', part = (d, line, end = 'round') => {
    const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', `${X} ${Y} ${WIDE} ${TALL}`); p.setAttribute('d', d);
    if (line) { p.setAttribute('fill', 'none'); p.setAttribute('stroke', INK); p.setAttribute('stroke-width', 5); p.setAttribute('stroke-linecap', end); p.setAttribute('stroke-linejoin', 'round'); } else { p.setAttribute('fill', INK); p.setAttribute('fill-rule', 'evenodd'); }
    s.append(p); return s;
  };
  const box = (at, ...kids) => { const e = document.createElement('span'); if (at) e.style.transformOrigin = `${(at[0] - X) / WIDE * 100}% ${(at[1] - Y) / TALL * 100}%`; e.append(...kids); return e; };
  const footL = box(ANKLE, part(FOOT.l, true)), left = box(HIP.l, part(LEG.l, true), footL), right = box(HIP.r, part(LEG.r + FOOT.r.replace(/^M[^C]*/, ''), true)), body = box(SEAT, part(BODY)), whole = box(null, left, right, body), raisin = box(null, whole);
  const TOPLINE = 'M389.3 275.9C394 275.6 399 275.5 404 275.5C414 275.5 424 275.9 433 276.5L445 277.2L456 278L468.5 279.4', EDGE = ([x, y]) => `M${x} ${y}L${x - .6} ${y + FULL}`;
  const pages = [0, 1].map(() => [box(SPINE, part(TOPLINE, true)), box(CORNER, part(EDGE(CORNER), true, 'butt'))]), rear = box(BACK, part(EDGE(BACK), true, 'butt'));
  raisin.prepend(rear, ...pages[0], ...pages[1]);
  raisin.style.cssText = `left:${(X - 288) / 428 * 100}%;width:${WIDE / 428 * 100}%`;
  raisin.className = 'raisin'; raisin.setAttribute('aria-hidden', 'true');
  const book = new Image(); book.src = 'assets/logo-raisin-book.svg'; try { await book.decode(); } catch { return; }

  const frames = f => [...Array(n + 1)].map((_, i) => ({ ...[f(i)].map(v => typeof v === 'string' ? { transform: v } : v)[0] })), r4 = v => +v.toFixed(4);
  const looks = [
    [whole, i => `translate(${r4(along[i] / WIDE * 100)}%,${r4(down[i] / TALL * 100)}%)`],
    [body, i => `rotate(${r4(lean[i])}deg) scale(${r4(1 - tall[i] * .8)},${r4(1 + tall[i])})`],
    [left, i => `rotate(${r4(legL[i])}deg)`], [right, i => `rotate(${r4(legR[i])}deg)`], [footL, i => `rotate(${r4(foot[i])}deg)`],
    [rear, i => `scaleY(${r4(turn[i].back)})`],
    ...pages.flatMap(([line, edge], k) => { const w = 'ab'[k]; return [
      [line, i => ({ transform: `matrix(${turn[i][w].a.toFixed(5)},${turn[i][w].b.toFixed(5)},0,1,0,0)`, opacity: r4(turn[i][w + 'Shown']) })],
      [edge, i => ({ transform: `translate(${r4((turn[i][w].x - CORNER[0]) / WIDE * 100)}%,${r4((turn[i][w].y - CORNER[1]) / TALL * 100)}%) scaleY(${r4(turn[i][w + 'Edge'])})`, opacity: r4(turn[i][w + 'Shown']) })]
    ]; })
  ];
  /* only the moments that matter: any that lies on a straight line between its neighbours (to a fiftieth of the logo's measure) is left out */
  const thin = all => {
    const v = all.map(k => [...k.transform.matchAll(/(\w+)\(([^)]*)\)/g)].flatMap(([, what, n]) => n.split(',').map(x => parseFloat(x) * (what === 'matrix' ? 80 : what.startsWith('scale') ? 40 : 1))).concat((k.opacity ?? 1) * 5)), loose = .015, keep = [0];
    const split = (a, b) => { let far = 0, at = 0; for (let i = a + 1; i < b; i++) for (let c = 0; c < v[a].length; c++) { const d = Math.abs(v[i][c] - v[a][c] - (v[b][c] - v[a][c]) * (i - a) / (b - a)); if (d > far) far = d, at = i; } if (far > loose) { split(a, at); split(at, b); } else keep.push(b); };
    split(0, n); return keep.map(i => ({ ...all[i], offset: i / n }));
  };
  img.src = book.src; name.append(raisin);
  const moves = looks.map(([el, f]) => el.animate(thin(frames(f)), { duration: LOOP, iterations: Infinity }));
  /* for the camera button: the raisin and the pages as they are at this moment, drawn in the logo's measurements */
  raisin.draw = g => {
    const i = Math.round((moves[0].currentTime % LOOP) / 1000 * HZ), rad = Math.PI / 180, spin = ([x, y], a, sx = 1, sy = 1) => { g.translate(x, y); g.rotate(a * rad); g.scale(sx, sy); g.translate(-x, -y); };
    const line = d => { g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(new Path2D(d)); };
    const now = turn[i], upright = ([x, y], tall) => { if (tall <= 0) return; g.lineWidth = 5; g.lineCap = 'butt'; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x - .6, y + tall * FULL); g.stroke(); };
    upright(BACK, now.back);
    for (const w of 'ab') { const p = now[w]; if (now[w + 'Shown'] < .5) continue; upright([p.x, p.y], now[w + 'Edge']); g.save(); g.translate(...SPINE); g.transform(p.a, p.b, 0, 1, 0, 0); g.translate(-SPINE[0], -SPINE[1]); line(TOPLINE); g.restore(); }
    g.translate(along[i], down[i]);
    g.save(); spin(HIP.l, legL[i]); line(LEG.l); spin(ANKLE, foot[i]); line(FOOT.l); g.restore();
    g.save(); spin(HIP.r, legR[i]); line(LEG.r); line(FOOT.r); g.restore();
    g.save(); spin(SEAT, lean[i], 1 - tall[i] * .8, 1 + tall[i]); g.fillStyle = INK; g.fill(new Path2D(BODY), 'evenodd'); g.restore();
  };
  /* it rests while nobody can see it, and all parts always start again together */
  const still = document.createElement('canvas'); still.className = 'still-raisin'; raisin.append(still);
  let on = null, mine = false; const sheet = name.closest('.sheet'), region = name.closest('.region'), project = name.closest('article');
  const see = () => {
    const seen = sheet.classList.contains('on') && !document.documentElement.classList.contains('flying') && (!region.classList.contains('one') || project.classList.contains('open')); if (seen === on) return; on = seen;
    const t = logoClock() % LOOP; moves.forEach(a => { seen ? a.play() : a.pause(); a.currentTime = t; });
    /* when another project opens or closes, one still picture of the raisin fades in place of all its parts, which is lighter */
    const flying = document.documentElement.classList.contains('flying'); mine = project.classList.contains('open') || (flying && mine); const calm = !seen && !mine;
    if (calm) { const wide = Math.min(900, Math.ceil(raisin.getBoundingClientRect().width * devicePixelRatio)); if (wide) { still.width = wide; still.height = Math.round(wide * TALL / WIDE); const g = still.getContext('2d'); g.scale(wide / WIDE, wide / WIDE); g.translate(-X, -Y); raisin.draw(g); } }
    raisin.classList.toggle('calm', calm);
  };
  const watch = new MutationObserver(see); for (const e of [document.documentElement, sheet, region, project]) watch.observe(e, { attributes: true, attributeFilter: ['class'] }); see();

})();
