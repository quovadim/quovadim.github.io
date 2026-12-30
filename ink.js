// The sloppy hand. Turns ordinary text into wobbly letters, has a quill write
// them, and adds a number of effects nobody needed.
//
// Hooks usable from HTML:
//   data-oops="Abuot"   on a heading: a misspelling, scribbled out, before it
//   data-mark="box"     hand-drawn box around an element
//   data-mark="under"   hand-drawn underline
//   data-mark="ring"    loop around an element
//   data-typeset        leave long passages and figures in ordinary type
(function () {
  const root = document.documentElement;
  root.classList.add("js");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Seeded, so the mess is the same mess on every visit
  function rng(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = rng(1984);
  const spread = (n, r = rand) => (r() * 2 - 1) * n;

  function svg(tag, attrs = {}, parent) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  /* ───────────── letters ───────────── */

  let count = 0;
  let load = 1; // ink left on the nib

  function handwrite(node) {
    const text = node.nodeValue;
    if (!text.trim()) return;
    const out = document.createDocumentFragment();
    const sr = document.createElement("span");
    sr.className = "sr";
    sr.textContent = text;
    const vis = document.createElement("span");
    vis.setAttribute("aria-hidden", "true");
    let i = 0;
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { vis.append(part.includes(" ") ? " " : " "); continue; }
      const word = document.createElement("span");
      word.className = "word";
      for (const ch of part) {
        load -= 0.02 + rand() * 0.012;
        if (load < 0) load = 1; // re-dip: next letters come out fat and dark
        const l = document.createElement("span");
        l.className = "l";
        l.textContent = ch;
        l.style.cssText =
          `--i:${i++};--y:${(Math.sin(count / 6) * 0.035 + spread(0.045)).toFixed(3)}em;` +
          `--r:${spread(5).toFixed(1)}deg;--s:${(1 + spread(0.09)).toFixed(3)};` +
          `--o:${(0.8 + load * 0.2).toFixed(2)};--w:calc(var(--bold, 0px) + ${(0.12 + load * load * 0.5).toFixed(2)}px)`;
        count++;
        word.append(l);
      }
      vis.append(word);
    }
    out.append(sr, vis);
    node.replaceWith(out);
  }

  function handwriteAll(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) =>
        n.parentElement.closest("pre, code, script, style, svg, .sr, .l, [data-typeset]")
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(handwrite);
  }

  /* ───────────── drawn marks ───────────── */

  const line = (pts) => {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[i + 1];
      d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`;
    }
    const e = pts[pts.length - 1];
    return d + `L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  };

  const shapes = {
    under(w, h, r) {
      const y = h - 1;
      return line([[-6, y], [w * 0.3, y + spread(4, r)], [w * 0.7, y - 3], [w + 16, y - 5],
        [w * 0.8, y + 4], [w * 0.35, y + 5], [w * 0.12, y + 9], [w * 0.55, y + 8], [w * 0.82, y + 10]]);
    },
    scratch(w, h, r) {
      const pts = [];
      for (let i = 0; i <= 15; i++) pts.push([(i / 15) * w * 0.96 + spread(5, r), h * (i % 2 ? 0.24 : 0.8) + spread(5, r)]);
      for (let i = 0; i <= 7; i++) pts.push([w * (i % 2 ? 0.02 : 0.98) + spread(6, r), h * (0.36 + i * 0.05) + spread(3, r)]);
      return line(pts);
    },
    ring(w, h, r) {
      const pts = [], start = -2.2 + spread(0.3, r);
      for (let i = 0; i <= 30; i++) {
        const t = i / 30, a = start + t * Math.PI * 4.3, g = 1 + t * 0.13;
        pts.push([w / 2 + Math.cos(a) * (w / 2 + 13) * g + spread(1.6, r), h / 2 + 2 + Math.sin(a) * (h / 2 + 4) * g + spread(1.4, r)]);
      }
      return line(pts);
    },
    box(w, h, r) {
      const j = () => spread(3.5, r);
      const side = (x1, y1, x2, y2) => [0, 0.03, 0.35, 0.7, 0.97, 1].map((t) => [x1 + (x2 - x1) * t + j() * 0.6, y1 + (y2 - y1) * t + j() * 0.6]);
      return line([...side(-4, 3, w + 10, -3), ...side(w + 3, -8, w - 2, h + 7), ...side(w + 6, h, -8, h + 4), ...side(1, h + 9, 3, -11), [18, -4], [w * 0.5, 4]]);
    },
  };

  const marks = [];
  function mark(host, kind, cls = "") {
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const el = svg("svg", { class: "mark " + cls, width: 1, height: 1, "aria-hidden": "true" });
    const path = svg("path", { pathLength: 1 }, el);
    const m = { host, kind, path, seed: (rand() * 1e9) | 0 };
    shape(m);
    host.append(el);
    marks.push(m);
    return el;
  }
  function shape(m) {
    m.path.setAttribute("d", shapes[m.kind](m.host.offsetWidth, m.host.offsetHeight, rng(m.seed)));
  }

  // A flourish of frankly offensive ornateness. Several offset copies of one
  // path behave like a broad nib: thick on one diagonal, hairline on the other.
  function flourish(el) {
    const pts = [];
    const turns = 12.5, steps = 420; // ends at the bottom of a loop, heading left
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, a = (0.75 + t * turns) * Math.PI * 2;
      const run = 1 - Math.pow(1 - t, 1.7); // loops bunch up into a spiral
      const r = 9 + 26 * Math.sin(Math.min(1, t * 1.7) * Math.PI) ** 2 + 44 * Math.pow(t, 5);
      pts.push([24 + run * 740 + Math.cos(a) * r * 1.35, 78 - run * 16 + Math.sin(a) * r * 0.85]);
    }
    const [ex, ey] = pts[pts.length - 1];
    for (let i = 1; i <= 40; i++) { // and one long swoop home, with a wiggle
      const t = i / 40;
      pts.push([ex - t * 700, ey + Math.sin(t * Math.PI * 2.5) * 16 * t + t * 24]);
    }
    const d = line(pts);
    for (let i = 0; i < 5; i++) svg("path", { d, pathLength: 1, "stroke-width": 0.85, transform: `translate(${i * 0.62} ${-i * 0.55})` }, el);
  }

  /* ───────────── the quill ───────────── */

  let layer, quill, pen = { x: 0, y: 0, a: 0 };
  const queue = [];
  let running = false, last = 0, carry = 0, flight = null;

  function makeQuill() {
    quill = svg("svg", { id: "quill", "aria-hidden": "true" });
    const g = svg("g", { class: "plume" }, svg("g", { transform: `scale(${innerWidth < 720 ? 0.6 : 1})` }, quill));
    let barbs = "";
    for (let i = 0; i < 17; i++) {
      const t = i / 17, x = 27 + t * 72, y = -49 - t * 104, k = Math.sin((0.18 + t * 0.75) * Math.PI);
      barbs += `M${x} ${y}q${-10 * k} ${-5} ${-15 * k} ${-19 * k - 3}M${x} ${y}q${9 * k} ${1} ${17 * k} ${-9 * k - 2}`;
    }
    svg("path", { d: "M22 -40C14 -50 10 -62 11 -74L18 -68C12 -84 16 -98 24 -110L29 -101C28 -120 42 -138 58 -149L60 -140C70 -156 92 -168 116 -174C118 -154 112 -138 104 -126L95 -127L100 -117C92 -100 82 -88 71 -79L64 -83L66 -74C54 -60 38 -48 22 -40Z", fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 1.6, "stroke-linejoin": "round" }, g);
    svg("path", { d: barbs, fill: "none", stroke: "var(--ink)", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
    svg("path", { d: "M0 0L10 -20C30 -56 66 -112 116 -174", fill: "none", stroke: "var(--ink)", "stroke-width": 2.6, "stroke-linecap": "round" }, g);
    svg("path", { d: "M0 0L5 -17L13 -15Z", fill: "var(--ink)" }, g);
    layer.append(quill);
  }

  function place() {
    quill.style.transform = `translate(${pen.x.toFixed(1)}px,${pen.y.toFixed(1)}px) rotate(${pen.a.toFixed(1)}deg)`;
  }

  function home() {
    const b = $("#theme-toggle svg").getBoundingClientRect();
    return { x: b.left + scrollX + b.width * 0.5, y: b.top + scrollY + b.height * 0.3 };
  }

  // Everything writable, in reading order
  function itemsOf(block) {
    const items = [];
    const seen = new Set();
    $$(".l, .mark:not(.loop) path, .flourish, .tick path", block).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (el.classList.contains("l")) items.push({ el, cost: 1 });
      else {
        const paths = el.classList.contains("flourish") ? $$("path", el) : [el];
        items.push({ el: paths[0], paths, cost: el.classList.contains("flourish") ? 130 : el.closest(".tick") ? 4 : 22, p: 0 });
      }
    });
    // Marks sit last in their host, so scribbles land right after the word. Nice.
    return items;
  }

  function hide(it) {
    if (it.paths) it.paths.forEach((p) => { p.style.strokeDasharray = "1 2"; p.style.strokeDashoffset = 1.02; p.style.visibility = "hidden"; });
    else it.el.classList.add("todo");
  }
  function show(it, animate) {
    if (it.paths) it.paths.forEach((p) => { p.style.strokeDasharray = p.style.strokeDashoffset = p.style.visibility = ""; });
    else { it.el.classList.remove("todo"); if (animate) it.el.classList.add("fresh"); }
  }

  function enqueue(items) {
    const cost = items.reduce((s, it) => s + it.cost, 0);
    // Long posts just get written faster; no block takes more than ~2.6s
    queue.push({ items, i: 0, speed: Math.max(125, cost / 2.6) });
    if (!running) { running = true; last = 0; quill.classList.add("busy"); requestAnimationFrame(tick); }
  }

  function finishAll() {
    for (const job of queue) for (; job.i < job.items.length; job.i++) show(job.items[job.i]);
    queue.length = 0;
  }

  function tick(now) {
    const dt = Math.min(50, last ? now - last : 16);
    last = now;
    let tip = null;
    const job = queue[0];
    if (job) {
      flight = null;
      carry += (dt / 1000) * job.speed;
      while (job.i < job.items.length && carry > 0) {
        const it = job.items[job.i];
        if (it.paths) {
          const used = Math.min(carry, it.cost * (1 - it.p));
          it.p += used / it.cost;
          carry -= used;
          it.paths.forEach((p) => { p.style.visibility = "visible"; p.style.strokeDashoffset = Math.max(0, 1 - it.p); });
          const m = it.el.getScreenCTM();
          if (m) {
            const q = it.el.getPointAtLength(it.el.getTotalLength() * Math.min(1, it.p)).matrixTransform(m);
            tip = { x: q.x + scrollX, y: q.y + scrollY };
          }
          if (it.p < 0.999) break;
          show(it);
        } else {
          show(it, true);
          carry -= 1;
          tip = it.el;
        }
        job.i++;
      }
      if (tip instanceof Element) {
        const b = tip.getBoundingClientRect();
        tip = { x: b.right + scrollX, y: b.bottom + scrollY - b.height * (0.35 + 0.18 * Math.sin(now / 24)) };
      }
      if (job.i >= job.items.length) queue.shift();
      if (tip) {
        pen.x += (tip.x - pen.x) * 0.55;
        pen.y += (tip.y - pen.y) * 0.55;
        pen.a = Math.sin(now / 60) * 5;
      }
    } else {
      // Fly back to the inkwell, with a pirouette for no reason
      if (!flight) {
        const h = home();
        flight = { t: 0, x: pen.x, y: pen.y, h, dur: Math.min(1500, 600 + Math.hypot(h.x - pen.x, h.y - pen.y) * 0.6) };
        quill.classList.remove("busy");
      }
      flight.t = Math.min(1, flight.t + dt / flight.dur);
      const e = flight.t < 0.5 ? 2 * flight.t ** 2 : 1 - (2 - 2 * flight.t) ** 2 / 2;
      pen.x = flight.x + (flight.h.x - flight.x) * e + Math.sin(e * Math.PI) * 60;
      pen.y = flight.y + (flight.h.y - flight.y) * e - Math.sin(e * Math.PI) * 50;
      pen.a = 360 * e;
      if (flight.t >= 1) { pen.a = 0; place(); running = false; flight = null; return; }
    }
    place();
    requestAnimationFrame(tick);
  }

  /* ───────────── blots ───────────── */

  function splat(x, y, size, temp) {
    const r = temp ? Math.random : rand;
    const el = svg("svg", { class: "splat" + (temp ? " temp" : ""), "aria-hidden": "true" });
    el.style.left = x + "px";
    el.style.top = y + "px";
    const blob = svg("g", { class: "blob" }, el);
    const n = 26, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const R = size * (r() < 0.2 ? 1.25 + r() * 0.55 : 0.8 + r() * 0.24);
      pts.push([Math.cos(a) * R, Math.sin(a) * R]);
    }
    const mid = (p, q) => `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
    let d = "M" + mid(pts[n - 1], pts[0]);
    pts.forEach((p, i) => { d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, pts[(i + 1) % n])}`; });
    svg("path", { d: d + "Z" }, blob);
    const specks = 5 + r() * 9;
    for (let i = 0; i < specks; i++) {
      const a = r() * Math.PI * 2, D = size * (1.5 + r() * r() * 3.2), s = size * (0.04 + r() * 0.15);
      svg("ellipse", { cx: (Math.cos(a) * D).toFixed(1), cy: (Math.sin(a) * D).toFixed(1), rx: (s * 1.7).toFixed(1), ry: s.toFixed(1), transform: `rotate(${((a * 180) / Math.PI).toFixed(0)} ${(Math.cos(a) * D).toFixed(1)} ${(Math.sin(a) * D).toFixed(1)})` }, blob);
    }
    if (r() < 0.6) {
      const h = size * (2 + r() * 3), w = size * 0.13;
      svg("path", { class: "drip", d: `M${-w * 2} 0Q${-w} ${size} ${-w * 0.7} ${h}a${w} ${w} 0 1 0 ${w * 1.4} 0Q${w} ${size} ${w * 2} 0Z` }, el);
    }
    layer.append(el);
    if (temp) {
      setTimeout(() => el.remove(), 6700);
      const all = $$(".splat.temp", layer);
      if (all.length > 12) all[0].remove();
    }
  }

  /* ───────────── cursor trail ───────────── */

  function trail() {
    const c = document.createElement("canvas");
    c.id = "trail";
    c.setAttribute("aria-hidden", "true");
    document.body.append(c);
    const ctx = c.getContext("2d");
    const LIFE = 1100;
    let pts = [], on = false;
    const fit = () => {
      const k = Math.min(2, devicePixelRatio || 1);
      c.width = innerWidth * k; c.height = innerHeight * k;
      ctx.setTransform(k, 0, 0, k, 0, 0);
    };
    fit();
    addEventListener("resize", fit);
    function paint() {
      const now = performance.now();
      pts = pts.filter((p) => now - p.t < LIFE);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.strokeStyle = getComputedStyle(root).getPropertyValue("--ink");
      ctx.lineCap = "round";
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (b.t - a.t > 120) continue;
        const speed = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, b.t - a.t);
        const age = 1 - (now - b.t) / LIFE;
        ctx.globalAlpha = age * 0.55;
        ctx.lineWidth = Math.max(0.5, 4.2 - speed * 1.5) * (0.35 + age * 0.65);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      if (pts.length) requestAnimationFrame(paint); else on = false;
    }
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (!on) { on = true; requestAnimationFrame(paint); }
    }, { passive: true });
  }

  /* ───────────── the wanderer ───────────── */

  function wanderer() {
    const s = $("#walk");
    if (!s) return;
    const G = 140; // ground
    let W = 0, ground;
    ground = svg("path", {}, s);
    const post = svg("g", {}, s);
    svg("path", { d: "M-2 0C2 -40 -3 -80 1 -118M2 1C5 -40 0 -80 4 -117" }, post);
    svg("path", { class: "fill", d: "M-12 -112L58 -116L76 -101L60 -86L-10 -84Z" }, post);
    svg("path", { class: "fill", d: "M16 -76L-60 -79L-80 -63L-62 -49L15 -50Z" }, post);
    svg("text", { x: 2, y: -93, transform: "rotate(-2)" }, post).textContent = "here";
    svg("text", { x: -54, y: -57, transform: "rotate(1)" }, post).textContent = "there";
    const man = svg("g", {}, s);
    const body = svg("path", {}, man);
    const head = svg("circle", { r: 9, class: "fill" }, man);
    const huh = svg("text", { "text-anchor": "middle" }, man);
    huh.style.fontSize = "30px";
    const fit = () => {
      W = s.clientWidth;
      const pts = [];
      for (let i = 0; i <= 24; i++) pts.push([(i / 24) * W, G + Math.sin(i * 1.7) * 2.5 + (i % 3)]);
      ground.setAttribute("d", line(pts));
      post.setAttribute("transform", `translate(${W * 0.72} ${G})`);
    };
    fit();
    addEventListener("resize", fit);

    let x = W * 0.2, goal = W * 0.55, wait = 0, dir = 1, phase = 0;
    function pose(moving) {
      const sw = moving ? Math.sin(phase) : 0.35, j = () => (calm ? 0 : (Math.random() - 0.5) * 1.3);
      const bob = moving ? Math.abs(Math.cos(phase)) * 3 : 0;
      const hip = G - 27 - bob, neck = hip - 25;
      const leg = (k) => {
        const lift = moving ? Math.max(0, Math.cos(phase) * k) * 7 : 0;
        return `M${j()} ${hip}L${sw * k * 6 + 3 + j()} ${hip + 13 - lift * 0.4}L${sw * k * 13 + j()} ${G - lift}l5 0`;
      };
      const arm = (k) => moving
        ? `M0 ${neck + 5}L${-sw * k * 7 - 2} ${neck + 14 + j()}L${-sw * k * 12 + 4} ${neck + 21}`
        : `M0 ${neck + 5}L${k * 11} ${neck + 11}L${k * 15} ${neck + 2 + j()}`; // shrug
      body.setAttribute("d", `M${j()} ${neck}L${j()} ${hip}` + leg(1) + leg(-1) + arm(1) + arm(-1));
      head.setAttribute("cx", 2 + j()); head.setAttribute("cy", neck - 9 + j() * 0.5);
      man.setAttribute("transform", `translate(${x.toFixed(1)} 0) scale(${dir} 1)`);
      huh.textContent = moving ? "" : "?";
      huh.setAttribute("transform", `translate(3 ${neck - 26}) scale(${dir} 1) rotate(${j() * 5})`);
    }
    if (calm) { x = W * 0.45; return pose(false); }
    let visible = false, prev = 0, frame = 0;
    function step(now) {
      if (!visible) return;
      requestAnimationFrame(step);
      if (now - frame < 80) return; // drawn on twos, like proper animation
      const dt = Math.min(200, now - (prev || now));
      prev = frame = now;
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) goal = W * (0.06 + Math.random() * 0.88);
        return pose(false);
      }
      dir = goal > x ? 1 : -1;
      x += dir * dt * 0.062;
      phase += dt * 0.0095;
      if (Math.abs(goal - x) < 12) wait = 1700;
      pose(true);
    }
    pose(true);
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) { prev = 0; requestAnimationFrame(step); }
    }).observe(s);
  }

  /* ───────────── leaving = crumpling the page up and throwing it away ───────────── */

  let leaving = false;
  function crumple(href) {
    leaving = true;
    finishAll();
    const sheet = $("#root");
    const vw = innerWidth, vh = innerHeight, top = scrollY;
    const cx = vw / 2, cy = top + vh / 2, R = Math.min(130, vw * 0.24);

    const c = svg("svg", { id: "creases", viewBox: `0 0 ${vw} ${vh}`, height: vh });
    c.style.top = top + "px";
    for (let i = 0; i < 90; i++) {
      const x = cx + (Math.random() - 0.5) * vw * 0.9, y = vh / 2 + (Math.random() - 0.5) * vh * 0.9, q = () => (Math.random() - 0.5) * 210;
      svg("path", { d: `M${x} ${y}l${q()} ${q()}l${q()} ${q()}Z`, fill: `rgba(var(--crease),${(Math.random() * 0.17).toFixed(2)})` }, c);
    }
    sheet.append(c);
    c.animate({ opacity: [0, 1] }, { duration: 260, fill: "both" });

    const N = 32;
    const ring = (k) => Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
      const edge = Math.min(vw / 2 / Math.abs(dx || 1e-6), vh / 2 / Math.abs(dy || 1e-6)) * 1.02;
      const ball = R * (0.8 + Math.random() * 0.38);
      const D = edge + (ball - edge) * k, J = k > 0 && k < 1 ? 0.84 + Math.random() * 0.32 : 1;
      return `${(cx + dx * D * J).toFixed(0)}px ${(cy + dy * D * J).toFixed(0)}px`;
    });
    const poly = (k) => `polygon(${ring(k).join(",")})`;
    sheet.style.transformOrigin = `${cx}px ${cy}px`;
    const anim = sheet.animate([
      { clipPath: poly(0), transform: "none", offset: 0 },
      { clipPath: poly(0.35), transform: "rotate(-3deg) scale(.97)", offset: 0.16 },
      { clipPath: poly(0.7), transform: "rotate(5deg) scale(.93)", offset: 0.34 },
      { clipPath: poly(1), transform: "rotate(-8deg) scale(.9)", offset: 0.5 },
      { clipPath: poly(1), transform: "translate(-3vw, 5vh) rotate(-26deg) scale(.86)", offset: 0.62, easing: "cubic-bezier(.5,0,.9,.6)" },
      { clipPath: poly(1), transform: `translate(${vw * 0.75}px, ${-vh * 0.8}px) rotate(520deg) scale(.35)`, offset: 1 },
    ], { duration: 950, fill: "forwards" });
    const go = () => { if (href) location.href = href; href = null; };
    anim.onfinish = go;
    setTimeout(go, 1200);
    addEventListener("pageshow", (e) => { // back button: un-throw it
      if (!e.persisted) return;
      anim.cancel(); c.remove(); leaving = false;
    }, { once: true });
  }

  /* ───────────── go ───────────── */

  document.addEventListener("DOMContentLoaded", async () => {
    const page = $("#page");
    await Promise.race([
      document.fonts.load("20px Sloppy").catch(() => {}),
      new Promise((r) => setTimeout(r, 2000)),
    ]);

    layer = document.createElement("div");
    layer.id = "ink-layer";
    layer.setAttribute("aria-hidden", "true");
    $("#root").append(layer);

    $$("[data-oops]").forEach((h) => {
      const o = document.createElement("span");
      o.className = "oops";
      o.setAttribute("aria-hidden", "true");
      o.textContent = h.dataset.oops;
      h.prepend(o);
    });
    handwriteAll(page);
    $$(".oops .sr").forEach((e) => e.remove());

    $$(".list:not(.post-list) li").forEach((li) => {
      const t = svg("svg", { class: "tick", viewBox: "0 0 26 24", "aria-hidden": "true" });
      svg("path", { pathLength: 1, "stroke-width": 2, d: `M2 ${11 + spread(2)}Q8 ${8 + spread(3)} 21 ${11 + spread(2)}L${13 + spread(2)} ${4 + spread(2)}L22 11L${12 + spread(2)} ${19 + spread(2)}` }, t);
      li.prepend(t);
    });
    $$(".flourish").forEach(flourish);
    $$(".oops").forEach((o) => mark(o, "scratch"));
    $$("[data-mark]").forEach((el) => mark(el, el.dataset.mark));

    // Loops around whatever you point at
    $$("a", page).forEach((a) => {
      let el = null;
      const on = () => {
        if (el || a.dataset.mark || a.getClientRects().length > 1) return;
        el = mark(a, "ring", "loop");
      };
      const off = () => {
        if (!el || a.matches(":hover, :focus-visible")) return;
        el.remove();
        marks.splice(marks.findIndex((m) => m.path.parentNode === el), 1);
        el = null;
      };
      a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") on(); });
      a.addEventListener("pointerleave", off);
      a.addEventListener("focus", () => { if (a.matches(":focus-visible")) on(); });
      a.addEventListener("blur", off);
    });

    makeQuill();
    const rest = () => { const h = home(); pen = { x: h.x, y: h.y, a: 0 }; place(); };
    rest();
    wanderer();

    // Accidents that happened before you arrived
    const W = $("#root").clientWidth, H = $("#root").clientHeight;
    if (W > 1080) {
      splat(W * 0.045, H * 0.4, 15);
      splat(W * 0.95, H * 0.56, 21);
      splat(W * 0.93, H * 0.6, 6);
    } else splat(W * 0.94, H * 0.55, 8);

    let t;
    addEventListener("resize", () => {
      clearTimeout(t);
      t = setTimeout(() => { marks.forEach(shape); if (!running) rest(); }, 150);
    });

    if (calm) { root.classList.add("ready"); return; }

    const blocks = $$("[data-write]").map((el) => ({ el, items: itemsOf(el) }));
    blocks.forEach((b) => b.items.forEach(hide));
    root.classList.add("ready");

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const b = blocks.find((k) => k.el === e.target);
        // Scrolled past already: no point performing for an empty room
        if (!e.isIntersecting && e.boundingClientRect.bottom > 0) continue;
        io.unobserve(e.target);
        if (e.isIntersecting) enqueue(b.items);
        else b.items.forEach((it) => show(it));
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    blocks.forEach((b) => io.observe(b.el));

    trail();

    // Impatient? Click or press a key and it's all written at once.
    addEventListener("keydown", finishAll);
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (e.target.closest("button, [data-typeset] .plot, [data-typeset] summary")) return;
      finishAll();
      if (e.detail && !a) splat(e.pageX, e.pageY, 9 + Math.random() * 17, true);
      if (!a || leaving || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(a.href, location.href);
      if (a.target === "_blank" || url.protocol !== location.protocol || url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      crumple(a.href);
    });
  });
})();
