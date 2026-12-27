/* The snailbird in the menu collects colour balls: each one rolls up, is tossed over its back and becomes a patch on the shell.
   Once the shell is full it gives a hop, rests, and starts again. Still for anyone who asks their device for less motion. */
(async () => {
  const img = document.querySelector('#nav .mark img'), NS = 'http://www.w3.org/2000/svg'; if (!img || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  let svg; try { svg = new DOMParser().parseFromString(await (await fetch(img.getAttribute('src'))).text(), 'image/svg+xml').documentElement; } catch { return; } /* the plain logo stays */
  if (svg.nodeName !== 'svg') return;
  svg = document.importNode(svg, true); svg.setAttribute('aria-hidden', 'true'); img.replaceWith(svg);
  const wait = ms => new Promise(r => setTimeout(r, ms)), make = (n, o) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); return e; };
  /* the bird and its outline move as one; the shell's colours are split into single patches */
  const bird = make('g', {}); bird.append(...svg.childNodes); svg.append(bird); bird.style.cssText = 'transform-box:fill-box;transform-origin:35% 100%';
  const spots = [];
  for (const p of [...bird.querySelectorAll('path')].slice(6, 16)) {
    if (p.getAttribute('fill') === '#f499bd') continue;
    for (const d of p.getAttribute('d').split(/(?=M)/).filter(d => d.trim())) {
      const s = make('path', { d, fill: p.getAttribute('fill') }); p.before(s); const b = s.getBBox(); if (b.width < 6) { s.remove(); continue; }
      s.style.cssText = 'transform-box:fill-box;transform-origin:center'; spots.push({ s, x: b.x + b.width / 2, y: b.y + b.height / 2, c: p.getAttribute('fill') });
    }
    p.remove();
  }
  const ball = make('ellipse', { rx: 17, ry: 19 }); ball.style.cssText = 'opacity:0;transform-box:fill-box;transform-origin:center'; svg.append(ball);
  const go = (el, frames, duration, easing = 'ease-out', delay = 0) => el.animate(frames, { duration, easing, delay, fill: 'both' }).finished;
  const lean = (a, y = 0) => ({ transform: `translateY(${y}px) rotate(${a}deg)` });
  async function collect({ s, x, y, c }) {
    ball.setAttribute('fill', c);
    const at = (X, Y, k = 1, o = 1) => ({ transform: `translate(${X}px,${Y}px) scale(${k})`, opacity: o });
    await Promise.all([go(ball, [at(300, 738, .4, 0), at(328, 738, 1, 1), at(352, 738)], 620, 'ease-out'), go(bird, [lean(0), lean(-7, 3)], 420, 'ease-in-out', 260)]);
    /* over the back in an arc, down on to its place */
    const top = 560, arc = [...Array(13)].map((_, i) => { const t = i / 12, u = 1 - t; return at(u * u * u * 352 + 3 * u * u * t * 352 + 3 * u * t * t * x + t * t * t * x, u * u * u * 738 + 3 * u * u * t * (top - 40) + 3 * u * t * t * (top - 40) + t * t * t * y); });
    go(bird, [lean(-7, 3), lean(4, -4), lean(0)], 620, 'ease-in-out');
    await go(ball, arc, 640, 'linear');
    ball.getAnimations().forEach(a => a.cancel());
    await go(s, [{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1.18)', opacity: 1, offset: .55 }, { transform: 'scale(1)', opacity: 1 }], 320);
  }
  const seen = async () => { while (document.hidden || document.querySelector('dialog[open]') || document.documentElement.classList.contains('flying')) await wait(300); };
  /* it holds still while the canvas is moving, which leaves the browser free for that */
  addEventListener('fly', () => svg.getAnimations({ subtree: true }).forEach(a => a.playState === 'running' && a.pause()));
  addEventListener('land', () => svg.getAnimations({ subtree: true }).forEach(a => a.playState === 'paused' && a.play()));
  await wait(2500);
  for (;;) {
    await seen();
    await Promise.all(spots.map(({ s }, i) => go(s, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], 260, 'ease-in', i * 35)));
    for (const o of [...spots].sort(() => Math.random() - .5)) { await seen(); await collect(o); await wait(260); }
    await go(bird, [lean(0), lean(-5, 6), lean(4, -26), lean(0, 4), lean(-3, -12), lean(0)], 900, 'ease-in-out');
    await wait(9000);
  }
})();
