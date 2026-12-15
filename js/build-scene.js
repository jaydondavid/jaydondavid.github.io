/* Scroll-driven scene: the team covers one big board in notes, the notes group
   into jobs, and each group becomes a tool. Real DOM and CSS 3D, no libraries.

   To add a tool, add an entry to TOOLS. The scene makes the card, its label,
   its sticky notes and its group tag, and lays out any number of tools.
   Each note is [who wrote it, text]. Who: 0 Facilities, 1 Front desk, 2 IT,
   3 Events, 4 Safety (the five people in index.html). Bump ?v= in index.html
   after any change so browsers fetch the new file. */
var TOOLS = [
  { name: 'SiteSweep', sub: 'Daily walks at four offices', img: 'img/hero.jpg', job: 'Daily walks',
    notes: [[0, 'Walk notes end up in five places'], [4, 'Did anyone check the exits?'], [1, 'Who owns this fix?']] },
  { name: 'Floor Studio', sub: 'Event layouts and projects', img: 'img/fp-editor.jpg', job: 'Event layouts',
    notes: [[3, 'Redrawing the room for every event'], [2, 'Where do the screens go?'], [0, 'Vendors need a clear map']] }
];

(function () {
  'use strict';
  var sec = document.getElementById('build');
  if (!sec) return;
  var stage = sec.querySelector('.build-stage');
  var scene = sec.querySelector('.b-scene');
  var board = sec.querySelector('.b-board'), bg = board.querySelector('.b-bg');
  var shTable = bg.querySelector('.b-sh-t'), shCard = bg.querySelector('.b-sh-c');
  var heads = toArr(sec.querySelectorAll('.b-head'));
  var avs = toArr(sec.querySelectorAll('.b-av'));
  var tags = avs.map(function (a) { return a.querySelector('em'); });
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
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function el(tag, cls, parent, before) {
    var e = document.createElement(tag); e.className = cls;
    if (before) parent.insertBefore(e, before); else parent.appendChild(e);
    return e;
  }

  // sticky note colours by author: paper, then the darker role text
  var PAPER = [['#ffd8cc', '#c2410c'], ['#ffeab0', '#a16207'], ['#d6e6ff', '#1d4ed8'], ['#d3f5df', '#15803d'], ['#ead9ff', '#7e22ce']];

  // build the tools: card, label, group tag, notes
  var N = TOOLS.length;
  var cards = [], labels = [], groupTags = [], notes = [];
  TOOLS.forEach(function (t, i) {
    var c = el('div', 'b-card b-tool', scene, c3);
    el('i', 'b-sh-c', c);
    var im = el('img', '', el('div', 'b-img', c));
    im.alt = ''; im.decoding = 'async'; im.src = t.img;
    cards.push(c);
    var lb = el('div', 'b-label', ov, team);
    el('strong', '', lb).textContent = t.name;
    el('span', '', lb).textContent = t.sub;
    labels.push(lb);
    var g = el('div', 'b-tag', board); g.textContent = t.job; groupTags.push(g);
  });
  // notes go up in turn across the tools, so each group forms from all over the board
  var most = Math.max.apply(null, TOOLS.map(function (t) { return t.notes.length; }));
  for (var k = 0; k < most; k++) {
    TOOLS.forEach(function (t, i) {
      var n = t.notes[k]; if (!n) return;
      var e = el('div', 'b-stk', board);
      e.style.setProperty('--c', PAPER[n[0]][0]); e.style.setProperty('--d', PAPER[n[0]][1]);
      el('b', '', e).textContent = tags[n[0]].textContent;
      e.appendChild(document.createTextNode(n[1]));
      notes.push({ el: e, who: n[0], tool: i, k: k, of: t.notes.length });
    });
  }
  var M = notes.length;
  // where each note lands on the board: a loose grid, shuffled
  var slots = notes.map(function (n, j) { return j; }).sort(function (a, b) { return rnd(a + 3) - rnd(b + 3); });
  var STEP = Math.min(0.03, 0.17 / M);
  function noteTime(j) { return 0.29 + j * STEP; }

  // where each person stands around the board (outside its edges)
  var EDGE = [[-0.08, 0.42], [0.28, -0.13], [0.7, -0.13], [1.08, 0.5], [0.2, 1.14]];
  var EDGE_P = [[0.08, 1.1], [0.28, -0.1], [0.72, -0.1], [0.92, 1.1], [0.5, 1.13]];

  var CW = 1032, CH = 657; // tool card size in its own units
  var BW = 1032, BH = 657; // board size, taller on phones
  var NW = 178, NH = 152;  // sticky note size on the board
  var W = 0, H = 0, L = {}, target = 0, prog = 0, raf = 0, last = 0, inView = false, still = false, clock = 0;
  var labelSize = [], teamW = 0;

  /* ---------- layout ---------- */
  // n cards in rows under `top`, keeping `room` free below
  function grid(n, top, room, portrait) {
    var cols, gap, maxW, labH = portrait ? 52 : 66, rg = portrait ? 10 : 18;
    if (portrait) { cols = n <= 2 ? 1 : 2; gap = 12; maxW = cols === 1 ? 460 : 400; }
    else { cols = n <= 4 ? n : Math.min(4, Math.ceil(n / 2)); gap = cols > 2 ? 24 : 28; maxW = cols <= 2 ? 560 : cols === 3 ? 420 : 320; }
    var rows = Math.ceil(n / cols);
    var cw = Math.min(maxW, (W - (portrait ? 40 : 80) - (cols - 1) * gap) / cols);
    var ch = Math.min(cw * CH / CW, (H - top - room - rows * labH - (rows - 1) * rg) / rows);
    ch = Math.max(ch, 60); cw = ch * CW / CH;
    var cs = [], lab = [];
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
      var x = W / 2 + (c - (inRow - 1) / 2) * (cw + gap), y = top + r * (ch + labH + rg) + ch / 2;
      cs.push({ x: x, y: y, s: cw / CW, th: 0 });
      lab.push([x, y + ch / 2 + (portrait ? 8 : 14)]);
    }
    return { cs: cs, lab: lab, cw: cw, ch: ch, ls: clamp(cw / 380, 0.7, 1), bottom: top + rows * (ch + labH) + (rows - 1) * rg };
  }

  function layout() {
    var r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    var portrait = W / H < 0.9;
    L.portrait = portrait;
    L.P = Math.max(1100, W * 1.05); L.ox = W / 2; L.oy = H * 0.52;
    scene.style.perspective = L.P + 'px';
    scene.style.perspectiveOrigin = L.ox + 'px ' + L.oy + 'px';

    BW = 1032; BH = portrait ? 1100 : 657;
    board.style.width = BW + 'px'; board.style.height = BH + 'px';
    var tw = portrait ? W * 0.86 : Math.min(W * 0.58, 860);
    L.table = { x: W / 2, y: H * (portrait ? 0.6 : 0.63), s: tw / BW, th: (portrait ? 34 : 40) * Math.PI / 180 };
    L.start = { x: W / 2, y: H * 1.35, s: tw / BW * 0.8, th: 72 * Math.PI / 180 };

    // the arc the team stands in at the start
    var sp = Math.min(150, W / 5.4);
    L.arc = avs.map(function (a, i) {
      if (portrait) return i < 3 ? [W / 2 + (i - 1) * Math.min(120, W * 0.3), H * 0.47] : [W / 2 + (i - 3.5) * Math.min(120, W * 0.3), H * 0.63];
      return [W / 2 + (i - 2) * sp, H * 0.58 + (2 - Math.abs(i - 2)) * 14];
    });
    L.edge = portrait ? EDGE_P : EDGE;
    L.avTable = portrait ? 0.62 : 0.82;

    // the tools, under the headline
    var hb = 0;
    heads.slice(0, 4).forEach(function (h) { var b = h.getBoundingClientRect(); hb = Math.max(hb, b.bottom - r.top); });
    var top = hb + (portrait ? 22 : 40);
    var top5 = heads[4].getBoundingClientRect().bottom - r.top + (portrait ? 22 : 36);
    var ctaH = cta.offsetHeight, ctaW = cta.offsetWidth;
    var g4 = grid(N, top, portrait ? 56 : 80, portrait);
    L.cards = g4.cs; L.lab = g4.lab; L.ls = g4.ls;
    L.teamY = g4.bottom + (portrait ? 4 : 10);

    // last beat: the tools make room for one more, empty card
    if (!portrait) {
      var g5 = grid(N + 1, top5, ctaH + 40, false);
      L.cards5 = g5.cs.slice(0, N); L.c3 = g5.cs[N]; L.lab5 = g5.lab.slice(0, N); L.ls5 = g5.ls;
      L.ctaY = g5.bottom + 6;
    } else {
      var cw3 = Math.min(W - 40, 440), ch3 = cw3 * CH / CW;
      if (ch3 + 40 + ctaH > H - top5 - 16) { ch3 = H - top5 - 16 - 40 - ctaH; cw3 = ch3 * CW / CH; }
      L.cards5 = L.cards.map(function (c) { return { x: c.x, y: c.y - 80, s: c.s * 0.9, th: 0 }; });
      L.lab5 = L.lab.map(function (l) { return [l[0], l[1] - 80]; }); L.ls5 = L.ls;
      L.c3 = { x: W / 2, y: top5 + ch3 / 2, s: cw3 / CW, th: 0 };
      L.ctaY = top5 + ch3 + 28;
    }
    L.ctaX = W / 2 - ctaW / 2;
    L.row5 = avs.map(function (a, i) { return [L.c3.x + (i - 2) * 30, L.c3.y + CH * L.c3.s * 0.25]; });

    // the flat board lines up so each group of notes sits where its tool appears
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, hw = g4.cw / 2, hh = g4.ch / 2;
    L.cards.forEach(function (c) { x0 = Math.min(x0, c.x - hw); x1 = Math.max(x1, c.x + hw); y0 = Math.min(y0, c.y - hh); y1 = Math.max(y1, c.y + hh); });
    var m = 36, sF = Math.max((x1 - x0) / (BW - 2 * m), (y1 - y0) / (BH - 2 * m));
    L.flat = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: sF, th: 0 };
    var lw = g4.cw / sF, lh = g4.ch / sF;
    L.groups = L.cards.map(function (c) { return [BW / 2 + (c.x - L.flat.x) / sF, BH / 2 + (c.y - L.flat.y) / sF]; });
    L.nb = portrait ? 1.7 : 1;                       // notes are bigger on the tall phone board
    L.gs = clamp(lw / (NW * 3.1), 0.42, L.nb);       // note size inside a group
    L.gtag = -lh * 0.3;                              // tag sits above the notes

    // scattered spots on the board
    var cols = portrait ? 2 : Math.max(2, Math.ceil(Math.sqrt(M * 1.7))), rows = Math.ceil(M / cols);
    var cwid = (BW - 2 * 90) / cols, chei = (BH - 2 * 90) / rows;
    L.ns = Math.min(L.nb, cwid / (NW * 1.1), chei / (NH * 1.15)); // smaller notes when the board is busy
    L.scatter = notes.map(function (n, j) {
      var s = slots[j], c = s % cols, rr = Math.floor(s / cols);
      return [90 + (c + 0.5) * cwid + (rnd(j) - 0.5) * cwid * 0.35, 90 + (rr + 0.5) * chei + (rnd(j + 9) - 0.5) * chei * 0.3, (rnd(j + 5) - 0.5) * 9];
    });
    L.cluster = notes.map(function (n) {
      var g = L.groups[n.tool], off = n.k - (n.of - 1) / 2, sp = Math.min(NW * L.gs * 0.94, (lw * 0.96 - NW * L.gs) / Math.max(1, n.of - 1));
      return [g[0] + off * sp, g[1] + lh * 0.08 + Math.abs(off) * 6 * L.gs, off * 3];
    });

    labelSize = labels.map(function (n) { return [n.offsetWidth, n.offsetHeight]; });
    teamW = team.offsetWidth;
    var gw = 40 + 4 * 30 + 14 + teamW, gx = W / 2 - gw / 2;
    L.row = avs.map(function (a, i) { return [gx + 20 + i * 30, L.teamY + 20]; });
    L.teamX = gx + 40 + 4 * 30 + 14;
  }

  /* ---------- projection of a point on the board (board pixels) ---------- */
  function pt(cs, bx, by) {
    var dx = bx - BW / 2, dy = by - BH / 2;
    var X = cs.x + cs.s * dx, Y = cs.y + cs.s * dy * Math.cos(cs.th), Z = cs.s * dy * Math.sin(cs.th);
    var k = L.P / (L.P - Z);
    return [L.ox + (X - L.ox) * k, L.oy + (Y - L.oy) * k, k * cs.s];
  }
  function cardTf(e, cs, op, w, h) {
    e.style.transform = 'translate3d(' + (cs.x - w / 2).toFixed(2) + 'px,' + (cs.y - h / 2).toFixed(2) + 'px,0) rotateX(' + cs.th.toFixed(4) + 'rad) scale(' + cs.s.toFixed(4) + ')';
    e.style.opacity = op.toFixed(3);
  }
  function at(x, y, rot, sc) {
    return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
  }

  /* ---------- one frame ---------- */
  function render(P) {
    // the story runs over the first 80% of the scroll; the last part asks the question
    var p = Math.min(1, P / 0.8);
    var r5 = eio(ss(0.82, 0.94, P)), n3 = eio(ss(0.86, 0.97, P)), port = L.portrait;
    // headlines
    var WIN = [[-1, 0, 0.15, 0.19], [0.18, 0.22, 0.46, 0.5], [0.49, 0.53, 0.66, 0.7], [0.7, 0.75, 9, 9], [9, 9, 9, 9]];
    heads.forEach(function (h, i) {
      var w = WIN[i], o = ss(w[0], w[1], p) * (1 - ss(w[2], w[3], p));
      if (i === 3) o *= 1 - ss(0.81, 0.85, P);
      if (i === 4) o = ss(0.85, 0.9, P);
      h.style.opacity = o.toFixed(3);
      h.style.transform = 'translateY(' + ((1 - o) * (p > w[1] ? -14 : 14)).toFixed(1) + 'px)';
    });

    // the board rises, settles like a table, then lies flat as the notes become tools
    var rise = eio(ss(0.08, 0.26, p)), flat = eio(ss(0.6, 0.72, p));
    var csT = lcs(L.start, L.table, rise), cs = lcs(csT, L.flat, flat);
    cardTf(board, cs, ss(0.08, 0.15, p) * (1 - ss(0.7, 0.75, p)), BW, BH);
    bg.style.opacity = (1 - ss(0.58, 0.65, p)).toFixed(3);
    shTable.style.opacity = (1 - flat).toFixed(3);
    shCard.style.opacity = flat.toFixed(3);

    // notes go up one by one, then gather into one group per tool
    var spots = notes.map(function (n, j) {
      var t = noteTime(j), stick = ss(t - 0.004, t + 0.022, p);
      var gather = eio(ss(0.5 + j * Math.min(0.006, 0.04 / M), 0.6 + j * Math.min(0.006, 0.04 / M), p));
      var a = L.scatter[j], b = L.cluster[j];
      var x = lerp(a[0], b[0], gather), y = lerp(a[1], b[1], gather), rot = lerp(a[2], b[2], gather);
      var sc = lerp(L.ns, L.gs, gather) * (1 + (1 - back(stick)) * 0.35);
      n.el.style.opacity = Math.min(1, stick * 2.5).toFixed(3);
      n.el.style.transform = at(x, y, rot, sc);
      return [x, y];
    });
    groupTags.forEach(function (g, i) {
      var o = ss(0.57 + i * 0.015, 0.62 + i * 0.015, p);
      g.style.opacity = o.toFixed(3);
      g.style.transform = at(L.groups[i][0], L.groups[i][1] + L.gtag, 0, L.gs * (0.7 + 0.3 * back(o)));
    });

    // the tools appear where their groups were
    cards.forEach(function (c, i) {
      var a = eio(ss(0.69, 0.79, p)), C = lcs(L.cards[i], L.cards5[i], r5);
      cardTf(c, { x: C.x, y: C.y, s: C.s * lerp(0.9, 1, a), th: 0 }, ss(0.69, 0.76, p) * (port ? 1 - r5 : 1), CW, CH);
    });
    // and one more, empty, for the visitor's team
    cardTf(c3, { x: L.c3.x, y: L.c3.y + (1 - n3) * 40, s: L.c3.s * lerp(0.9, 1, n3), th: 0 }, ss(0.86, 0.92, P), CW, CH);

    // the team: arrive, gather round the board, put notes up, then line up under the tools
    avs.forEach(function (e, i) {
      var inn = ss(-0.02 + i * 0.02, 0.07 + i * 0.02, p);
      var toT = eio(ss(0.13 + i * 0.012, 0.27 + i * 0.012, p));
      var toF = eio(ss(0.62 + i * 0.012, 0.76 + i * 0.012, p));
      var ed = pt(csT, L.edge[i][0] * BW, L.edge[i][1] * BH);
      var x = lerp(L.arc[i][0], ed[0], toT), y = lerp(L.arc[i][1], ed[1], toT) + (1 - back(inn)) * 40;
      var sc = lerp(1, L.avTable * clamp(ed[2] / L.table.s, 0.75, 1.3), toT);
      // step over to each note this person puts up
      for (var j = 0; j < M; j++) {
        if (notes[j].who !== i) continue;
        var t = noteTime(j), g = eio(ss(t - 0.03, t - 0.006, p)) * (1 - eio(ss(t + 0.01, t + 0.036, p)));
        if (g > 0) { var q = pt(cs, spots[j][0] + NW * 0.42 * L.ns, spots[j][1] - NH * 0.42 * L.ns); x = lerp(x, q[0], g); y = lerp(y, q[1], g); }
      }
      y += Math.sin(clock * 0.0018 + i * 1.3) * 3 * (1 - toF) * inn;
      x = lerp(x, L.row[i][0], toF); y = lerp(y, L.row[i][1], toF); sc = lerp(sc, 40 / 64, toF);
      var to5 = eio(ss(0.87 + i * 0.012, 0.95 + i * 0.012, P));
      x = lerp(x, L.row5[i][0], to5); y = lerp(y, L.row5[i][1], to5) - Math.sin(to5 * Math.PI) * 40;
      e.style.opacity = inn.toFixed(3);
      e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (sc * (0.7 + 0.3 * back(inn))).toFixed(3) + ')';
      tags[i].style.opacity = (1 - ss(0.13, 0.18, p)).toFixed(3);
    });

    // tool names and the team line
    labels.forEach(function (lb, i) {
      var o = ss(0.76 + i * 0.02, 0.84 + i * 0.02, p), w = labelSize[i][0];
      var lx = lerp(L.lab[i][0], L.lab5[i][0], r5), ly = lerp(L.lab[i][1], L.lab5[i][1], r5), ls = lerp(L.ls, L.ls5, r5);
      lb.style.opacity = (o * (port ? 1 - r5 : 1)).toFixed(3);
      lb.style.transformOrigin = '50% 0';
      lb.style.transform = 'translate3d(' + (lx - w / 2).toFixed(1) + 'px,' + (ly + (1 - o) * 12).toFixed(1) + 'px,0) scale(' + ls.toFixed(3) + ')';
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
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); render(still ? 1 : prog); });
  apply();
})();
