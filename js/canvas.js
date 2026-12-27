/* Curious Kind canvas: every menu item has a sheet of its own, with its words and
   pictures spread out among loose pebbles.
   Home is empty for drawing on. A project shows only its title until it is pressed.
   Press something to zoom to it, press again to zoom out. Drag or scroll to move.
   Pebbles can be pushed and thrown; anything drawn with the crayons becomes a thing that can be picked up. */
(() => {
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const root = document.documentElement, view = $('#view'), world = $('#world'), tools = $('#tools');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const TINT = { home: '#fffefb', about: '#fff3f8', projects: '#f1fafe', contact: '#fffbe6' };
  const COLOURS = [['hp', '#f172a8', 'Pink'], ['r', '#ef3f44', 'Red'], ['o', '#f6881f', 'Orange'], ['y', '#fddb00', 'Yellow'], ['g', '#a9c51b', 'Green'], ['b', '#65c8f2', 'Blue'], ['v', '#9063aa', 'Purple']];

  /* Where things sit. Wide: [x, y, width] on a sheet of the given size.
     Narrow: [x, width, gap below the thing before it], then what to sit beside (or a fixed y) and how far to drop below its top.
     `mid` centres the sheet's one block. */
  const PLAN = {
    home: { size: [3000, 1800], mid: 'hello', wide: { hello: [600, 0, 1800] }, narrow: { hello: [70, 940, 0] } },
    about: { size: [2576, 1370],
      wide: { 'a-title': [160, 180, 1090], 'a-lead': [160, 350, 1040], 'a-began': [160, 590, 520], 'a-now': [730, 590, 520], 'a-pic': [1400, 150, 520], 'a-pic2': [2050, 80, 370], 'a-pic3': [2030, 690, 340], 'a-pic4': [2540, 290, 330], 'a-pic5': [1580, 1060, 270], 'a-pic6': [2490, 850, 300] },
      narrow: { 'a-title': [80, 920, 270], 'a-lead': [80, 920, 60], 'a-pic': [150, 800, 110], 'a-began': [80, 920, 120], 'a-pic2': [70, 480, 110], 'a-pic3': [630, 380, 0, 'a-pic2', 190], 'a-now': [80, 920, 120], 'a-pic4': [90, 540, 110], 'a-pic5': [700, 320, 0, 'a-pic4', 150], 'a-pic6': [260, 520, 90] } },
    projects: { size: [3000, 1800], wide: {}, narrow: {} }, /* only the logos, in new places each visit: see `deal` */
    contact: { size: [2300, 1330], mid: 'c-hi', wide: { 'c-hi': [400, 0, 1500] }, narrow: { 'c-hi': [40, 1000, 0] } }
  };
  /* What opens around a project's title. Wide: [x, y, width] from the middle of the title; `view` is the part that is
     framed at first, so pictures beyond its edge are there to be found. Narrow: a column 640 wide under the title,
     [x, width, gap, beside, drop]. */
  const OPEN = {
    j1: { view: [-1010, -290, 2020, 1000], wide: { t: [-310, 110, 620], a: [-820, -270, 340], b: [-930, 390, 390], c: [-1200, -90, 240], d: [-1270, 440, 250], e: [450, -290, 270], f: [880, -200, 270], g: [510, 200, 330], h2: [960, 330, 350] },
      narrow: { t: [0, 640, 110], a: [50, 550, 140], c: [0, 320, 130], d: [400, 240, 0, 'c', 170], b: [80, 560, 130], e: [0, 270, 130], f: [350, 290, 0, 'e', 130], g: [30, 460, 130], h2: [220, 420, 120] } },
    j2: { view: [-1010, -310, 2020, 1000], wide: { t: [-300, 215, 600], a: [-1030, -280, 580], b: [-920, 260, 470], c: [450, 260, 560], d: [640, -300, 170] },
      narrow: { t: [0, 640, 100], a: [0, 600, 140], c: [80, 560, 130], b: [0, 540, 130], d: [220, 220, 130] } },
    j3: { view: [-990, -270, 1980, 1020], wide: { t: [-300, 268, 600], a: [-940, -170, 500], b: [430, -230, 440], c: [600, 230, 310] },
      narrow: { t: [0, 640, 100], a: [20, 590, 140], b: [0, 370, 130], c: [420, 220, 0, 'b', 170] } },
    j4: { view: [-640, -330, 1280, 660], wide: { t: [-300, 150, 600] }, narrow: { t: [0, 640, 60] } }
  };
  /* How wide each logo is, and how much of that is left once its details are out. */
  const LOGO = { wide: { 'j1-h': 760, 'j2-h': 560, 'j3-h': 290, 'j4-h': 470 }, narrow: { 'j1-h': 640, 'j2-h': 480, 'j3-h': 260, 'j4-h': 470 } };
  const SHRINK = { wide: { j1: .7, j2: .86, j3: 1.05, j4: 1 }, narrow: { j1: .84, j2: .8, j3: .9, j4: 1 } };

  /* one sheet per section */
  const sheets = {};
  for (const r of all('.region')) {
    const el = document.createElement('div'); el.className = 'sheet'; r.before(el); el.append(r);
    r.querySelectorAll('.spot:not(a,button,.still)').forEach(s => s.tabIndex = 0);
    sheets[r.id] = { id: r.id, el, region: r, loose: [], rects: [] };
  }
  root.classList.add('live'); tools.hidden = false;

  /* ---------- layout ---------- */
  let W, H, narrow, place = 'home', S = sheets.home, near = null;
  const cam = { x: 0, y: 0, z: 1 }, vel = { x: 0, y: 0 };
  let flight = null;
  /* One movement for everything: quick to answer, then a long soft landing. The camera, a project's details and the pebbles
     all share this curve and length, and the browser runs them itself, so a busy moment in the script cannot make them stutter. */
  const EASE = t => (1 - (1 + 7.5 * t) * Math.exp(-7.5 * t)) / (1 - 8.5 * Math.exp(-7.5)), STEPS = [...Array(41)].map((_, i) => EASE(i / 40));
  const CURVE = (c => CSS.supports('transition-timing-function', c) ? c : 'cubic-bezier(.22,.5,.2,1)')(`linear(${STEPS.map(v => v.toFixed(4)).join()})`);
  root.style.setProperty('--curve', CURVE);

  /* put the logos somewhere new: well apart, clear of the menu and the pen, and not where they were last time */
  let first = true, dealt = null; /* worked out ahead, while nothing moves */
  function deal() {
    const key = [W, H, narrow].join(), kind = narrow ? 'narrow' : 'wide';
    PLAN.projects[kind] = dealt?.key === key ? dealt.set : arrange(); dealt = null;
    setTimeout(() => { if (!flight) dealt = { key: [W, H, narrow].join(), set: arrange() }; }, first ? 300 : 1500); first = false;
  }
  function arrange() {
    const kind = narrow ? 'narrow' : 'wide', plan = PLAN.projects, ids = Object.keys(LOGO[kind]), old = plan[kind];
    const w = narrow ? 1080 : plan.size[0], h = narrow ? Math.max(H < W ? 1560 : 1540, w * H / W) : plan.size[1], side = narrow ? 70 : 130, top = narrow ? 260 : 190, bottom = narrow ? 230 : 190;
    let best = null, most = -1e9;
    for (let n = 0, good = 0; n < 6000 && good < (n < 1200 ? 8 : 1); n++) {
      const set = ids.map(i => { const v = LOGO[kind][i], img = document.getElementById(i).firstChild, t = v * img.getAttribute('height') / img.getAttribute('width'); return { i, w: v, h: t, x: rnd(side, w - side - v), y: rnd(top, h - bottom - t) }; });
      let gap = 1e9; set.forEach((a, k) => set.slice(k + 1).forEach(b => gap = Math.min(gap, Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h))));
      const cy = set.map(a => a.y + a.h / 2), cx = set.map(a => a.x + a.w / 2), wide = Math.max(...cx) - Math.min(...cx), tall = Math.max(...cy) - Math.min(...cy);
      const far = Math.min(...set.map(a => old[a.i] ? Math.hypot(a.x - old[a.i][0], a.y - old[a.i][1]) : 1e9));
      /* enough: room between them, spread over the sheet, not in a line, and moved since last time */
      const lack = Math.min(gap - (narrow ? 90 : 200), wide - w * (narrow ? .26 : .5), tall - h * (narrow ? .4 : .28), far - w * .14, w * .09 - Math.abs(cx.reduce((a, b) => a + b) / cx.length - w / 2), h * .08 - Math.abs(cy.reduce((a, b) => a + b) / cy.length - h / 2), 0); /* and balanced about the middle */
      if (lack > most || (lack === 0 && Math.random() < .5)) { most = lack; best = set; } if (lack === 0) good++;
    }
    return Object.fromEntries(best.map(a => [a.i, narrow ? [a.x, a.w, 0, a.y] : [a.x, a.y, a.w]]));
  }
  function layout() {
    W = view.clientWidth; H = view.clientHeight; narrow = W < 900 || H < 520; /* phones, held either way, and narrow windows */
    root.classList.toggle('narrow', narrow); root.classList.toggle('wide', !narrow);
    for (const id in sheets) {
      if (id === 'projects' && !Object.keys(PLAN[id][narrow ? 'narrow' : 'wide']).length) deal();
      const q = sheets[id], plan = PLAN[id], set = narrow ? plan.narrow : plan.wide; let y = 0, w = plan.size[0], h = plan.size[1];
      for (const k in set) {
        const e = document.getElementById(k), v = set[k];
        if (narrow) {
          e.style.width = v[1] + 'px'; e.style.left = v[0] + 'px';
          const top = typeof v[3] === 'string' ? document.getElementById(v[3]).offsetTop + (v[4] || 0) : v[3] ?? y + v[2];
          e.style.top = top + 'px'; y = Math.max(y, top + e.offsetHeight);
        } else { e.style.left = v[0] + 'px'; e.style.top = v[1] + 'px'; e.style.width = v[2] + 'px'; }
      }
      if (narrow) { w = 1080; h = Math.max(y + (id === 'projects' ? 200 : 320), w * H / W); }
      if (plan.mid) { const e = document.getElementById(plan.mid); e.style.top = (h - e.offsetHeight) / 2 + (narrow ? 0 : 20) + 'px'; }
      Object.assign(q, { w, h });
      q.rects = Object.keys(set).map(k => rect(document.getElementById(k)));
      if (id === 'projects') for (const a of q.el.querySelectorAll('article')) unfold(a);
      const m = narrow ? 70 : 520; q.b = { l: -m, t: narrow ? 0 : -m, r: w + m, b: h + (narrow ? 60 : m) };
    }
  }
  /* set out one project's details round its title, and remember the space they take */
  function unfold(a) {
    const name = a.querySelector('.name'), j = name.id.slice(0, 2), set = OPEN[j][narrow ? 'narrow' : 'wide'], n = rect(name), k = SHRINK[narrow ? 'narrow' : 'wide'][j];
    const cx = n.x + n.w / 2, cy = n.y + n.h / 2, x0 = narrow ? cx - 320 : cx; let y = cy + n.h * k / 2;
    a.style.setProperty('--k', k);
    const all4 = [{ x: cx - n.w * k / 2, y: cy - n.h * k / 2, w: n.w * k, h: n.h * k }];
    for (const i in set) {
      const e = document.getElementById(j + '-' + i), v = set[i];
      e.style.width = (narrow ? v[1] : v[2]) + 'px'; e.style.left = x0 + v[0] + 'px';
      const top = !narrow ? cy + v[1] : v[3] ? document.getElementById(j + '-' + v[3]).offsetTop + (v[4] || 0) : y + v[2];
      e.style.top = top + 'px'; y = Math.max(y, top + e.offsetHeight);
      e.style.setProperty('--fx', (cx - e.offsetLeft - e.offsetWidth / 2) * .35 + 'px'); e.style.setProperty('--fy', (cy - top - e.offsetHeight / 2) * .35 + 'px');
      all4.push(rect(e));
    }
    const x = Math.min(...all4.map(q => q.x)), t = Math.min(...all4.map(q => q.y));
    const v = !narrow && OPEN[j].view; a.view = v ? { x: cx + v[0], y: cy + v[1], w: v[2], h: v[3] } : null;
    a.parts = all4; a.space = { x, y: t, w: Math.max(...all4.map(q => q.x + q.w)) - x, h: Math.max(...all4.map(q => q.y + q.h)) - t };
  }
  const rect = el => el.space || { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };

  /* ---------- camera ---------- */
  const TOP = 76, BOT = 72;
  const homeZ = () => narrow ? Math.min(W / S.w, PLAN[S.id].mid ? (H - TOP - BOT - 36) / S.rects[0].h : H < W ? .6 : 9) : Math.min(W / S.w, (H - 46) / S.h);
  const MOST = 2.2;
  const lowZ = () => homeZ() * (narrow ? .6 : .85);
  /* how far the view can go each way: [least x, most x, least y, most y] */
  function edges(z = cam.z, b = S.open || S.b) {
    const x = b.r - b.l - W / z, y = b.b - b.t - H / z;
    return [...(x < 0 ? [b.l + x / 2, b.l + x / 2] : [b.l, b.l + x]), ...(y < 0 ? [b.t + y / 2, b.t + y / 2] : [b.t, b.t + y])];
  }
  function limit(c = cam) {
    c.z = clamp(c.z, lowZ(), MOST);
    const [l, r, t, b] = edges(c.z), px = c.z * dpr;
    c.x = clamp(c.x, l, r); c.y = clamp(c.y, t, b);
    c.x = Math.round(c.x * px) / px; c.y = Math.round(c.y * px) / px; /* rest on whole pixels, so nothing shifts when the canvas is redrawn sharp */
  }
  /* Past an edge the view stretches less and less under the hand, and springs back when let go. `raw` is where the hand has pulled to. */
  const raw = { x: 0, y: 0 }, GIVE = .5;
  const stretch = (v, lo, hi, room) => { const o = v < lo ? v - lo : v > hi ? v - hi : 0; return o ? clamp(v, lo, hi) + Math.sign(o) * room * (1 - 1 / (Math.abs(o) * GIVE / room + 1)) : v; };
  const unstretch = (v, lo, hi, room) => { const o = v < lo ? v - lo : v > hi ? v - hi : 0, a = Math.min(Math.abs(o), room * .9); return o ? clamp(v, lo, hi) + Math.sign(o) * a * room / (room - a) / GIVE : v; };
  function grip() { const [l, r, t, b] = edges(); raw.x = unstretch(cam.x, l, r, W / cam.z); raw.y = unstretch(cam.y, t, b, H / cam.z); }
  function pull() {
    const [l, r, t, b] = edges();
    if (calm.matches) { cam.x = raw.x = clamp(raw.x, l, r); cam.y = raw.y = clamp(raw.y, t, b); }
    else { cam.x = stretch(raw.x, l, r, W / cam.z); cam.y = stretch(raw.y, t, b, H / cam.z); }
    paint(true);
  }
  /* one step of coasting: friction on the canvas, a soft spring beyond its edge. True while there is more to come. */
  function coast(a, lo, hi, ms) {
    let v = -vel[a] / 16.7 / cam.z, p = cam[a]; const edge = p < lo ? lo : p > hi ? hi : null;
    if (edge === null) { p += v * ms; v *= .945 ** (ms / 16.7); }
    else {
      const k = .011, most = 2 / cam.z; v = clamp(v, -most, most);
      const d = p - edge, c = v + k * d, e = Math.exp(-k * ms); p = edge + (d + c * ms) * e; v = (v - k * c * ms) * e;
      if (Math.abs(p - edge) * cam.z < .2 && Math.abs(v) * cam.z < .02) { p = edge; v = 0; }
    }
    cam[a] = p; vel[a] = -v * 16.7 * cam.z;
    return Math.abs(vel[a]) > .15 || p < lo || p > hi;
  }
  const beyond = () => { const [l, r, t, b] = edges(), e = 1 / cam.z / dpr; /* resting on a whole pixel may be a hair past the edge */ return cam.x < l - e || cam.x > r + e || cam.y < t - e || cam.y > b + e; };
  let crisp, flat = 0; /* `flat`: the zoom the canvas was drawn at. While it stays the same the drawing is sharp, and keeping it ready saves a hitch at the next touch */
  function rest() { if (pointers.size) crisp = setTimeout(rest, 180); else redraw(); }
  /* draw everything again at this zoom. Photos are only at their sharpest once `will-change` is off, so it never stays on */
  function redraw() { clearTimeout(crisp); world.style.willChange = ''; flat = 0; sharpen(); }
  function paint(free) {
    if (!flight && !free) limit(); /* a flight's end is worked out before it leaves, so that it never has to be corrected on arrival */
    if (!flat) { flat = cam.z; world.style.willChange = 'transform'; }
    clearTimeout(crisp); crisp = setTimeout(rest, Math.abs(cam.z - flat) < 1e-6 ? 1500 : 180); /* sharp text once still */
    world.style.transform = `translate(${-cam.x * cam.z}px,${-cam.y * cam.z}px) scale(${cam.z})`;
  }
  /* a hand on the canvas stops a flight where it is, without a jerk back to the edges */
  function halt() {
    vel.x = vel.y = 0; if (!flight) { grip(); return; } drop(); paint(true); const b = S.open || S.b;
    S.open = { l: Math.min(b.l, cam.x), t: Math.min(b.t, cam.y), r: Math.max(b.r, cam.x + W / cam.z), b: Math.max(b.b, cam.y + H / cam.z) }; grip();
  }
  function zoomAt(z, px, py) {
    z = clamp(z, lowZ(), MOST); cam.x += px / cam.z - px / z; cam.y += py / cam.z - py / z; cam.z = z;
  }
  /* where a flight has got to: the target grows straight out of where it was */
  function along({ from, to }, t) {
    if (t >= 1) return { ...to };
    const e = EASE(t), z = from.z * (to.z / from.z) ** e, k = Math.abs(to.z - from.z) < .001 ? e : (1 / z - 1 / from.z) / (1 / to.z - 1 / from.z);
    return { z, x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
  }
  const follow = () => { const t = clamp((flight.anim.currentTime || 0) / flight.ms, 0, 1); Object.assign(cam, along(flight, t)); return t; };
  /* leave a flight where it is now */
  /* one clock for the logos that move, so that they take turns. It stands still while the view zooms */
  let lost = 0, stopped = 0; addEventListener('fly', () => stopped ||= performance.now()); addEventListener('land', () => { if (stopped) lost += performance.now() - stopped; stopped = 0; });
  window.logoClock = () => (stopped || performance.now()) - lost;
  function drop() { if (!flight) return; follow(); flight.anim.cancel(); flight = null; root.classList.remove('flying'); dispatchEvent(new Event('land')); }
  function fly(to, ms = 900) {
    vel.x = vel.y = 0; to = { ...to }; drop();
    if (S.shown) settle(to); else S.open = null;
    limit(to);
    if (calm.matches || !ms) { Object.assign(cam, to); paint(); return; }
    const f = { from: { ...cam }, to, ms }, n = Math.ceil(ms / 12), look = c => `translate(${-c.x * c.z}px,${-c.y * c.z}px) scale(${c.z})`;
    clearTimeout(crisp); flat = to.z; world.style.willChange = 'transform'; world.style.setProperty('--ms', ms + 'ms'); root.classList.add('flying'); dispatchEvent(new Event('fly'));
    f.anim = world.animate([...Array(n + 1)].map((_, i) => ({ transform: look(along(f, i / n)) })), { duration: ms }); world.style.transform = look(to); /* where it stays once the movement is over */
    flight = f; wake();
  }
  const overview = () => {
    const z = homeZ();
    if (narrow && PLAN[S.id].mid) return { z, x: S.w / 2 - W / z / 2, y: S.h / 2 - H / z / 2 };
    if (narrow) return { z, x: S.w / 2 - W / z / 2, y: near ? clamp(cam.y + H / cam.z / 2 - H / z / 2, 0, Math.max(0, S.b.b - H / z)) : 0 };
    return { z, x: S.w / 2 - W / z / 2, y: S.h / 2 - H / z / 2 - 10 / z };
  };
  /* A project opens with copies of its pictures that are just big enough, because eight full-size photos at once would hold the
     movement up. They are unpacked ahead of time; the full photo takes over when the visitor goes closer. */
  const shots = all('.pic img').map(img => ({ img, full: img.getAttribute('src'), small: img.dataset.small, wide: +img.dataset.wide }));
  const enough = (o, z) => o.img.offsetWidth * z * Math.min(devicePixelRatio || 1, 3) <= o.wide;
  async function use(o, src) {
    if (o.now === src || (!o.now && src === o.full && o.img.complete && o.img.getAttribute('src') === src)) return; o.now = src;
    const i = new Image(); i.src = src; await i.decode().catch(() => {}); if (o.now === src) o.img.src = src;
  }
  const openZ = a => { if (!a) return homeZ(); const q = a.view || a.space; return a.view ? Math.min((W - 70) / q.w, (H - TOP - BOT - 16) / q.h, 1.05) : Math.max((W - 60) / q.w, .62); };
  const small = o => enough(o, openZ(o.img.closest('article'))) ? o.small : o.full;
  /* the page in front first, then the other one, so that both are ready before anyone gets there */
  async function unpack() { for (const id of ['projects', 'about'].sort((a, b) => (b === place) - (a === place))) { const set = shots.filter(o => sheets[id].el.contains(o.img)); for (const o of set) if (id !== place || (!o.img.closest('.open') && !near)) await use(o, small(o)); for (const o of set) await o.img.decode().catch(() => {}); } }
  function sharpen() { for (const o of shots) if ((S.shown || S.region).contains(o.img) && o.now !== o.full && !enough(o, cam.z)) use(o, o.full); }
  function mark(el) { /* what the visitor is close to; inside a project, that project is open */
    near?.classList.remove('near'); near = el; el?.classList.add('near');
    const open = el?.closest('article') || null, was = S.shown || null; if (open === was) return;
    S.shown = open; S.region.classList.toggle('one', !!open);
    all('article').forEach(a => { a.classList.toggle('open', a === open); a.querySelector('.name').setAttribute('aria-expanded', a === open); });
    if (open) { /* let the view roam over the details too, and roll the pebbles out of their way */
      const o = open.space;
      for (const p of S.loose) if (!p.made && open.parts.some(q => p.x > q.x - p.r && p.x < q.x + q.w + p.r && p.y > q.y - p.r && p.y < q.y + q.h + p.r)) {
        const to = free(S, p.w, p.h, 16, open.parts); roll(p, to ? { x: to.x + p.w / 2, y: to.y + p.h / 2 } : { x: p.x < o.x + o.w / 2 ? Math.min(0, o.x) - 90 : Math.max(S.w, o.x + o.w) + 90, y: p.y }); /* no room left: roll off the side */
      }
      wake();
    } else S.open = null;
  }
  /* around an open project the view can roam over all its details, and always reaches the place it is flying to */
  function settle(to) {
    const o = S.shown.space, m = narrow ? 40 : 300;
    S.open = { l: Math.min(o.x - m, to.x), t: Math.min(o.y - (narrow ? 170 : 220), to.y), r: Math.max(o.x + o.w + m, to.x + W / to.z), b: Math.max(o.y + o.h + (narrow ? 200 : 220), to.y + H / to.z) };
  }
  function zoomOut(ms) { const o = overview(); mark(null); const z = o.z; if (narrow) o.y = clamp(o.y, 0, Math.max(0, S.b.b - H / z)); fly(o, ms); }
  function zoomTo(el, ms) {
    const q = el.view || rect(el), pic = el.matches('.pic'), air = narrow ? pic ? 30 : Math.min(60, W * .15) : 70, room = H - TOP - BOT;
    let z = Math.min((W - air) / q.w, (room - 16) / q.h);
    const most = pic ? Math.max(clamp(el.firstElementChild.getAttribute('width') / q.w / dpr, 0, 2), cam.z * 1.08) /* only as close as the picture stays sharp */ : Math.max(narrow ? .72 : 1.05, homeZ() * 1.3);
    if (narrow && !pic) z = Math.max(z, Math.min((W - air) / q.w, .62)); /* long text on a phone: fill the width, then scroll */
    z = clamp(z, homeZ() * (el.matches('.spot') ? 1.12 : 1), most);
    const tall = q.h * z > room, from = near?.matches('.pic') && el.contains(near) && narrow ? rect(near) : null; /* back from a picture on a phone: stay beside it */
    mark(el);
    fly({ z, x: q.x + q.w / 2 - W / z / 2, y: from ? from.y + from.h / 2 - H / z / 2 : tall ? q.y - (TOP + (narrow && !pic ? 46 : 14)) / z : q.y + q.h / 2 - (TOP + room / 2) / z }, ms);
  }

  /* put one sheet on the table and clear the others away */
  function show(id) {
    const change = id !== place; drop(); mark(null); place = id; S = sheets[id]; held = null;
    for (const k in sheets) { sheets[k].el.classList.toggle('on', k === id); sheets[k].el.inert = k !== id; }
    view.style.backgroundColor = TINT[id]; root.classList.toggle('at-home', id === 'home'); setTimeout(unpack, id === 'home' ? 900 : 700);
    all('#nav nav a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (change && !calm.matches) S.region.animate([{ opacity: 0, translate: '0 60px' }, { opacity: 1, translate: '0 0' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.3,1)' });
    return change;
  }
  function goTo(hash, first) {
    const id = hash.slice(1) || 'home', el = document.getElementById(id), region = el?.closest('.region');
    if (!region) return;
    const change = show(region.id) || first;
    if (change) { if (S.id === 'projects' && !first) { deal(); layout(); } scatter(S); }
    if (el === region) zoomOut(change ? 0 : 900);
    else { if (change) zoomOut(0); zoomTo(el, first ? 0 : 1100); }
    wake();
  }

  /* ---------- a fresh scatter of pebbles on every visit, clear of the words and pictures ---------- */
  function free(q, w, h, gap, also = []) {
    const b = narrow ? { l: -30, t: 170, r: q.w + 30, b: q.h + 30 } : { l: q.b.l + 200, t: q.b.t + 200, r: q.b.r - 200, b: q.b.b - 200 };
    for (let tries = 90; tries--;) {
      const x = rnd(b.l, b.r - w), y = rnd(b.t, b.b - h), hit = o => x < o.x + o.w + gap && x + w > o.x - gap && y < o.y + o.h + gap && y + h > o.y - gap;
      if (!q.rects.some(hit) && !also.some(hit) && !q.loose.some(p => Math.hypot(p.x - x - w / 2, p.y - y - h / 2) < p.r + w)) return { x, y };
    }
  }
  function scatter(q) {
    q.loose.filter(p => !p.made).forEach(p => p.el.remove()); q.loose = q.loose.filter(p => p.made);
    const n = narrow ? Math.round(q.h / (q.id === 'home' ? 130 : 230)) : q.id === 'home' ? 34 : 24;
    for (let i = 0; i < n; i++) { const k = narrow ? rnd(.9, 1.6) : rnd(1.1, 2.1), p = free(q, 66 * k, 78 * k, 24); if (p) pebble(p.x + 33 * k, p.y + 39 * k, COLOURS[i % 7][0], k, 0, 0, q); }
  }

  /* ---------- loose things: pebbles and drawings ---------- */
  let held = null;
  function pebble(x, y, k, s = 1, vx = 0, vy = 0, q = S) {
    const el = new Image(); el.src = `images/pebble-${k}.webp`; el.alt = ''; el.className = 'pebble'; el.draggable = false; el.style.width = 66 * s + 'px'; el.style.height = 78 * s + 'px';
    const p = { el, x, y, vx, vy, a: rnd(0, 360), w: 66 * s, h: 78 * s, r: 34 * s }; el.loose = p; q.el.append(el); q.loose.push(p); p.crayon = COLOURS.findIndex(c => c[0] === k); set(p);
    const spare = q.loose.filter(o => !o.made); if (spare.length > 60) { q.loose.splice(q.loose.indexOf(spare[24]), 1); spare[24].el.remove(); }
  }
  const set = p => p.el.style.transform = `translate(${p.x - p.w / 2}px,${p.y - p.h / 2}px) rotate(${p.a}deg)`;
  /* roll a pebble to a new place, along with the camera; `stay` stops it on the way */
  function roll(p, to) {
    stay(p); const from = { x: p.x, y: p.y, a: p.a }, a = p.a + (to.x - p.x) * .5, was = p.el.style.transform; p.vx = p.vy = 0;
    Object.assign(p, to, { a }); set(p); if (calm.matches) return;
    const anim = p.el.animate([{ transform: was }, { transform: p.el.style.transform }], { duration: 900, easing: CURVE }); p.roll = { anim, from };
    anim.onfinish = () => { if (p.roll?.anim === anim) p.roll = null; };
  }
  function stay(p) {
    if (!p.roll) return; const { anim, from } = p.roll, e = EASE(clamp((anim.currentTime || 0) / 900, 0, 1)); p.roll = null; anim.cancel();
    for (const k in from) p[k] = from[k] + (p[k] - from[k]) * e; set(p);
  }
  function step() {
    const L = S.loose, b = S.b; let moving = false;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const p = L[i], q = L[j], dx = q.x - p.x, dy = q.y - p.y, m = p.r + q.r;
      if (Math.abs(dx) > m || Math.abs(dy) > m || (p.made && q.made)) continue;
      const d = Math.hypot(dx, dy) || 1; if (d >= m) continue;
      const big = p.made ? p : q.made ? q : null; if (big && big !== held && Math.abs(big.vx) + Math.abs(big.vy) < 1) continue; /* a resting drawing leaves pebbles be */
      const f = Math.min((m - d) * .12, 9), nx = d === 1 ? rnd(-.5, .5) : dx / d, ny = dy / d;
      if (p !== held && !p.made) { p.vx -= nx * f; p.vy -= ny * f; } if (q !== held && !q.made) { q.vx += nx * f; q.vy += ny * f; }
    }
    for (const p of L) {
      if (p.roll) continue;
      if (p === held || Math.abs(p.vx) + Math.abs(p.vy) < .08) { if (p.hot && p !== held) { p.hot = false; p.el.style.willChange = ''; } continue; }
      if (!p.hot) { p.hot = true; p.el.style.willChange = 'transform'; } /* its own layer while it rolls, so the canvas is not painted again each frame */
      moving = true; p.x += p.vx; p.y += p.vy; if (!p.made) p.a += p.vx * .9; p.vx *= .94; p.vy *= .94;
      if (p.x < b.l + 40 || p.x > b.r - 40) { p.vx *= -.8; p.x = clamp(p.x, b.l + 40, b.r - 40); }
      if (p.y < b.t + 40 || p.y > b.b - 40) { p.vy *= -.8; p.y = clamp(p.y, b.t + 40, b.b - 40); }
      set(p);
    }
    return moving;
  }

  /* ---------- crayons ---------- */
  const inkEl = document.createElement('canvas'); inkEl.id = 'ink'; view.append(inkEl);
  const ink = inkEl.getContext('2d', { willReadFrequently: true }), dpr = Math.min(devicePixelRatio || 1, 2);
  let drawing = false, crayon = 0, fat = false, rubbing = false, stroke = null; const tips = {}, history1 = [];
  function tip(c) {
    if (tips[c]) return tips[c];
    const t = document.createElement('canvas'); t.width = t.height = 48; const x = t.getContext('2d'); x.fillStyle = c;
    for (let i = 0; i < 260; i++) { const a = rnd(0, 6.3), r = Math.sqrt(Math.random()) * 23; x.globalAlpha = rnd(.25, .85); x.fillRect(24 + Math.cos(a) * r, 24 + Math.sin(a) * r, 2.6, 2.6); }
    return tips[c] = t;
  }
  const thick = () => (fat ? 34 : 13) * dpr;
  function rubLine(a, b, size = thick(), alpha = .6) {
    const t = tip(COLOURS[crayon][1]), n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * dpr / (size * .15)));
    ink.globalAlpha = alpha;
    for (let i = 0; i <= n; i++) {
      ink.setTransform(1, 0, 0, 1, (a.x + (b.x - a.x) * i / n) * dpr, (a.y + (b.y - a.y) * i / n) * dpr); ink.rotate(rnd(0, 6.3)); ink.drawImage(t, -size / 2, -size / 2, size, size);
    }
  }
  /* closing a loop scribbles it in, the way a child would */
  function scribble(pts) {
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
    ink.save(); ink.setTransform(dpr, 0, 0, dpr, 0, 0); ink.beginPath(); pts.forEach((p, i) => i ? ink.lineTo(p.x, p.y) : ink.moveTo(p.x, p.y)); ink.closePath();
    ink.globalAlpha = .4; ink.fillStyle = COLOURS[crayon][1]; ink.fill(); ink.clip();
    for (let y = t - (r - l) * .5; y < b; y += 9) rubLine({ x: l, y: y + (r - l) * .5 + rnd(-3, 3) }, { x: r, y: y + rnd(-3, 3) }, 11 * dpr, .5);
    ink.restore();
  }
  function lift() {
    const pts = stroke; stroke = null; if (!pts) return;
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (len < 2) rubLine(pts[0], pts[0]);
    if (len > 110 && Math.hypot(pts[0].x - pts.at(-1).x, pts[0].y - pts.at(-1).y) < Math.max(26, len * .1)) scribble(pts);
    /* cut the stroke out of the glass and lay it on the sheet */
    const pad = thick() / dpr, l = Math.max(0, Math.min(...pts.map(p => p.x)) - pad), t = Math.max(0, Math.min(...pts.map(p => p.y)) - pad);
    const w = Math.min(W, Math.max(...pts.map(p => p.x)) + pad) - l, h = Math.min(H, Math.max(...pts.map(p => p.y)) + pad) - t;
    let box = { x: cam.x + l / cam.z, y: cam.y + t / cam.z, w: w / cam.z, h: h / cam.z }, res = cam.z * dpr;
    const old = S.loose.filter(o => o.made && Math.abs(o.vx) + Math.abs(o.vy) < .1 && box.x < o.x + o.w / 2 && box.x + box.w > o.x - o.w / 2 && box.y < o.y + o.h / 2 && box.y + box.h > o.y - o.h / 2);
    const parts = old.map(o => ({ c: o.canvas, x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h }));
    const x0 = Math.min(box.x, ...parts.map(p => p.x)), y0 = Math.min(box.y, ...parts.map(p => p.y)), x1 = Math.max(box.x + box.w, ...parts.map(p => p.x + p.w)), y1 = Math.max(box.y + box.h, ...parts.map(p => p.y + p.h));
    res = Math.min(Math.max(res, ...old.map(o => o.res)), 2200 / (x1 - x0), 2200 / (y1 - y0));
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = Math.ceil((x1 - x0) * res); c.height = Math.ceil((y1 - y0) * res);
    for (const p of parts) g.drawImage(p.c, (p.x - x0) * res, (p.y - y0) * res, p.w * res, p.h * res);
    g.drawImage(inkEl, l * dpr, t * dpr, w * dpr, h * dpr, (box.x - x0) * res, (box.y - y0) * res, box.w * res, box.h * res);
    ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, inkEl.width, inkEl.height);
    old.forEach(o => { S.loose.splice(S.loose.indexOf(o), 1); o.el.remove(); });
    const m = lay(c, x0, y0, x1 - x0, y1 - y0, res);
    history1.push({ sheet: S, add: m, back: old }); if (history1.length > 30) history1.shift();
  }
  function lay(c, x, y, w, h, res) {
    const el = document.createElement('div'); el.className = 'made'; c.style.width = w + 'px'; c.style.height = h + 'px'; el.append(c);
    const p = { el, canvas: c, made: true, x: x + w / 2, y: y + h / 2, w, h, res, a: 0, vx: 0, vy: 0, r: Math.min(w, h) / 2 }; S.el.append(el); S.loose.push(p); set(p); return p;
  }
  function undo() {
    let i = history1.length - 1; while (i >= 0 && history1[i].sheet !== S) i--; if (i < 0) return;
    const [u] = history1.splice(i, 1);
    if (u.was) {
      u.gone.forEach(o => { S.loose.push(o); S.el.append(o.el); });
      for (const [o, c] of u.was) { const g = o.canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0); }
      return;
    }
    const k = S.loose.indexOf(u.add); if (k >= 0) S.loose.splice(k, 1); u.add.el.remove();
    u.back.forEach(o => { S.loose.push(o); S.el.append(o.el); });
  }
  /* ---------- the rubber: takes off crayon, and the words on the first page ---------- */
  let quote = null, rubbed = null;
  /* the first time the words are rubbed they are swapped for a picture of themselves, letter by letter in the same place */
  function drawQuote() {
    const el = $('#hello'), q = rect(el), pad = 40, box = el.getBoundingClientRect(), z = box.width / q.w, css = getComputedStyle(el);
    const c = document.createElement('canvas'), res = Math.min(Math.max(cam.z, homeZ()) * dpr * 1.3, 3200 / (q.w + pad * 2)), g = c.getContext('2d', { willReadFrequently: true });
    c.width = (q.w + pad * 2) * res; c.height = (q.h + pad * 2) * res; c.className = 'words'; c.style.cssText = `left:${q.x - pad}px;top:${q.y - pad}px;width:${q.w + pad * 2}px;height:${q.h + pad * 2}px`;
    g.scale(res, res); g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; g.fillStyle = css.color; g.textBaseline = 'alphabetic';
    const text = el.firstChild, up = g.measureText('x').fontBoundingBoxAscent, down = g.measureText('x').fontBoundingBoxDescent, range = document.createRange();
    for (let i = 0; i < text.length; i++) {
      range.setStart(text, i); range.setEnd(text, i + 1); const b = range.getBoundingClientRect(); if (!b.width || !text.data[i].trim()) continue;
      g.fillText(text.data[i], (b.left - box.left) / z + pad, (b.top - box.top) / z + pad + (b.height / z - up - down) / 2 + up);
    }
    S.el.append(c); el.classList.add('gone');
    return { el: c, canvas: c, x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w + pad * 2, h: q.h + pad * 2, res };
  }
  function restoreQuote() { history1.forEach(u => u.was?.delete(quote)); quote?.el.remove(); quote = null; $('#hello').classList.remove('gone'); }
  const rubSize = () => fat ? 84 : 40;
  function rubAway(a, b) {
    const r = rubSize() / cam.z / 2, p = { x: cam.x + a.x / cam.z, y: cam.y + a.y / cam.z }, q = { x: cam.x + b.x / cam.z, y: cam.y + b.y / cam.z };
    const hits = o => Math.min(p.x, q.x) - r < o.x + o.w / 2 && Math.max(p.x, q.x) + r > o.x - o.w / 2 && Math.min(p.y, q.y) - r < o.y + o.h / 2 && Math.max(p.y, q.y) + r > o.y - o.h / 2;
    if (S.id === 'home' && !quote && hits(centre(rect($('#hello'))))) quote = drawQuote();
    for (const o of [...S.loose.filter(o => o.made), ...(quote && S.id === 'home' ? [quote] : [])]) {
      if (!hits(o)) continue;
      const g = o.canvas.getContext('2d', { willReadFrequently: true });
      if (!rubbed.has(o)) { const was = document.createElement('canvas'); was.width = o.canvas.width; was.height = o.canvas.height; was.getContext('2d').drawImage(o.canvas, 0, 0); rubbed.set(o, was); o.vx = o.vy = 0; }
      g.save(); g.setTransform(o.res, 0, 0, o.res, (o.w / 2 - o.x) * o.res, (o.h / 2 - o.y) * o.res); g.globalCompositeOperation = 'destination-out';
      g.lineWidth = r * 2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x + .01, q.y); g.stroke(); g.restore();
    }
    for (const o of S.loose) if (!o.made && Math.hypot(o.x - q.x, o.y - q.y) < o.r + r) { o.vx += clamp((q.x - p.x) * .3, -30, 30); o.vy += clamp((q.y - p.y) * .3, -30, 30); wake(); } /* pebbles roll out of the way */
  }
  const centre = q => ({ x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h });
  function liftRubber() {
    stroke = null; if (!rubbed?.size) { rubbed = null; return; }
    const gone = [...rubbed.keys()].filter(o => o.made && !left(o.canvas)); gone.forEach(o => { S.loose.splice(S.loose.indexOf(o), 1); o.el.remove(); });
    history1.push({ sheet: S, was: rubbed, gone }); if (history1.length > 30) history1.shift(); rubbed = null;
  }
  /* anything still showing? */
  function left(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 12) if (d[i] > 30) return true; return false; }
  function setRubber(on) { rubbing = on; view.classList.toggle('rubbing', on); $('#rubber').setAttribute('aria-pressed', on); all('#colours button').forEach((o, j) => o.setAttribute('aria-pressed', !on && crayon === j)); }

  /* is there crayon under this point? */
  function madeAt(m) {
    for (let i = S.loose.length - 1; i >= 0; i--) {
      const p = S.loose[i]; if (!p.made) continue;
      const x = m.x - p.x + p.w / 2, y = m.y - p.y + p.h / 2, r = 9 / cam.z; if (x < 0 || y < 0 || x > p.w || y > p.h) continue;
      const d = p.canvas.getContext('2d').getImageData((x - r) * p.res, (y - r) * p.res, Math.max(1, r * 2 * p.res), Math.max(1, r * 2 * p.res)).data;
      for (let k = 3; k < d.length; k += 16) if (d[k] > 40) return p;
    }
  }
  function choose(i) { crayon = i; setRubber(false); }
  function setDrawing(on) {
    drawing = on; view.classList.toggle('drawing', on); $('#paint').hidden = !on;
    $('#draw').setAttribute('aria-pressed', on);
  }
  $('#colours').innerHTML = COLOURS.map(([, c, n], i) => `<button type="button" style="--c:${c}" aria-label="${n}" aria-pressed="${!i}"></button>`).join('');
  all('#colours button').forEach((b, i) => b.onclick = () => choose(i));
  $('#draw').onclick = () => setDrawing(!drawing);
  $('#fat').onclick = () => { fat = !fat; $('#fat').setAttribute('aria-pressed', fat); };
  $('#undo').onclick = undo;
  $('#rubber').onclick = () => setRubber(!rubbing);
  $('#clear').onclick = () => { if (S.id === 'home') restoreQuote(); S.loose.filter(p => p.made).forEach(p => p.el.remove()); S.loose = S.loose.filter(p => !p.made); for (let i = history1.length; i--;) if (history1[i].sheet === S) history1.splice(i, 1); };

  /* ---------- the camera: the page as it stands, without the menu or the tools ---------- */
  /* a page's photos, logos and words, each just where it is on the screen */
  function setPage(g, k) {
    g.setTransform(k, 0, 0, k, 0, 0); g.textBaseline = 'alphabetic';
    const seen = r => r.width && r.right > 0 && r.left < W && r.bottom > 0 && r.top < H;
    for (const spot of S.region.querySelectorAll('.spot')) {
      const look = getComputedStyle(spot); if (look.visibility === 'hidden' || +look.opacity < .5 || !seen(spot.getBoundingClientRect())) continue;
      const z = spot.getBoundingClientRect().width / spot.offsetWidth;
      for (const i of spot.querySelectorAll('img')) {
        const r = i.getBoundingClientRect(); if (!seen(r)) continue;
        g.save(); if (spot.matches('.pic')) { g.beginPath(); g.roundRect ? g.roundRect(r.left, r.top, r.width, r.height, 4 * z) : g.rect(r.left, r.top, r.width, r.height); g.clip(); }
        g.drawImage(i, r.left, r.top, r.width, r.height); g.restore();
      }
      for (const c of spot.querySelectorAll('.moving-mark')) { const q = c.getBoundingClientRect(); g.drawImage(c, q.left, q.top, q.width, q.height); }
      const r = spot.querySelector('.raisin'); if (r?.draw) { const q = r.getBoundingClientRect(), u = q.width / 196; g.save(); g.translate(q.left, q.top); g.scale(u, u); g.translate(-284, -246); r.draw(g); g.restore(); }
      for (const i of spot.querySelectorAll('.when i')) {
        const r = i.getBoundingClientRect(), css = getComputedStyle(i), b = parseFloat(css.borderTopWidth) * z;
        g.beginPath(); g.ellipse(r.left + r.width / 2, r.top + r.height / 2, (r.width - b) / 2, (r.height - b) / 2, 0, 0, 7);
        if (b) { g.lineWidth = b; g.strokeStyle = css.borderTopColor; g.stroke(); } else { g.fillStyle = css.backgroundColor; g.fill(); }
      }
      const walk = document.createTreeWalker(spot, NodeFilter.SHOW_TEXT), range = document.createRange();
      for (let t; t = walk.nextNode();) {
        if (!t.data.trim()) continue;
        const css = getComputedStyle(t.parentElement), size = parseFloat(css.fontSize) * z, link = t.parentElement.closest('a,button'), marks = [];
        g.font = `${css.fontWeight} ${size}px ${css.fontFamily}`; const m = g.measureText('x'), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
        for (let i = 0; i < t.length; i++) {
          range.setStart(t, i); range.setEnd(t, i + 1); const r = range.getBoundingClientRect(); if (seen(r)) marks.push({ c: t.data[i], x: r.left, w: r.width, y: r.top + (r.height - up - down) / 2 + up });
        }
        const line = link && getComputedStyle(link), thick = line && !line.textDecorationLine.includes('underline') ? parseFloat(line.borderBottomWidth) * z : 0;
        if (thick) { const r = link.getBoundingClientRect(), high = thick * r.width / (link.offsetWidth * z); g.fillStyle = line.borderBottomColor; g.fillRect(r.left, r.bottom - high, r.width, high); } /* a clean line below the words */
        else if (link) { /* the underline, with a gap wherever a letter hangs through it */
          for (const a of marks) { g.fillStyle = css.color; g.fillRect(a.x - .2, a.y + size * .2, a.w + .4, size * .08); }
          g.lineWidth = size * .16; g.lineJoin = 'round'; g.strokeStyle = TINT[S.id];
          for (const a of marks) if (/[gjpqy,;@()]/.test(a.c)) { g.save(); g.beginPath(); g.rect(a.x - size, a.y + size * .19, a.w + size * 2, size * .1); g.clip(); g.strokeText(a.c, a.x, a.y); g.restore(); }
        }
        g.fillStyle = css.color; for (const a of marks) g.fillText(a.c, a.x, a.y);
      }
    }
  }
  function picture(plain) {
    const k = clamp(2400 / Math.max(W, H), dpr, 3), c = document.createElement('canvas'), g = c.getContext('2d'), z = cam.z * k;
    c.width = Math.round(W * k); c.height = Math.round(H * k); g.fillStyle = TINT[S.id]; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
    const put = (o, draw) => { g.setTransform(z, 0, 0, z, (o.x - cam.x) * z, (o.y - cam.y) * z); g.rotate((o.a || 0) * Math.PI / 180); draw(); };
    for (const p of S.loose) if (!p.made) put(p, () => {
      if (!plain) return g.drawImage(p.el, -p.w / 2, -p.h / 2, p.w, p.h);
      g.fillStyle = COLOURS[p.crayon][1]; g.beginPath(); g.ellipse(0, 0, p.w * .47, p.h * .47, 0, 0, 7); g.fill();
    });
    if (S.id !== 'home') setPage(g, k);
    else { const q = quote || drawQuote(); put(q, () => g.drawImage(q.canvas, -q.w / 2, -q.h / 2, q.w, q.h)); if (!quote) { q.el.remove(); $('#hello').classList.remove('gone'); } }
    for (const p of S.loose) if (p.made) put(p, () => g.drawImage(p.canvas, -p.w / 2, -p.h / 2, p.w, p.h));
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('empty')), 'image/png'));
  }
  /* inside a Claude preview files are saved through Claude; on the site itself by the browser, or a phone's share sheet */
  const keeper = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
  async function keep(blob) {
    const filename = 'curious-kind-drawing.png', file = new File([blob], filename, { type: 'image/png' });
    if (keeper) { const d = await keeper; if (!d) throw new Error('no downloads'); await d.save({ filename, data: blob }); return 'Saved'; }
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return 'Lovely!'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'Saved';
  }
  let shown = 0;
  $('#snap').onclick = async () => {
    const card = $('#print'), img = card.firstElementChild, say = card.lastElementChild, id = ++shown; $('#snap').disabled = true;
    try {
      let blob; try { blob = await picture(); } catch { blob = await picture(true); }
      if (!calm.matches) view.animate([{ filter: 'brightness(1.6)', opacity: .2 }, { filter: 'none', opacity: 1 }], 450);
      URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(blob); say.textContent = 'Snap!'; card.hidden = false;
      try { say.textContent = await keep(blob); }
      catch (e) { say.textContent = e.name === 'AbortError' || /declin|cancel|denied/i.test(e.code + e.message) ? 'Not saved' : 'Press and hold, or right-click, to save'; }
    } finally { $('#snap').disabled = false; }
    setTimeout(() => { if (id === shown) card.hidden = true; }, /hold/.test(say.textContent) ? 15000 : 4500);
  };

  /* ---------- the loop: runs only while something moves ---------- */
  let running = false, last = 0;
  function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    let busy = false;
    if (flight) {
      busy = true;
      if (follow() === 1) { drop(); paint(); redraw(); /* sharp the moment it arrives */ }
    } else if (!pointers.size && (Math.abs(vel.x) + Math.abs(vel.y) > .15 || beyond())) {
      const [l, r, t, b] = edges(), ms = clamp(now - last, 0, 40), x = coast('x', l, r, ms), y = coast('y', t, b, ms);
      if (!x && !y) vel.x = vel.y = 0; paint(x || y); busy = true;
    }
    if (step() || held) busy = true;
    last = now;
    if (busy) requestAnimationFrame(tick); else running = false;
  }

  /* ---------- hands ---------- */
  const pointers = new Map(); let moved = 0, pinch = null, trail = [], eaten = false;
  const at = e => ({ x: cam.x + e.clientX / cam.z, y: cam.y + e.clientY / cam.z }), glass = e => ({ x: e.clientX, y: e.clientY });
  const wipe = () => { if (rubbing && stroke) liftRubber(); stroke = null; ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, inkEl.width, inkEl.height); };
  view.addEventListener('pointerdown', e => {
    if (e.button) return;
    pointers.set(e.pointerId, glass(e)); halt(); eaten = false; if (!drawing) paint(true);
    if (pointers.size === 1) {
      moved = 0; trail = [];
      if (drawing) {
        view.setPointerCapture(e.pointerId);
        if (rubbing) { rubbed = new Map(); stroke = [glass(e)]; rubAway(stroke[0], stroke[0]); return; }
        const m = at(e), dip = S.loose.findLast(p => !p.made && Math.hypot(p.x - m.x, p.y - m.y) < p.r); if (dip) choose(dip.crayon); /* start on a pebble to draw in its colour */
        stroke = [glass(e)]; return; }
      held = e.target.loose || madeAt(at(e)) || null;
      if (held) { stay(held); held.vx = held.vy = 0; S.el.append(held.el); wake(); }
    } else { pinch = null; held = null; wipe(); }
  });
  addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) { if (!drawing && e.pointerType === 'mouse' && !document.querySelector('dialog[open]')) nudge(e); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (pinch) { const z = clamp(cam.z * d / pinch.d, lowZ(), MOST); raw.x += pinch.mx / cam.z - mx / z; raw.y += pinch.my / cam.z - my / z; cam.z = z; pull(); }
      pinch = { d, mx, my }; moved = 99; return;
    }
    if (stroke) { const c = e.getCoalescedEvents?.() || []; for (const v of c.length ? c : [e]) { const n = glass(v); rubbing ? rubAway(stroke.at(-1), n) : rubLine(stroke.at(-1), n); stroke.push(n); } return; }
    if (drawing) return;
    if (held) { held.vx = held.vx * .5 + dx / cam.z * .5; held.vy = held.vy * .5 + dy / cam.z * .5; held.x += dx / cam.z; held.y += dy / cam.z; if (!held.made) held.a += dx * .6; set(held); return; }
    if (moved > 5 && !view.classList.contains('grab')) { view.classList.add('grab'); view.setPointerCapture(e.pointerId); }
    /* on phones a mostly vertical swipe moves straight up and down, like scrolling */
    const sway = narrow && Math.abs(dy) > Math.abs(dx) * 1.6 ? 0 : 1;
    const x = cam.x, y = cam.y; raw.x -= dx * sway / cam.z; raw.y -= dy / cam.z; pull();
    trail.push({ t: e.timeStamp, dx: (x - cam.x) * cam.z, dy: (y - cam.y) * cam.z }); if (trail.length > 6) trail.shift();
  });
  function up(e) {
    if (!pointers.delete(e.pointerId)) return;
    pinch = null; view.classList.remove('grab');
    if (stroke) rubbing ? liftRubber() : lift();
    if (held) { eaten = true; if (moved < 5 && !held.made && !calm.matches) { held.vx = rnd(-9, 9); held.vy = -14; } }
    else if (!drawing && !pointers.size && !calm.matches) {
      const r = trail.filter(q => e.timeStamp - q.t < 90), span = r.length > 1 ? r.at(-1).t - r[0].t : 0;
      if (span) { vel.x = clamp(r.reduce((s, q) => s + q.dx, 0) / span * 16, -60, 60); vel.y = clamp(r.reduce((s, q) => s + q.dy, 0) / span * 16, -60, 60); }
    }
    if (held?.made) { held.vx = clamp(held.vx, -22, 22); held.vy = clamp(held.vy, -22, 22); }
    held = null; wake();
  }
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  function nudge(e) {
    const vx = clamp(e.movementX / cam.z, -40, 40), vy = clamp(e.movementY / cam.z, -40, 40); if (Math.abs(e.movementX) + Math.abs(e.movementY) < 7) return; /* slow hands can pick a pebble up; quick ones knock it */
    const m = at(e); let hit = false;
    for (const p of S.loose) if (!p.made && Math.hypot(p.x - m.x, p.y - m.y) < p.r + 10) { p.vx += vx * .35; p.vy += vy * .35; hit = true; }
    if (hit) wake();
  }
  view.addEventListener('dragstart', e => e.preventDefault());
  /* a title opens its project; a picture comes closer; the same again goes back a step */
  function press(spot) {
    const whole = spot?.closest('article');
    if (whole && (near === spot || !whole.contains(near))) zoomTo(whole);
    else if (whole && !spot.matches('.pic')) near === whole ? zoomOut() : zoomTo(whole);
    else if (spot && near !== spot) zoomTo(spot);
    else if (near || Math.abs(cam.z / homeZ() - 1) > .05) zoomOut();
  }
  view.addEventListener('click', e => {
    if (e.detail && (moved > 6 || drawing || eaten)) { e.preventDefault(); e.stopPropagation(); moved = 0; eaten = false; return; }
    if (e.target.closest('a,footer')) return;
    press(e.target.closest('.spot:not(.still)'));
  }, true);
  view.addEventListener('wheel', e => {
    e.preventDefault(); const k = e.deltaMode === 1 ? 32 : 1;
    if (e.ctrlKey || e.metaKey) { halt(); zoomAt(cam.z * Math.exp(-clamp(e.deltaY * k, -60, 60) * .01), e.clientX, e.clientY); paint(); return; }
    if (flight || !beyond()) halt();
    const s = e.shiftKey && !e.deltaX, [l, r, t, b] = edges();
    /* free up to the edge; what is left over nudges the spring in `coast`, less and less the further out it is */
    const push = (a, d, lo, hi) => {
      const p = cam[a], to = p + d; if (calm.matches) { cam[a] = clamp(to, lo, hi); return; }
      cam[a] = p < lo || p > hi ? p : clamp(to, lo, hi); const spare = to - cam[a], o = p < lo ? lo - p : p > hi ? p - hi : 0;
      vel[a] = clamp(vel[a] - spare * cam.z * .17 * Math.max(0, 1 - o * cam.z / 110) ** 2, -34, 34);
    };
    push('x', (s ? e.deltaY : e.deltaX) * k / cam.z, l, r); push('y', (s ? 0 : e.deltaY) * k / cam.z, t, b);
    paint(true); wake();
  }, { passive: false });
  ['gesturestart', 'gesturechange'].forEach(n => addEventListener(n, e => e.preventDefault(), { passive: false }));

  const zoomBy = f => { const z = clamp((flight?.to.z || cam.z) * f, lowZ(), MOST); fly({ z, x: cam.x + W / cam.z / 2 - W / z / 2, y: cam.y + H / cam.z / 2 - H / z / 2 }, 350); };
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && drawing) { e.preventDefault(); return undo(); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.spot:not(a,button)')) { e.preventDefault(); press(e.target); return; }
    const s = 160 / cam.z, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s], PageDown: [0, H * .8 / cam.z], PageUp: [0, -H * .8 / cam.z] }[e.key];
    if (m) { e.preventDefault(); const o = flight ? flight.to : cam; fly({ z: o.z, x: o.x + m[0], y: o.y + m[1] }, 300); }
    else if (e.key === '+' || e.key === '=') zoomBy(1.4); else if (e.key === '-') zoomBy(1 / 1.4);
    else if (e.key === 'Escape') drawing ? setDrawing(false) : zoomOut();
  });

  /* ---------- getting around ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
    e.preventDefault(); setDrawing(false);
    if (location.hash !== a.hash) try { history.pushState(null, '', a.hash); } catch { /* preview frames may refuse */ }
    goTo(a.hash);
  });
  addEventListener('popstate', () => goTo(location.hash)); addEventListener('hashchange', () => goTo(location.hash));
  /* Safari also marks focus after a tap: `tapped` keeps the pink ring, and the canvas following it, for the keyboard */
  addEventListener('pointerdown', () => root.classList.add('tapped'), true);
  addEventListener('keydown', e => { if (e.key === 'Tab') root.classList.remove('tapped'); }, true);
  /* keyboard focus brings the canvas along */
  world.addEventListener('focusin', e => {
    if (root.classList.contains('tapped') || !e.target.matches(':focus-visible')) return;
    const s = e.target.closest('.spot:not(.still,.name)'); if (s && near !== s && near !== s.closest('article')) zoomTo(s, 500);
  });

  let size = 0, touched = false;
  ['pointerdown', 'wheel', 'keydown'].forEach(n => addEventListener(n, () => touched = true, { capture: true, passive: true }));
  function start() {
    inkEl.width = view.clientWidth * dpr; inkEl.height = view.clientHeight * dpr;
    if (size === innerWidth && narrow) { H = view.clientHeight; paint(); return; } /* a phone's address bar sliding away */
    const first = !size; size = innerWidth; const was = place; restoreQuote(); layout();
    if (first) goTo(location.hash || '#home', true); else { show(was); scatter(S); zoomOut(0); }
  }
  start(); addEventListener('resize', start);
  document.fonts?.ready.then(() => { if (!touched) { layout(); goTo(location.hash || '#home', true); } });
})();
