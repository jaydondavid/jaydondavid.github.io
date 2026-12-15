/* Scroll-driven scene: a team around a glowing sheet that becomes the tools.
   Plain canvas 2D with a small 3D projection. No libraries. */
(function () {
  'use strict';
  var sec = document.getElementById('build');
  if (!sec) return;
  var cv = sec.querySelector('canvas');
  var ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) { sec.classList.add('off'); return; }
  var caps = Array.prototype.slice.call(sec.querySelectorAll('.build-cap'));
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", "Segoe UI", Arial, sans-serif';

  var clock = 0, W = 0, H = 0, DPR = 1, target = 0, prog = 0, last = 0, raf = 0, inView = false, still = false;

  /* ---------- math ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function eio(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { var c = 1.9; t = t - 1; return t <= -1 ? 0 : 1 + (c + 1) * t * t * t + c * t * t; }
  function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, t, al) {
    var r = Math.round(lerp(a[0], b[0], t)), g = Math.round(lerp(a[1], b[1], t)), bl = Math.round(lerp(a[2], b[2], t));
    return al === undefined ? 'rgb(' + r + ',' + g + ',' + bl + ')' : 'rgba(' + r + ',' + g + ',' + bl + ',' + al + ')';
  }
  var CYAN = hex('#78d2ff'), BLUE = hex('#0a4fb0'), GLASS = hex('#10284f'), BRIGHT = hex('#ecf6ff');

  /* ---------- camera ---------- */
  var cam = { c: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1], F: 800, cx: 0, cy: 0 };
  function setCam(c, t, F, cx, cy) {
    var f = norm(sub(t, c)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    cam.c = c; cam.f = f; cam.r = r; cam.u = u; cam.F = F; cam.cx = cx; cam.cy = cy;
  }
  function proj(p) {
    var d = sub(p, cam.c), z = Math.max(0.2, dot(d, cam.f)), s = cam.F / z;
    return [cam.cx + dot(d, cam.r) * s, cam.cy - dot(d, cam.u) * s, s];
  }

  /* ---------- the floor plan (unit square, used on the sheet and in both tools) ---------- */
  var PLAN = (function () {
    var s = [];
    function L(a, b, c, d) { s.push([a, b, c, d]); }
    function R(x, y, w, h) { L(x, y, x + w, y); L(x + w, y, x + w, y + h); L(x + w, y + h, x, y + h); L(x, y + h, x, y); }
    L(0.05, 0.07, 0.95, 0.07); L(0.95, 0.07, 0.95, 0.93); L(0.95, 0.93, 0.05, 0.93); L(0.05, 0.93, 0.05, 0.07);
    L(0.33, 0.07, 0.33, 0.42); L(0.05, 0.42, 0.26, 0.42); L(0.5, 0.07, 0.5, 0.42); L(0.38, 0.42, 0.5, 0.42);
    L(0.72, 0.07, 0.72, 0.29); L(0.72, 0.38, 0.95, 0.38);
    L(0.05, 0.64, 0.2, 0.64); L(0.27, 0.64, 0.27, 0.93); L(0.16, 0.76, 0.16, 0.93);
    R(0.11, 0.17, 0.16, 0.14); R(0.76, 0.13, 0.15, 0.05);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) R(0.38 + c * 0.135, 0.52 + r * 0.13, 0.09, 0.06);
    var cum = [], len = [], tot = 0;
    s.forEach(function (g) { var l = Math.hypot((g[2] - g[0]) * 1.6, g[3] - g[1]); cum.push(tot); len.push(l); tot += l; });
    return { s: s, cum: cum, len: len, total: tot, walls: cum[13] / tot };
  })();
  function drawPlan(m, p) {
    var lim = p * PLAN.total;
    ctx.beginPath();
    for (var i = 0; i < PLAN.s.length; i++) {
      if (PLAN.cum[i] >= lim) break;
      var g = PLAN.s[i], f = Math.min(1, (lim - PLAN.cum[i]) / PLAN.len[i]);
      var a = m(g[0], g[1]), b = m(g[0] + (g[2] - g[0]) * f, g[1] + (g[3] - g[1]) * f);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
  }

  /* ---------- people and their pins ---------- */
  var SIZE = [1.02, 0.95, 1.05, 0.97, 1.0];
  var FLAT = [[-3.6, 0.15], [-1.85, -2.3], [0, -2.4], [1.85, -2.3], [3.6, -0.05]];
  var PINS = [
    [0.5, 0.18, 2], [0.12, 0.4, 0], [0.88, 0.62, 4], [0.25, 0.22, 1], [0.74, 0.24, 3],
    [0.56, 0.52, 2], [0.18, 0.76, 0], [0.8, 0.82, 4], [0.36, 0.46, 1], [0.84, 0.45, 3]
  ];
  var CHAIN = [1, 3, 0, 4, 9, 2, 7, 5, 8, 6];
  var PIN_COL = ['#ff453a', '#ff9f0a', '#2997ff', '#30d158', '#bf5af2'].map(hex);
  function pinTime(k) { return 0.27 + k * 0.017; }

  /* ---------- ambient particles ---------- */
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var DUST = [];
  for (var i = 0; i < 70; i++) DUST.push({ x: rnd(), y: rnd(), v: 0.004 + rnd() * 0.012, r: 0.5 + rnd() * 1.4, ph: rnd() * 6.28 });

  /* ---------- layout per screen shape ---------- */
  var Lt = {};
  function layout() {
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height; DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    var portrait = W / H < 0.9;
    Lt.portrait = portrait;
    Lt.flatT = [0, -0.4, -0.3];
    if (portrait) {
      Lt.pw = 4.6; Lt.ph = 2.875;
      Lt.flatC = [0, 8.4, 7.0];
      Lt.flatF = Math.min(H * 1.3, W * 0.98 * 10.9 / 7.2);
      Lt.flatCy = H * 0.47;
      Lt.endCenter = [0, 4.1, -3.6];
      Lt.panel = [[0, 4.1 + 1.85, -3.6], [0, 4.1 - 1.85, -3.6]];
      Lt.sheetK = 0.77;
      Lt.endC = [0, 2.2, 9.6]; Lt.endT = [0, 3.0, -3];
      Lt.endF = Math.min(W * 0.9 * 13.2 / 4.7, H * 0.88);
      Lt.endCy = H * 0.41;
      Lt.end = [[-1.6, -0.6], [-0.8, -1.4], [0, -0.4], [0.8, -1.3], [1.6, -0.7]];
      Lt.flat = FLAT.map(function (p) { return [Math.sign(p[0]) * Math.min(Math.abs(p[0]), 3.45), p[1]]; });
    } else {
      Lt.pw = 5.4; Lt.ph = 3.375;
      Lt.flatC = [0, 6.0, 7.6];
      Lt.flatF = Math.min(H * 1.3, W * 0.92 * 10.3 / 8.2);
      Lt.flatCy = H * 0.42;
      Lt.endCenter = [0, 3.1, -3.6];
      Lt.panel = [[-2.95, 3.1, -3.6], [2.95, 3.1, -3.6]];
      Lt.sheetK = 1;
      Lt.endC = [0, 1.5, 9.2]; Lt.endT = [0, 2.4, -3];
      Lt.endF = Math.min(W * 0.88 * 12.9 / 11.4, H * 1.3);
      Lt.endCy = H * 0.42;
      Lt.end = [[-3.7, -1.7], [-1.85, -2.3], [0, -1.6], [1.85, -2.2], [3.7, -1.8]];
      Lt.flat = FLAT;
    }
  }

  /* ---------- timeline ---------- */
  function state(p) {
    return {
      p: p,
      people: ss(0, 0.12, p),
      sheet: ss(-0.05, 0.11, p),
      light: ss(0.13, 0.26, p),
      plan: ss(0.19, 0.4, p),
      net: ss(0.43, 0.5, p),
      lift: eio(ss(0.5, 0.66, p)),
      split: eio(ss(0.66, 0.79, p)),
      tool: ss(0.75, 0.94, p)
    };
  }

  /* ---------- geometry of the sheet and the two panels ---------- */
  var S;
  function sheetWorld(u, v) {
    var k = lerp(1, Lt.sheetK, S.lift), th = S.lift * Math.PI / 2;
    var c = lerp3([0, 0, 0], Lt.endCenter, S.lift);
    var d = (v - 0.5) * 3.75 * k;
    return [c[0] + (u - 0.5) * 6 * k, c[1] - d * Math.sin(th), c[2] + d * Math.cos(th)];
  }
  function sheetMap(u, v) { return proj(sheetWorld(u, v)); }
  function panelBox(h) {
    var k = Lt.sheetK, ec = Lt.endCenter;
    var c0 = [ec[0] + (h ? 1 : -1) * 1.5 * k, ec[1], ec[2]];
    return { c: lerp3(c0, Lt.panel[h], S.split), w: lerp(3 * k, Lt.pw, S.split), h: lerp(3.75 * k, Lt.ph, S.split) };
  }
  function panelMap(b) {
    return function (u, v) { return proj([b.c[0] + (u - 0.5) * b.w, b.c[1] - (v - 0.5) * b.h, b.c[2]]); };
  }

  /* ---------- drawing helpers ---------- */
  function quadPath(m) {
    var a = m(0, 0), b = m(1, 0), c = m(1, 1), d = m(0, 1);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
    return [a, b, c, d];
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function text(str, x, y, size, weight, color, align) {
    ctx.font = (weight || 400) + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align || 'left';
    ctx.fillText(str, x, y);
  }
  function glowDot(x, y, r, col, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, mix(col, col, 0, a)); g.addColorStop(1, mix(col, col, 0, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  }

  /* ---------- background ---------- */
  function background(time) {
    var g = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#0b1a36'); g.addColorStop(0.55, '#040914'); g.addColorStop(1, '#000');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // floor grid
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(90,170,255,0.13)';
    ctx.beginPath();
    for (var x = -12; x <= 12; x++) { var a = proj([x, -1.05, -16]), b = proj([x, -1.05, 4.5]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    for (var z = -16; z <= 4; z++) { var c = proj([-12, -1.05, z]), d = proj([12, -1.05, z]); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); }
    ctx.stroke();
    // light pool under the sheet
    var cz = lerp(0, Lt.endCenter[2], S.lift), o = proj([0, -1.05, cz]), rx = proj([4.2, -1.05, cz]), rz = proj([0, -1.05, cz + 2.6]);
    var R = Math.max(10, rx[0] - o[0]), sq = clamp(Math.abs(rz[1] - o[1]) / R, 0.08, 1);
    var amt = 0.15 + 0.55 * S.light * (1 - S.lift * 0.4) + 0.2 * S.tool;
    ctx.save(); ctx.translate(o[0], o[1]); ctx.scale(1, sq);
    var pg = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    pg.addColorStop(0, 'rgba(70,150,255,' + 0.5 * amt + ')'); pg.addColorStop(1, 'rgba(70,150,255,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill(); ctx.restore();
    // drifting dust
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < DUST.length; i++) {
      var q = DUST[i], y = ((q.y - time * 0.00001 * q.v * 60) % 1 + 1) % 1;
      var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.0012 + q.ph));
      ctx.fillStyle = 'rgba(140,200,255,' + (0.35 * tw) + ')';
      ctx.beginPath(); ctx.arc(q.x * W, y * H, q.r, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- the sheet and what the team puts on it ---------- */
  function sheetContent(m, alpha, k, time, lit) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha;
    var a = m(0, 0.5), b = m(1, 0.5), kpx = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000;
    // grid
    ctx.lineWidth = 1;
    ctx.strokeStyle = lit > 0.4 ? 'rgba(0,113,227,0.13)' : 'rgba(120,210,255,' + 0.16 * S.sheet + ')';
    ctx.beginPath();
    for (var i = 1; i < 20; i++) { var p1 = m(i / 20, 0), p2 = m(i / 20, 1); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); }
    for (var j = 1; j < 12; j++) { var p3 = m(0, j / 12), p4 = m(1, j / 12); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); }
    ctx.stroke();
    // plan
    if (S.plan > 0) {
      ctx.strokeStyle = mix(CYAN, BLUE, lit); ctx.lineWidth = Math.max(1, 2.6 * kpx); ctx.lineCap = 'round';
      drawPlan(m, S.plan);
    }
    // network between pins
    if (S.net > 0) {
      var pts = CHAIN.map(function (c) { return m(PINS[c][0], PINS[c][1]); });
      var segs = pts.length - 1, upto = S.net * segs;
      ctx.save(); ctx.setLineDash([6, 6]); ctx.lineDashOffset = -time * 0.02;
      ctx.strokeStyle = 'rgba(0,113,227,0.75)'; ctx.lineWidth = Math.max(1, 2 * kpx);
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (var n = 1; n <= segs; n++) {
        var f = clamp(upto - (n - 1), 0, 1); if (f <= 0) break;
        ctx.lineTo(lerp(pts[n - 1][0], pts[n][0], f), lerp(pts[n - 1][1], pts[n][1], f));
      }
      ctx.stroke(); ctx.restore();
    }
    // sticky notes and pins
    for (var q = 0; q < PINS.length; q++) {
      var pt = pinTime(q), pop = ss(pt - 0.004, pt + 0.014, S.p);
      if (pop <= 0) continue;
      var P = PINS[q], col = PIN_COL[q % 5];
      if (q === 0 || q === 4 || q === 6 || q === 2) {
        var nm = function (u, v) { return m(P[0] + 0.03 + u * 0.075, P[1] - 0.13 + v * 0.09); };
        quadPath(nm); ctx.fillStyle = 'rgba(255,214,10,' + 0.85 * pop + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(160,110,0,' + 0.5 * pop + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); var l1 = nm(0.15, 0.35), l2 = nm(0.85, 0.35), l3 = nm(0.15, 0.62), l4 = nm(0.65, 0.62);
        ctx.moveTo(l1[0], l1[1]); ctx.lineTo(l2[0], l2[1]); ctx.moveTo(l3[0], l3[1]); ctx.lineTo(l4[0], l4[1]); ctx.stroke();
      }
      var c = m(P[0], P[1]), r = 0.075 * k * c[2] * back(pop);
      // beacon of light rising from the pin
      var beam = (1 - S.lift) * pop;
      if (beam > 0.02) {
        var top = c[1] - 1.1 * k * c[2];
        var bg = ctx.createLinearGradient(0, c[1], 0, top);
        bg.addColorStop(0, mix(col, col, 0, 0.55 * beam)); bg.addColorStop(1, mix(col, col, 0, 0));
        ctx.fillStyle = bg; ctx.fillRect(c[0] - r * 0.35, top, r * 0.7, c[1] - top);
      }
      var pulse = (time % 1600) / 1600;
      ctx.strokeStyle = mix(col, col, 0, 0.6 * (1 - pulse) * pop); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(c[0], c[1], r * (1 + pulse * 1.6), 0, 6.283); ctx.stroke();
      ctx.fillStyle = mix(col, col, 0); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, r * 0.28);
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 6.283); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSheet(time) {
    var lit = S.light;
    ctx.save();
    var c = quadPath(sheetMap);
    var g = ctx.createLinearGradient(c[0][0], c[0][1], c[3][0], c[3][1]);
    var aDark = 0.5 * S.sheet;
    g.addColorStop(0, mix(GLASS, BRIGHT, lit, lerp(aDark, 0.98, lit)));
    g.addColorStop(1, mix(GLASS, hex('#cfe6ff'), lit, lerp(aDark, 0.96, lit)));
    if (lit > 0) { ctx.shadowColor = 'rgba(80,165,255,' + 0.9 * lit + ')'; ctx.shadowBlur = 80 * lit; }
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0;
    // outline traced in as it appears
    var per = S.sheet * 4, pts = [c[0], c[1], c[2], c[3], c[0]];
    ctx.strokeStyle = 'rgba(140,215,255,' + (0.9 - 0.4 * lit) + ')'; ctx.lineWidth = 1.5;
    ctx.shadowColor = 'rgba(90,190,255,0.9)'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i <= 4; i++) {
      var f = clamp(per - (i - 1), 0, 1); if (f <= 0) break;
      ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f));
    }
    ctx.stroke(); ctx.restore();
    // a bright scan line sweeps the sheet as it lights up
    if (lit > 0 && lit < 1) {
      var a = sheetMap(0, lit), b = sheetMap(1, lit);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(160,220,255,0.9)'; ctx.lineWidth = 3; ctx.shadowColor = '#7cc8ff'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore();
    }
    sheetContent(sheetMap, 1, lerp(1, Lt.sheetK, S.lift), time, lit);
  }

  /* ---------- the two tools ---------- */
  function uiHeader(name, tabs, tt) {
    ctx.fillStyle = '#f5f5f7'; ctx.fillRect(0, 0, 1000, 58);
    ctx.fillStyle = '#e5e5ea'; ctx.fillRect(0, 58, 1000, 1.5);
    ctx.fillStyle = '#0071e3'; ctx.beginPath(); ctx.arc(32, 29, 10, 0, 6.283); ctx.fill();
    text(name, 52, 37, 22, 600, '#1d1d1f');
    var x = 1000 - 24;
    for (var i = tabs.length - 1; i >= 0; i--) {
      ctx.font = '500 16px ' + FONT; var w = ctx.measureText(tabs[i]).width + 30; x -= w;
      rr(x, 13, w, 32, 16); ctx.fillStyle = i === tabs.length - 1 ? '#0071e3' : '#e8e8ed'; ctx.fill();
      text(tabs[i], x + w / 2, 35, 16, 500, i === tabs.length - 1 ? '#fff' : '#1d1d1f', 'center');
      x -= 10;
    }
  }
  function uiSiteSweep(tt, time) {
    uiHeader('SiteSweep', ['Walk', 'Report', 'Export to Excel'], tt);
    rr(24, 78, 612, 523, 16); ctx.fillStyle = '#fbfbfd'; ctx.fill(); ctx.strokeStyle = '#e5e5ea'; ctx.lineWidth = 1.5; ctx.stroke();
    var m = function (u, v) { return [40 + u * 580, 92 + v * 495]; };
    ctx.strokeStyle = '#aeaeb2'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; drawPlan(m, 1);
    var pins = [[0.2, 0.26], [0.45, 0.3], [0.62, 0.72], [0.85, 0.24]];
    var cols = ['#ff3b30', '#ff9500', '#0071e3', '#34c759'];
    for (var i = 0; i < 4; i++) {
      var a = back(ss(0.05 + i * 0.07, 0.16 + i * 0.07, tt)); if (a <= 0) continue;
      var c = m(pins[i][0], pins[i][1]), pulse = ((time + i * 400) % 1600) / 1600;
      ctx.strokeStyle = cols[i]; ctx.globalAlpha *= 1; ctx.lineWidth = 2;
      ctx.save(); ctx.globalAlpha *= (1 - pulse) * 0.6; ctx.beginPath(); ctx.arc(c[0], c[1], 17 + pulse * 22, 0, 6.283); ctx.stroke(); ctx.restore();
      ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(c[0], c[1], 17 * a, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      if (a > 0.6) text(String(i + 1), c[0], c[1] + 6, 16, 700, '#fff', 'center');
    }
    text('Safety checks', 664, 108, 20, 600, '#1d1d1f');
    var checks = ['Exits clear', 'Extinguishers', 'First aid kit', 'Walkways'];
    for (var j = 0; j < 4; j++) {
      var y = 128 + j * 50, on = ss(0.3 + j * 0.08, 0.36 + j * 0.08, tt);
      rr(664, y, 28, 28, 8); ctx.fillStyle = mix(hex('#ffffff'), hex('#34c759'), on); ctx.fill();
      ctx.strokeStyle = mix(hex('#c7c7cc'), hex('#34c759'), on); ctx.lineWidth = 2; ctx.stroke();
      if (on > 0.3) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(671, y + 15); ctx.lineTo(676, y + 20); ctx.lineTo(685, y + 9); ctx.stroke();
      }
      text(checks[j], 706, y + 20, 17, 400, '#1d1d1f');
    }
    text('Open by owner', 664, 368, 20, 600, '#1d1d1f');
    var owners = ['Facilities', 'IT', 'Cleaning'], vals = [0.82, 0.5, 0.28];
    for (var b = 0; b < 3; b++) {
      var by = 384 + b * 50;
      text(owners[b], 664, by + 16, 15, 400, '#6e6e73');
      rr(664, by + 25, 300, 12, 6); ctx.fillStyle = '#f2f2f7'; ctx.fill();
      var w = 300 * vals[b] * ss(0.55 + b * 0.06, 0.76 + b * 0.06, tt);
      if (w > 12) { rr(664, by + 25, w, 12, 6); ctx.fillStyle = '#0071e3'; ctx.fill(); }
    }
    text('Avg days to fix', 664, 568, 15, 400, '#6e6e73');
    text((2.4 * ss(0.6, 0.85, tt)).toFixed(1), 964, 574, 26, 700, '#1d1d1f', 'right');
  }
  function uiFloorStudio(tt, time) {
    uiHeader('Floor Studio', ['Layout', 'Export PDF'], tt);
    rr(20, 78, 50, 330, 14); ctx.fillStyle = '#f5f5f7'; ctx.fill();
    for (var i = 0; i < 6; i++) { rr(31, 90 + i * 52, 28, 28, 8); ctx.fillStyle = i === 1 ? '#0071e3' : '#dcdce1'; ctx.fill(); }
    rr(86, 78, 890, 523, 16); ctx.fillStyle = '#fbfbfd'; ctx.fill(); ctx.strokeStyle = '#e5e5ea'; ctx.lineWidth = 1.5; ctx.stroke();
    var m = function (u, v) { return [100 + u * 862, 92 + v * 495]; };
    ctx.strokeStyle = '#d1d1d6'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; drawPlan(m, PLAN.walls);
    // stage
    var st = ss(0.05, 0.18, tt);
    if (st > 0) {
      ctx.save(); ctx.globalAlpha *= st; rr(330, 112, 340, 58, 12); ctx.fillStyle = '#1d1d1f'; ctx.fill();
      text('Stage', 500, 148, 18, 600, '#fff', 'center'); ctx.restore();
    }
    // round tables with chairs
    for (var k = 0; k < 8; k++) {
      var a = back(ss(0.14 + k * 0.035, 0.24 + k * 0.035, tt)); if (a <= 0) continue;
      var cx = 300 + (k % 4) * 120, cy = 256 + Math.floor(k / 4) * 112;
      ctx.fillStyle = '#c7c7cc';
      for (var c = 0; c < 8; c++) { var an = c * Math.PI / 4; ctx.beginPath(); ctx.arc(cx + Math.cos(an) * 38 * a, cy + Math.sin(an) * 38 * a, 6.5 * a, 0, 6.283); ctx.fill(); }
      ctx.beginPath(); ctx.arc(cx, cy, 26 * a, 0, 6.283); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = '#8e8e93'; ctx.lineWidth = 2.4; ctx.stroke();
    }
    // stanchion line
    var sn = ss(0.45, 0.62, tt);
    if (sn > 0) {
      var x2 = lerp(150, 590, sn);
      ctx.save(); ctx.setLineDash([10, 7]); ctx.strokeStyle = '#3a3a3c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(150, 480); ctx.lineTo(x2, 480); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#3a3a3c';
      for (var s = 150; s <= x2 + 0.5; s += 110) { ctx.beginPath(); ctx.arc(s, 480, 6, 0, 6.283); ctx.fill(); }
    }
    // lounge zone and photo booth
    var z = ss(0.55, 0.72, tt);
    if (z > 0) {
      ctx.save(); ctx.globalAlpha *= z;
      rr(722, 372, 222, 196, 14); ctx.fillStyle = 'rgba(52,199,89,0.14)'; ctx.fill();
      ctx.setLineDash([8, 6]); ctx.strokeStyle = '#34c759'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.setLineDash([]);
      text('Lounge', 833, 476, 18, 600, '#248a3d', 'center');
      rr(860, 110, 84, 84, 10); ctx.fillStyle = 'rgba(175,82,222,0.14)'; ctx.fill(); ctx.strokeStyle = '#af52de'; ctx.stroke();
      text('Photo', 902, 150, 14, 600, '#8944ab', 'center'); text('booth', 902, 168, 14, 600, '#8944ab', 'center');
      ctx.restore();
    }
    // measurement
    var me = ss(0.68, 0.84, tt);
    if (me > 0) {
      ctx.save(); ctx.globalAlpha *= me; ctx.strokeStyle = '#0071e3'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(256, 556); ctx.lineTo(704, 556); ctx.moveTo(256, 544); ctx.lineTo(256, 568); ctx.moveTo(704, 544); ctx.lineTo(704, 568); ctx.stroke();
      rr(445, 538, 70, 34, 17); ctx.fillStyle = '#0071e3'; ctx.fill();
      text('36 ft', 480, 561, 16, 600, '#fff', 'center'); ctx.restore();
    }
  }

  function drawPanels(time) {
    var lit = 1;
    for (var h = 0; h < 2; h++) {
      var box = panelBox(h), m = panelMap(box);
      ctx.save();
      var c = quadPath(m);
      ctx.shadowColor = 'rgba(80,165,255,0.85)'; ctx.shadowBlur = 70;
      ctx.fillStyle = mix(BRIGHT, BRIGHT, 0, 0.98); ctx.fill();
      ctx.shadowBlur = 16; ctx.strokeStyle = 'rgba(150,215,255,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.clip();
      // what was on the shared sheet fades as each half becomes its own tool
      var hm = (function (hh) { return function (u, v) { return m((u - hh * 0.5) * 2, v); }; })(h);
      sheetContent(hm, 1 - ss(0, 0.45, S.split), Lt.sheetK, time, lit);
      // the tool itself, drawn flat on the panel
      if (S.tool > 0) {
        var a = c[0], b = c[1], d = c[3];
        ctx.setTransform(DPR * (b[0] - a[0]) / 1000, DPR * (b[1] - a[1]) / 1000, DPR * (d[0] - a[0]) / 625, DPR * (d[1] - a[1]) / 625, DPR * a[0], DPR * a[1]);
        ctx.globalAlpha = ss(0, 0.25, S.tool);
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1000, 625);
        if (h === 0) uiSiteSweep(S.tool, time); else uiFloorStudio(S.tool, time);
        ctx.globalAlpha = 1;
      }
      // scan line while the halves pull apart
      if (S.split > 0.05 && S.tool < 0.3) {
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        var sv = ss(0.1, 1, S.split), l = m(0, sv), r = m(1, sv);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(120,200,255,0.9)'; ctx.lineWidth = 3; ctx.shadowColor = '#7cc8ff'; ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
      }
      ctx.restore();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      // name above each tool
      if (S.tool > 0.05) {
        var tp = m(0.5, 0), fs = clamp(Math.round(W * 0.016), 15, 22);
        ctx.save(); ctx.globalAlpha = ss(0.05, 0.3, S.tool);
        text(h ? 'Floor Studio' : 'SiteSweep', tp[0], tp[1] - 14, fs, 600, '#f5f5f7', 'center');
        ctx.restore();
      }
    }
  }

  /* ---------- people ---------- */
  function bodyPath() {
    ctx.beginPath();
    ctx.moveTo(-0.07, 0.64);
    ctx.quadraticCurveTo(-0.25, 0.62, -0.255, 0.45);
    ctx.lineTo(-0.2, -0.02); ctx.lineTo(-0.17, -1.03); ctx.lineTo(-0.035, -1.03); ctx.lineTo(-0.02, -0.28);
    ctx.lineTo(0.02, -0.28); ctx.lineTo(0.035, -1.03); ctx.lineTo(0.17, -1.03); ctx.lineTo(0.2, -0.02);
    ctx.lineTo(0.255, 0.45);
    ctx.quadraticCurveTo(0.25, 0.62, 0.07, 0.64);
    ctx.closePath();
    ctx.moveTo(0.155, 0.83); ctx.arc(0, 0.83, 0.155, 0, 6.283);
  }
  var SKIN_T = hex('#16243f'), SKIN_TL = hex('#4a6fa5'), SKIN_M = hex('#0d182c'), SKIN_ML = hex('#21395f');
  function person(i) {
    var st = ss(i * 0.015, 0.09 + i * 0.015, S.p);
    var f = Lt.flat[i], e = Lt.end[i];
    var dir = norm([f[0], 0, f[1] * 1.2]);
    var x = f[0] + dir[0] * 1.6 * (1 - st), z = f[1] + dir[2] * 1.6 * (1 - st);
    var mv = eio(ss(0.5 + i * 0.012, 0.67 + i * 0.012, S.p));
    x = lerp(x, e[0], mv); z = lerp(z, e[1], mv);
    var walking = (1 - st) * st * 4 + mv * (1 - mv) * 4;
    var bob = Math.abs(Math.sin((x + z) * 5)) * 0.05 * walking;
    bob += Math.sin(clock * 0.0016 + i * 1.7) * 0.012;
    return { x: x, z: z, bob: bob, a: 0.55 + 0.45 * st, k: SIZE[i], sway: Math.sin(clock * 0.0009 + i * 2.1) * 0.03 };
  }
  function drawPerson(P, lit) {
    var pp = proj([P.x, P.bob, P.z]), s = pp[2];
    ctx.save(); ctx.globalAlpha = P.a;
    ctx.translate(pp[0], pp[1]); ctx.scale(s * P.k, -s * P.k); ctx.rotate(P.sway * 0.25);
    bodyPath();
    var g = ctx.createLinearGradient(0, 1, 0, -1.05);
    g.addColorStop(0, mix(SKIN_T, SKIN_TL, lit)); g.addColorStop(0.45, mix(SKIN_M, SKIN_ML, lit)); g.addColorStop(1, '#04070d');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.3 / (s * P.k); ctx.strokeStyle = 'rgba(120,200,255,' + (0.35 + 0.55 * lit) + ')';
    ctx.shadowColor = 'rgba(80,170,255,' + (0.2 + 0.5 * lit) + ')'; ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
  }
  function drawArm(P, lit) {
    // the reach that matches this person's next pin
    var best = null, reach = 0;
    for (var k = 0; k < PINS.length; k++) {
      if (PINS[k][2] !== P.i) continue;
      var pt = pinTime(k), r = ss(pt - 0.035, pt, S.p) * (1 - ss(pt + 0.012, pt + 0.045, S.p));
      if (r > reach) { reach = r; best = PINS[k]; }
    }
    if (!best || reach <= 0.01) return;
    var tw = sheetWorld(best[0], best[1]);
    var side = Math.abs(tw[0] - P.x) < 0.15 ? 1 : Math.sign(tw[0] - P.x);
    var sh = [P.x + side * 0.22, 0.5 + P.bob, P.z];
    var rest = [P.x + side * 0.3, -0.05, P.z];
    var hand = lerp3(rest, [tw[0], tw[1] + 0.04, tw[2]], reach);
    var a = proj(sh), b = proj(hand), s = proj([P.x, 0, P.z])[2];
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.12;
    ctx.save(); ctx.globalAlpha = P.a; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(120,200,255,' + (0.45 + 0.5 * lit) + ')'; ctx.lineWidth = 0.1 * s + 2.2;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx, my, b[0], b[1]); ctx.stroke();
    ctx.strokeStyle = mix(SKIN_M, SKIN_ML, lit); ctx.lineWidth = 0.1 * s;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx, my, b[0], b[1]); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    glowDot(b[0], b[1], 0.35 * s * reach, CYAN, 0.8 * reach);
    ctx.restore();
  }

  /* ---------- feedback flowing from the team to the tools ---------- */
  function streams(people, time) {
    var a = S.tool * (1 - 0.4 * ss(0.95, 1, S.p));
    if (a <= 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < people.length; i++) {
      var P = people[i], h = Lt.portrait ? (i % 2) : (P.x < 0 ? 0 : 1);
      var b = panelBox(h), from = proj([P.x, 0.85, P.z]);
      var to = proj([b.c[0] + (P.x - b.c[0]) * 0.35, b.c[1] - b.h * 0.5, b.c[2]]);
      var cx = (from[0] + to[0]) / 2, cy = Math.min(from[1], to[1]) - 30;
      for (var k = 0; k < 4; k++) {
        var t = ((time * 0.00022 + k / 4 + i * 0.13) % 1);
        var x = (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * cx + t * t * to[0];
        var y = (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * cy + t * t * to[1];
        glowDot(x, y, 7, CYAN, 0.7 * a * Math.sin(t * Math.PI));
      }
    }
    ctx.restore();
  }

  /* ---------- frame ---------- */
  function render(p, time) {
    clock = time;
    S = state(p);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var e = S.lift;
    var C = lerp3(Lt.flatC, Lt.endC, e), T = lerp3(Lt.flatT, Lt.endT, e);
    C[0] += Math.sin(time * 0.00018) * 0.3; C[1] += Math.sin(time * 0.00013) * 0.12;
    setCam(C, T, lerp(Lt.flatF, Lt.endF, e), W / 2, lerp(Lt.flatCy, Lt.endCy, e));
    background(time);

    var people = [];
    for (var i = 0; i < 5; i++) { var P = person(i); P.i = i; people.push(P); }
    var lit = Math.max(S.light * (1 - S.lift), 0.7 * S.tool);

    if (S.lift < 0.5) {
      // far side of the table first, then the sheet, then arms and the people at each end
      [1, 2, 3].forEach(function (k) { drawPerson(people[k], lit); });
      drawSheet(time);
      [1, 2, 3].forEach(function (k) { drawArm(people[k], lit); });
      [0, 4].forEach(function (k) { drawPerson(people[k], lit); drawArm(people[k], lit); });
    } else {
      if (S.split > 0) drawPanels(time); else drawSheet(time);
      streams(people, time);
      people.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (P) { drawPerson(P, lit); });
    }

    // vignette
    var v = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.max(W, H) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- captions ---------- */
  var WIN = [[-1, 0, 0.16, 0.2], [0.19, 0.23, 0.44, 0.48], [0.47, 0.51, 0.69, 0.73], [0.73, 0.78, 9, 9]];
  var capOp = [];
  function setCaps(p) {
    for (var i = 0; i < caps.length; i++) {
      var w = WIN[i], o = still ? (i === caps.length - 1 ? 1 : 0) : ss(w[0], w[1], p) * (1 - ss(w[2], w[3], p));
      o = Math.round(o * 100) / 100;
      if (capOp[i] === o) continue;
      capOp[i] = o;
      caps[i].style.opacity = o;
      caps[i].style.transform = 'translateY(' + ((1 - o) * 14).toFixed(1) + 'px)';
    }
  }

  /* ---------- loop ---------- */
  function readScroll() {
    var r = sec.getBoundingClientRect(), span = r.height - window.innerHeight;
    target = span > 0 ? clamp(-r.top / span, 0, 1) : 1;
  }
  function frame(now) {
    raf = 0;
    var dt = Math.min(64, now - (last || now)); last = now;
    readScroll();
    prog += (target - prog) * (1 - Math.exp(-dt / 120));
    if (Math.abs(target - prog) < 0.0004) prog = target;
    render(prog, now);
    setCaps(prog);
    if (inView) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !still) { last = 0; raf = requestAnimationFrame(frame); } }

  function apply() {
    still = mq.matches;
    sec.classList.toggle('still', still);
    layout();
    if (still) { render(1, 0); setCaps(1); } else { readScroll(); prog = target; render(prog, performance.now()); setCaps(prog); start(); }
  }

  window.addEventListener('resize', function () { layout(); if (still) { render(1, 0); } }, { passive: true });
  if (mq.addEventListener) mq.addEventListener('change', apply);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) start(); }).observe(sec);
  } else { inView = true; }
  apply();
})();
