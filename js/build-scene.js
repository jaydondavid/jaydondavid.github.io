/* Scroll-driven scene: the team marks up one big sheet, which becomes the tools.
   Real DOM and CSS 3D, driven by scroll position. No libraries. */
(function () {
  'use strict';
  var sec = document.getElementById('build');
  if (!sec) return;
  var stage = sec.querySelector('.build-stage');
  var scene = sec.querySelector('.b-scene');
  var c1 = sec.querySelector('.b-one'), c2 = sec.querySelector('.b-two');
  var shTable = c1.querySelector('.b-sh-t'), shCard = c1.querySelector('.b-sh-c'), cover = c1.querySelector('.b-cover');
  var shot = sec.querySelector('.b-shot');
  var zone = sec.querySelector('.b-zone'), route = sec.querySelector('.b-route path');
  var heads = toArr(sec.querySelectorAll('.b-head'));
  var avs = toArr(sec.querySelectorAll('.b-av'));
  var tags = avs.map(function (a) { return a.querySelector('em'); });
  var notes = toArr(sec.querySelectorAll('.b-note'));
  var labels = toArr(sec.querySelectorAll('.b-label'));
  var team = sec.querySelector('.b-team');
  var c3 = sec.querySelector('.b-new'), cta = sec.querySelector('.b-cta');
  var ov = sec.querySelector('.b-ov');
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function toArr(n) { return Array.prototype.slice.call(n); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function eio(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { if (t <= 0) return 0; if (t >= 1) return 1; var c = 1.7, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; }
  function lcs(a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), s: lerp(a.s, b.s, t), th: lerp(a.th, b.th, t) }; }

  // Pins: position on the plan (0 to 1), colour, who places it, and its note (if any)
  var PINS = [
    [0.17, 0.32, '#ff3b30', 0], [0.62, 0.2, '#0071e3', 2], [0.45, 0.62, '#34c759', 3],
    [0.82, 0.55, '#ff9500', 1], [0.3, 0.82, '#af52de', 4], [0.72, 0.8, '#ff9500', 1]
  ];
  function pinTime(k) { return 0.29 + k * 0.03; }
  // Where each person stands around the sheet (outside its edges)
  var EDGE = [[-0.08, 0.42], [0.28, -0.13], [0.7, -0.13], [1.08, 0.5], [0.2, 1.14]];
  var EDGE_P = [[0.1, 1.15], [0.28, -0.13], [0.7, -0.13], [0.9, 1.15], [0.5, 1.17]];

  var pinEls = PINS.map(function (p) {
    var el = document.createElement('i'); el.className = 'b-pin'; el.style.background = p[2]; ov.insertBefore(el, ov.firstChild); return el;
  });
  var noteFor = notes.map(function (n) { return +n.getAttribute('data-pin'); });

  var CW = 1032, CH = 657; // card size in its own units
  var W = 0, H = 0, L = {}, target = 0, prog = 0, raf = 0, last = 0, inView = false, still = false, clock = 0;
  var noteSize = [], labelSize = [], teamW = 0;

  /* ---------- layout ---------- */
  function layout() {
    var r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    var portrait = W / H < 0.9;
    L.portrait = portrait;
    L.P = Math.max(1100, W * 1.05); L.ox = W / 2; L.oy = H * 0.52;
    scene.style.perspective = L.P + 'px';
    scene.style.perspectiveOrigin = L.ox + 'px ' + L.oy + 'px';

    var tw = portrait ? W * 0.92 : Math.min(W * 0.58, 860);
    L.table = { x: W / 2, y: H * (portrait ? 0.56 : 0.63), s: tw / CW, th: (portrait ? 32 : 40) * Math.PI / 180 };
    L.start = { x: W / 2, y: H * 1.35, s: tw / CW * 0.8, th: 72 * Math.PI / 180 };

    // the arc the team stands in at the start
    var sp = Math.min(150, W / 5.4);
    L.arc = avs.map(function (a, i) {
      if (portrait) return i < 3 ? [W / 2 + (i - 1) * Math.min(120, W * 0.3), H * 0.47] : [W / 2 + (i - 3.5) * Math.min(120, W * 0.3), H * 0.63];
      return [W / 2 + (i - 2) * sp, H * 0.58 + (2 - Math.abs(i - 2)) * 14];
    });
    L.edge = portrait ? EDGE_P : EDGE;
    L.avTable = portrait ? 0.62 : 0.82;

    // final layout of the two tool cards, under the headline
    var hb = 0;
    heads.slice(0, 4).forEach(function (h) { var b = h.getBoundingClientRect(); hb = Math.max(hb, b.bottom - r.top); });
    var top = hb + (portrait ? 22 : 40), cw, ch;
    var top5 = heads[4].getBoundingClientRect().bottom - r.top + (portrait ? 22 : 36);
    var ctaH = cta.offsetHeight, ctaW = cta.offsetWidth;
    if (!portrait) {
      var gap = 28;
      cw = Math.min(560, (W - 80 - gap) / 2);
      cw = Math.min(cw, (H - top - 150) * CW / CH);
      ch = cw * CH / CW;
      L.card1 = { x: W / 2 - gap / 2 - cw / 2, y: top + ch / 2, s: cw / CW, th: 0 };
      L.card2 = { x: W / 2 + gap / 2 + cw / 2, y: top + ch / 2, s: cw / CW, th: 0 };
      L.lab = [[L.card1.x, top + ch + 16], [L.card2.x, top + ch + 16]];
      L.teamY = top + ch + 92;
    } else {
      var lab = 52;
      cw = Math.min(W - 40, 460); ch = cw * CH / CW;
      var need = 2 * ch + 2 * lab + 66;
      if (need > H - top - 12) { ch = (H - top - 12 - 2 * lab - 66) / 2; cw = ch * CW / CH; }
      L.card1 = { x: W / 2, y: top + ch / 2, s: cw / CW, th: 0 };
      L.card2 = { x: W / 2, y: top + ch + lab + 10 + ch / 2, s: cw / CW, th: 0 };
      L.lab = [[W / 2, top + ch + 8], [W / 2, top + 2 * ch + lab + 18]];
      L.teamY = top + 2 * ch + 2 * lab + 22;
    }
    // last beat: the two tools step aside for a third, empty one
    if (!portrait) {
      var g5 = 24, cw5 = Math.min(420, (W - 80 - 2 * g5) / 3);
      cw5 = Math.min(cw5, (H - top5 - 70 - 16 - ctaH - 60) * CW / CH);
      var ch5 = cw5 * CH / CW, y5 = top5 + ch5 / 2, s5 = cw5 / CW;
      L.c1b = { x: W / 2 - cw5 - g5, y: y5, s: s5, th: 0 };
      L.c2b = { x: W / 2, y: y5, s: s5, th: 0 };
      L.c3 = { x: W / 2 + cw5 + g5, y: y5, s: s5, th: 0 };
      L.lab5 = [[L.c1b.x, top5 + ch5 + 14], [L.c2b.x, top5 + ch5 + 14]];
      L.ctaY = top5 + ch5 + 86;
    } else {
      var cw3 = Math.min(W - 40, 440), ch3 = cw3 * CH / CW;
      if (ch3 + 40 + ctaH > H - top5 - 16) { ch3 = H - top5 - 16 - 40 - ctaH; cw3 = ch3 * CW / CH; }
      L.c1b = { x: L.card1.x, y: L.card1.y - 80, s: L.card1.s * 0.9, th: 0 };
      L.c2b = { x: L.card2.x, y: L.card2.y - 80, s: L.card2.s * 0.9, th: 0 };
      L.c3 = { x: W / 2, y: top5 + ch3 / 2, s: cw3 / CW, th: 0 };
      L.lab5 = [[L.lab[0][0], L.lab[0][1] - 80], [L.lab[1][0], L.lab[1][1] - 80]];
      L.ctaY = top5 + ch3 + 28;
    }
    L.ctaX = W / 2 - ctaW / 2;
    L.row5 = avs.map(function (a, i) { return [L.c3.x + (i - 2) * 30, L.c3.y + CH * L.c3.s * 0.25]; });
    noteSize = notes.map(function (n) { return [n.offsetWidth, n.offsetHeight]; });
    labelSize = labels.map(function (n) { return [n.offsetWidth, n.offsetHeight]; });
    teamW = team.offsetWidth;
    var gw = 40 + 4 * 30 + 14 + teamW, gx = W / 2 - gw / 2;
    L.row = avs.map(function (a, i) { return [gx + 20 + i * 30, L.teamY + 20]; });
    L.teamX = gx + 40 + 4 * 30 + 14;
  }

  /* ---------- projection of a point on the main sheet ---------- */
  function pt(cs, u, v) {
    var dx = (u - 0.5) * 1000, dy = (v - 0.5) * 625;
    var X = cs.x + cs.s * dx, Y = cs.y + cs.s * dy * Math.cos(cs.th), Z = cs.s * dy * Math.sin(cs.th);
    var k = L.P / (L.P - Z);
    return [L.ox + (X - L.ox) * k, L.oy + (Y - L.oy) * k, k * cs.s];
  }
  function cardTf(el, cs, op) {
    el.style.transform = 'translate3d(' + (cs.x - CW / 2).toFixed(2) + 'px,' + (cs.y - CH / 2).toFixed(2) + 'px,0) rotateX(' + cs.th.toFixed(4) + 'rad) scale(' + cs.s.toFixed(4) + ')';
    el.style.opacity = op.toFixed(3);
  }

  /* ---------- one frame ---------- */
  function render(P) {
    // the story runs over the first 80% of the scroll; the last part asks the question
    var p = Math.min(1, P / 0.8);
    var r5 = eio(ss(0.82, 0.94, P)), n3 = eio(ss(0.86, 0.97, P)), port = L.portrait;
    var C1 = lcs(L.card1, L.c1b, r5), C2 = lcs(L.card2, L.c2b, r5);
    // headlines
    var WIN = [[-1, 0, 0.15, 0.19], [0.18, 0.22, 0.46, 0.5], [0.49, 0.53, 0.66, 0.7], [0.7, 0.75, 9, 9], [9, 9, 9, 9]];
    heads.forEach(function (h, i) {
      var w = WIN[i], o = ss(w[0], w[1], p) * (1 - ss(w[2], w[3], p));
      if (i === 3) o *= 1 - ss(0.81, 0.85, P);
      if (i === 4) o = ss(0.85, 0.9, P);
      h.style.opacity = o.toFixed(3);
      h.style.transform = 'translateY(' + ((1 - o) * (p > w[1] ? -14 : 14)).toFixed(1) + 'px)';
    });

    // the sheet rises, settles like a table, then flattens into the first tool card
    var rise = eio(ss(0.08, 0.26, p)), flat = eio(ss(0.54, 0.68, p));
    var cs = lcs(lcs(L.start, L.table, rise), C1, flat);
    cardTf(c1, cs, ss(0.08, 0.15, p) * (port ? 1 - r5 : 1));
    shTable.style.opacity = (1 - flat).toFixed(3);
    shCard.style.opacity = flat.toFixed(3);
    cover.style.transform = 'scaleY(' + (1 - ss(0.16, 0.3, p)).toFixed(4) + ')';
    shot.style.opacity = ss(0.6, 0.68, p).toFixed(3);
    zone.style.transform = 'scaleX(' + ss(0.4, 0.46, p).toFixed(3) + ')';
    zone.style.opacity = (1 - ss(0.56, 0.6, p)).toFixed(3);
    route.style.strokeDashoffset = (1 - ss(0.44, 0.53, p)).toFixed(4);
    route.style.opacity = (1 - ss(0.56, 0.6, p)).toFixed(3);

    // the second tool slides out from behind the first
    var two = eio(ss(0.66, 0.8, p));
    var cs2 = lcs({ x: L.card1.x, y: L.card1.y, s: L.card1.s * 0.92, th: 0 }, C2, two);
    cardTf(c2, cs2, ss(0.66, 0.7, p) * (port ? 1 - r5 : 1));
    // and a third, empty one for the visitor's team
    cardTf(c3, { x: L.c3.x, y: L.c3.y + (1 - n3) * 40, s: L.c3.s * lerp(0.9, 1, n3), th: 0 }, ss(0.86, 0.92, P));

    // pins drop onto the plan
    var pinPos = PINS.map(function (q, k) {
      var a = pt(cs, q[0], q[1]), t = pinTime(k), drop = ss(t - 0.006, t + 0.012, p);
      var depth = clamp(a[2] / L.table.s, 0.7, 1.4);
      var el = pinEls[k];
      el.style.opacity = (Math.min(1, drop * 3) * (1 - ss(0.58, 0.63, p))).toFixed(3);
      el.style.transform = 'translate3d(' + a[0].toFixed(1) + 'px,' + (a[1] - (1 - drop) * 46).toFixed(1) + 'px,0) scale(' + (back(drop) * depth).toFixed(3) + ')';
      return a;
    });

    // notes pop up above their pins, then fold away
    notes.forEach(function (n, j) {
      var k = noteFor[j], t = pinTime(k), a = pinPos[k];
      var pop = back(ss(t + 0.012, t + 0.034, p)) * (1 - ss(Math.min(t + 0.085, 0.5), Math.min(t + 0.11, 0.53), p));
      var w = noteSize[j][0], h = noteSize[j][1];
      var x = clamp(a[0] - w / 2, 8, W - w - 8);
      n.style.opacity = clamp(pop * 1.4, 0, 1).toFixed(3);
      n.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (a[1] - h - 20).toFixed(1) + 'px,0) scale(' + (0.6 + 0.4 * pop).toFixed(3) + ')';
      n.style.transformOrigin = (a[0] - x).toFixed(0) + 'px 100%';
    });

    // the team: arrive, gather round the sheet, place pins, then line up under the tools
    avs.forEach(function (el, i) {
      var inn = ss(-0.02 + i * 0.02, 0.07 + i * 0.02, p);
      var toT = eio(ss(0.13 + i * 0.012, 0.27 + i * 0.012, p));
      var toF = eio(ss(0.58 + i * 0.012, 0.74 + i * 0.012, p));
      var e = pt(cs, L.edge[i][0], L.edge[i][1]);
      var x = lerp(L.arc[i][0], e[0], toT), y = lerp(L.arc[i][1], e[1], toT) + (1 - back(inn)) * 40;
      var sc = lerp(1, L.avTable * clamp(e[2] / L.table.s, 0.75, 1.3), toT);
      // glide over to each pin as it is placed
      for (var k = 0; k < PINS.length; k++) {
        if (PINS[k][3] !== i) continue;
        var t = pinTime(k), g = eio(ss(t - 0.032, t - 0.006, p)) * (1 - eio(ss(t + 0.008, t + 0.034, p)));
        if (g > 0) { x = lerp(x, pinPos[k][0] - 14, g); y = lerp(y, pinPos[k][1] - 40, g); }
      }
      y += Math.sin(clock * 0.0018 + i * 1.3) * 3 * (1 - toF) * inn;
      x = lerp(x, L.row[i][0], toF); y = lerp(y, L.row[i][1], toF); sc = lerp(sc, 40 / 64, toF);
      var to5 = eio(ss(0.87 + i * 0.012, 0.95 + i * 0.012, P));
      x = lerp(x, L.row5[i][0], to5); y = lerp(y, L.row5[i][1], to5) - Math.sin(to5 * Math.PI) * 40;
      el.style.opacity = inn.toFixed(3);
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (sc * (0.7 + 0.3 * back(inn))).toFixed(3) + ')';
      tags[i].style.opacity = (1 - ss(0.13, 0.18, p)).toFixed(3);
    });

    // tool names and the team line
    labels.forEach(function (lb, i) {
      var o = ss(0.76 + i * 0.03, 0.84 + i * 0.03, p), w = labelSize[i][0];
      var lx = lerp(L.lab[i][0], L.lab5[i][0], r5), ly = lerp(L.lab[i][1], L.lab5[i][1], r5);
      lb.style.opacity = (o * (port ? 1 - r5 : 1)).toFixed(3);
      lb.style.transform = 'translate3d(' + (lx - w / 2).toFixed(1) + 'px,' + (ly + (1 - o) * 12).toFixed(1) + 'px,0)';
    });
    var oc = ss(0.92, 0.98, P);
    cta.style.opacity = oc.toFixed(3);
    cta.style.visibility = oc > 0.02 ? 'visible' : 'hidden';
    cta.style.transform = 'translate3d(' + L.ctaX.toFixed(1) + 'px,' + (L.ctaY + (1 - oc) * 14).toFixed(1) + 'px,0)';
    var to = ss(0.8, 0.88, p) * (1 - ss(0.82, 0.86, P));
    team.style.opacity = to.toFixed(3);
    team.style.transform = 'translate3d(' + L.teamX.toFixed(1) + 'px,' + (L.teamY + 10 + (1 - to) * 8).toFixed(1) + 'px,0)';
  }

  /* ---------- scroll loop ---------- */
  function readScroll() {
    var r = sec.getBoundingClientRect(), span = r.height - window.innerHeight;
    target = span > 0 ? clamp(-r.top / span, 0, 1) : 1;
  }
  function frame(now) {
    raf = 0;
    var dt = Math.min(64, now - (last || now)); last = now; clock = now;
    readScroll();
    prog += (target - prog) * (1 - Math.exp(-dt / 140));
    if (Math.abs(target - prog) < 0.0003) prog = target;
    render(prog);
    if (inView) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !still) { last = 0; raf = requestAnimationFrame(frame); } }
  function apply() {
    still = mq.matches;
    sec.classList.toggle('still', still);
    layout();
    if (still) { render(1); } else { readScroll(); prog = target; render(prog); start(); }
  }

  window.addEventListener('resize', function () { layout(); render(still ? 1 : prog); }, { passive: true });
  if (mq.addEventListener) mq.addEventListener('change', apply);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) start(); }).observe(sec);
  } else { inView = true; }
  var imgs = toArr(sec.querySelectorAll('img'));
  imgs.forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { layout(); render(still ? 1 : prog); }); });
  apply();
})();
