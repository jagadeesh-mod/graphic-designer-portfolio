/* Draws the name in <h1 data-name="…"> as live curves that can be pulled about.
   To change the name, edit data-name and the text in index.html. Nothing else. */
(function () {
  var h1 = document.querySelector('[data-name]');
  if (!h1 || !window.GLYPHS) return;

  var NS = 'http://www.w3.org/2000/svg';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = matchMedia('(max-width: 760px)');
  var tools = document.querySelector('.tools');
  var name = h1.dataset.name;
  var X = 0, Y = 1, IX = 2, IY = 3, OX = 4, OY = 5, SMOOTH = 6;

  function el(tag, cls, parent) {
    var e = document.createElementNS(NS, tag);
    if (cls) e.setAttribute('class', cls);
    if (parent) parent.appendChild(e);
    return e;
  }
  function copy(cs) { return cs.map(function (c) { return c.map(function (n) { return n.slice(); }); }); }

  // lay the letters out
  var letters = [], pen = 0, prev = '';
  Array.from(name).forEach(function (ch) {
    var g = GLYPHS[ch]; if (!g) return;
    pen += KERN[prev + ch] || 0;
    var cs = copy(g[1]);
    cs.forEach(function (c) { c.forEach(function (n) { n[X] += pen; if (n[IX] !== null) n[IX] += pen; if (n[OX] !== null) n[OX] += pen; }); });
    if (cs.length) letters.push({ home: cs, now: copy(cs) });
    pen += g[0]; prev = ch;
  });
  if (!letters.length) return;

  function bounds(key) {
    var b = [1e9, 1e9, -1e9, -1e9];
    letters.forEach(function (l) { l[key].forEach(function (c) { c.forEach(function (n) {
      b[0] = Math.min(b[0], n[X]); b[1] = Math.min(b[1], n[Y]); b[2] = Math.max(b[2], n[X]); b[3] = Math.max(b[3], n[Y]);
    }); }); });
    return b;
  }
  var box = bounds('home');

  h1.innerHTML = '<span class="sr"></span>';
  h1.firstChild.textContent = name;
  var svg = el('svg', '', h1); svg.setAttribute('aria-hidden', 'true');
  var stage = el('g', '', svg);
  letters.forEach(function (l, i) {
    l.g = el('g', 'letter', stage); l.g.style.setProperty('--i', i);
    ['grab', 'body', 'line', 'arms', 'nodes', 'knobs'].forEach(function (k) { l[k] = el('path', k, l.g); });
    l.line.setAttribute('pathLength', 1);
    l.g.__l = l;
  });
  var near = el('path', 'near', stage);
  var unit = 1; // drawing units per screen pixel

  function f(v) { return Math.round(v * 10) / 10; }
  function outline(cs) {
    return cs.map(function (c) {
      var d = 'M' + f(c[0][X]) + ' ' + f(c[0][Y]);
      for (var i = 1; i <= c.length; i++) {
        var a = c[i - 1], b = c[i % c.length];
        if (a[OX] === null && b[IX] === null) { if (i < c.length) d += 'L' + f(b[X]) + ' ' + f(b[Y]); }
        else d += 'C' + [a[OX] === null ? a[X] : a[OX], a[OX] === null ? a[Y] : a[OY], b[IX] === null ? b[X] : b[IX], b[IX] === null ? b[Y] : b[IY], b[X], b[Y]].map(f).join(' ');
      }
      return d + 'Z';
    }).join('');
  }
  function square(x, y, px) { var s = px * unit; return 'M' + f(x - s / 2) + ' ' + f(y - s / 2) + 'h' + f(s) + 'v' + f(s) + 'h' + f(-s) + 'Z'; }
  function dot(x, y, px) { var r = px * unit / 2; return 'M' + f(x - r) + ' ' + f(y) + 'a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(2 * r) + ' 0a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(-2 * r) + ' 0Z'; }
  function draw(l) {
    var d = outline(l.now), nodes = '', arms = '', knobs = '';
    l.now.forEach(function (c) { c.forEach(function (n) {
      nodes += square(n[X], n[Y], narrow.matches ? 3.6 : 5.5);
      [[IX, IY], [OX, OY]].forEach(function (h) {
        if (n[h[0]] === null) return;
        arms += 'M' + f(n[X]) + ' ' + f(n[Y]) + 'L' + f(n[h[0]]) + ' ' + f(n[h[1]]);
        knobs += dot(n[h[0]], n[h[1]], 6.5);
      });
    }); });
    l.body.setAttribute('d', d); l.line.setAttribute('d', d); l.grab.setAttribute('d', d);
    l.nodes.setAttribute('d', nodes); l.arms.setAttribute('d', arms); l.knobs.setAttribute('d', knobs);
  }
  function fit() {
    var w = box[2] - box[0], h = box[3] - box[1];
    if (narrow.matches) { // small screens: the name runs down the page like a book spine
      svg.setAttribute('viewBox', [-box[3], box[0], h, w].join(' ')); stage.setAttribute('transform', 'rotate(90)');
      svg.style.aspectRatio = h + '/' + w;
      unit = w / svg.getBoundingClientRect().height;
    } else {
      svg.setAttribute('viewBox', [box[0], box[1], w, h].join(' ')); stage.removeAttribute('transform');
      svg.style.aspectRatio = w + '/' + h;
      unit = w / svg.getBoundingClientRect().width;
    }
    letters.forEach(draw);
  }
  fit();
  addEventListener('resize', fit);

  // pointing
  var on = null, drag = null, touched = false;
  function select(l) {
    if (on === l) return;
    if (on) on.g.classList.remove('on');
    on = l;
    if (l) { l.g.classList.add('on'); stage.insertBefore(l.g, near); }
    else near.setAttribute('d', '');
  }
  function at(e) { var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(stage.getScreenCTM().inverse()); return [p.x, p.y]; }
  function closest(l, p, reach) {
    var best = null, bd = reach * unit;
    l.now.forEach(function (c) { c.forEach(function (n) {
      var d = Math.hypot(n[X] - p[0], n[Y] - p[1]) - 3 * unit; // a point wins a tie with its handles
      if (d < bd) { bd = d; best = { n: n, x: X, y: Y }; }
      [[IX, IY], [OX, OY]].forEach(function (h) {
        if (n[h[0]] === null) return;
        var k = Math.hypot(n[h[0]] - p[0], n[h[1]] - p[1]);
        if (k < bd) { bd = k; best = { n: n, x: h[0], y: h[1] }; }
      });
    }); });
    return best;
  }
  function mark(b) { near.setAttribute('d', !b ? '' : b.x === X ? square(b.n[X], b.n[Y], 10) : dot(b.n[b.x], b.n[b.y], 11)); }
  function shift(n, dx, dy) { n[X] += dx; n[Y] += dy; if (n[IX] !== null) { n[IX] += dx; n[IY] += dy; } if (n[OX] !== null) { n[OX] += dx; n[OY] += dy; } }
  function pull(b, dx, dy) {
    var n = b.n;
    if (b.x === X) return shift(n, dx, dy);
    n[b.x] += dx; n[b.y] += dy;
    var ox = b.x === IX ? OX : IX, oy = ox + 1;
    if (n[SMOOTH] && n[ox] !== null) { // keep a smooth point smooth: the far handle turns with this one
      var len = Math.hypot(n[ox] - n[X], n[oy] - n[Y]), vx = n[X] - n[b.x], vy = n[Y] - n[b.y], v = Math.hypot(vx, vy) || 1;
      n[ox] = n[X] + vx / v * len; n[oy] = n[Y] + vy / v * len;
    }
  }
  function letterAt(e, p) {
    var g = e.target.closest && e.target.closest('.letter');
    if (g && !(on && g === on.g)) return g.__l;
    if (on && closest(on, p, 26)) return on;
    if (g) return g.__l;
    var best = null, bd = 34 * unit;
    letters.forEach(function (l) { l.now.forEach(function (c) { c.forEach(function (n) { var d = Math.hypot(n[X] - p[0], n[Y] - p[1]); if (d < bd) { bd = d; best = l; } }); }); });
    return best;
  }

  svg.addEventListener('pointermove', function (e) {
    var p = at(e);
    if (drag) {
      var dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; drag.p = p;
      if (drag.b) { pull(drag.b, dx, dy); mark(drag.b); }
      else drag.l.now.forEach(function (c) { c.forEach(function (n) { shift(n, dx, dy); }); });
      draw(drag.l); tools.classList.add('changed');
      return;
    }
    if (e.pointerType === 'touch') return;
    var l = letterAt(e, p); select(l);
    var b = l && closest(l, p, 24); mark(b);
    svg.style.cursor = b ? 'grab' : l ? 'move' : '';
  });
  svg.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    touched = true; stopDemo();
    var p = at(e), l = letterAt(e, p);
    if (e.pointerType === 'touch' && l !== on) return; // first tap selects, so the page still scrolls
    if (!l) return;
    e.preventDefault(); select(l);
    var b = closest(l, p, e.pointerType === 'touch' ? 32 : 24);
    drag = { l: l, b: b, p: p }; mark(b);
    svg.setPointerCapture(e.pointerId); svg.style.cursor = 'grabbing';
  });
  svg.addEventListener('click', function (e) { if (!drag) select(letterAt(e, at(e))); });
  function drop() { drag = null; svg.style.cursor = ''; }
  svg.addEventListener('pointerup', function () { setTimeout(drop); });
  svg.addEventListener('pointercancel', drop);
  svg.addEventListener('pointerleave', function (e) { if (!drag && e.pointerType !== 'touch') select(null); });

  // put it back, save it
  var running = 0;
  function settle(l, ms) {
    var from = copy(l.now), t0 = performance.now(), id = ++running;
    if (calm) { l.now = copy(l.home); draw(l); return; }
    (function step(t) {
      var k = Math.min(1, Math.max(0, (t - t0) / ms)), s = k === 1 ? 1 : 1 - Math.exp(-6.5 * k) * Math.cos(11 * k);
      if (drag && drag.l === l) return;
      l.now = from.map(function (c, i) { return c.map(function (n, j) { return n.map(function (v, m) { return v === null || m === SMOOTH ? v : v + (l.home[i][j][m] - v) * s; }); }); });
      draw(l); if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  if (tools) {
    tools.querySelector('[data-reset]').addEventListener('click', function () { select(null); letters.forEach(function (l) { settle(l, 900); }); tools.classList.remove('changed'); });
    tools.querySelector('[data-save]').addEventListener('click', function () {
      var b = bounds('now'), m = 60;
      var s = '<svg xmlns="' + NS + '" viewBox="' + [b[0] - m, b[1] - m, b[2] - b[0] + 2 * m, b[3] - b[1] + 2 * m].map(f).join(' ') + '">' + letters.map(function (l) { return '<path d="' + outline(l.now) + '"/>'; }).join('') + '</svg>';
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); a.download = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-redrawn.svg'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }

  // on arrival: draw the outline, ink it, then show one point being pulled
  var demo = null;
  function stopDemo() { if (demo) { demo.stop = true; if (demo.ghost) demo.ghost.remove(); if (demo.l) settle(demo.l, 500); demo = null; } }
  if (calm) return;
  svg.classList.add('drawing');
  setTimeout(function () { svg.classList.remove('drawing'); }, 1900);
  setTimeout(function () {
    if (touched || on || document.hidden || scrollY > 200) return;
    var l = letters[Math.min(2, letters.length - 1)], b = null;
    l.now.forEach(function (c) { c.forEach(function (n) { if (!b || n[Y] < b.n[Y]) b = { n: n, x: X, y: Y }; }); });
    var g = el('g', 'ghost', stage), a = el('path', '', g), me = demo = { l: l, ghost: g };
    a.setAttribute('d', 'M0 0V17L4.4 13.2L7.4 20L10.4 18.7L7.5 12H13.2Z'); a.setAttribute('fill', '#fff'); a.setAttribute('stroke', '#000'); a.setAttribute('stroke-width', '1.2');
    var sx = b.n[X], sy = b.n[Y], t0 = performance.now(), last = [0, 0], picked = false;
    function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
    (function step(t) {
      if (me.stop) return;
      var s = (t - t0) / 1000, come = ease(s / .8), tug = ease((s - 1) / .8);
      var ox = (1 - come) * 260 + tug * 150, oy = (1 - come) * 420 - tug * 190;
      if (come === 1 && !picked) { picked = true; select(l); }
      if (tug > 0) { pull(b, 150 * tug - last[0], -190 * tug - last[1]); last = [150 * tug, -190 * tug]; draw(l); mark(b); }
      g.setAttribute('transform', 'translate(' + (sx + ox) + ' ' + (sy + oy) + ')' + (narrow.matches ? ' rotate(-90)' : '') + ' scale(' + unit + ')');
      if (s < 2.3) return requestAnimationFrame(step);
      g.remove(); demo = null; select(null); settle(l, 1000);
    })(t0);
  }, 2100);
})();
