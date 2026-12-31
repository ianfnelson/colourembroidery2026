"use strict";

// Greetings for special days. index.html loads this file only on one of those days, or when the address asks
// for one with ?occasion=, and it relies on the BANDS and textOn defined there.
// Nothing here may get in the way of the readings: full-screen effects ignore taps and clear themselves away.

// The wording: [main line, smaller line]. "\n" starts a new line.
const GREETINGS = {
  valentine:    ["I love you,\nJocelyn", "You have my heart,\nevery last stitch of it"],
  mothersday:   ["Happy Mother’s Day", "To the best of them, with all my love"],
  anniversary:  ["Happy anniversary, my love", "Still the best knot I ever tied"],
  birthday:     ["Happy birthday,\nmy love", "Tap the candles and make a wish"],
  thanksgiving: ["Happy Thanksgiving", "I’m thankful for you, every single day"],
  christmas:    ["Merry Christmas, Jocelyn", "With all my love"],
  newyear:      ["Happy New Year’s Eve", "Thank you for this one. Here’s to the next"],
};
const BUNTING = "JOCELYN";
const WISH_MADE = "Wish made. Don’t tell me!";
const GOBBLES = ["Gobble gobble!", "Thankful for you!", "Stitching, not stuffing!", "I hear the nut roast is lovely"];

const Occasions = (() => {
  // With Reduce Motion switched on, every scene is drawn in its finished state and the full-screen effects are skipped.
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const header = document.querySelector("header");
  const stripe = document.getElementById("stripe");
  const main = document.getElementById("main");
  const threads = BANDS.map(b => b[5]);
  const INK = "#1F2A36";

  // ---- Helpers -------------------------------------------------------------
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const ease = p => p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
  const pageWidth = () => document.documentElement.clientWidth;
  const centreOf = node => {
    const r = node.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  function html(tag, cls, parent) {
    const node = document.createElement(tag);
    node.className = cls;
    if (parent) parent.append(node);
    return node;
  }
  function button(cls, label, parent) {
    const node = html("button", `oc-button ${cls}`, parent);
    node.type = "button";
    node.setAttribute("aria-label", label);
    return node;
  }
  function svg(tag, attrs, parent) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.append(node);
    return node;
  }
  function canvas(cls, parent, w, h, maxScale = 3) {
    const node = html("canvas", cls, parent);
    const scale = Math.min(devicePixelRatio || 1, maxScale);
    node.width = w * scale;
    node.height = h * scale;
    node.style.width = `${w}px`;
    node.style.height = `${h}px`;
    const g = node.getContext("2d");
    g.scale(scale, scale);
    g.lineCap = g.lineJoin = "round";
    return g;
  }
  function addStyle(css) {
    html("style", "", document.head).textContent = css;
  }

  // Calls step(seconds since last frame) until it returns false.
  function loop(step) {
    let last = performance.now();
    requestAnimationFrame(function tick(now) {
      const dt = Math.min(Math.max(now - last, 0) / 1000, 1 / 30);
      last = now;
      if (step(dt) !== false) requestAnimationFrame(tick);
    });
  }
  // Calls draw(progress from 0 to 1) over the given time.
  function play(seconds, draw, done = () => {}) {
    if (still) { draw(1); done(); return; }
    let t = 0;
    draw(0);
    loop(dt => {
      t += dt;
      draw(Math.min(t / seconds, 1));
      if (t >= seconds) { done(); return false; }
    });
  }

  function greet(name) {
    const [line, small] = GREETINGS[name];
    const p = html("p", "oc-greeting", header);
    html("strong", "", p).textContent = line;
    html("small", "", p).textContent = small;
    return p;
  }

  // Turns rows of characters into [column, row, character], leaving out the dots.
  const cells = rows => rows.flatMap((row, y) => [...row].map((c, x) => [x, y, c])).filter(([, , c]) => c !== ".");
  const crossPath = (x, y, inset = .16) => {
    const a = inset, b = 1 - inset;
    return `M${x + a} ${y + b}L${x + b} ${y + a}M${x + a} ${y + a}L${x + b} ${y + b}`;
  };

  // A scatter of small stitched motifs floating up or down the whole screen.
  function drift({ motif, colours, count, size, rise = false, seconds = [6, 10], over = 4, from = null }) {
    if (still) return;
    const layer = html("div", "oc-layer", document.body);
    let longest = 0;
    for (let i = 0; i < count; i++) {
      const node = html("span", `oc-drift ${rise ? "oc-rise" : "oc-fall"}`, layer);
      const time = rand(...seconds), delay = rand(0, over), width = rand(...size);
      longest = Math.max(longest, time + delay);
      node.style.cssText = `left:${from ? from.x + rand(-50, 50) - width / 2 : (i + rand(.1, .9)) / count * pageWidth() - width / 2}px;` +
        `width:${width}px;color:${pick(colours)};--from:${from ? `${from.y}px` : "106vh"};--turn:${rand(8, 24)}deg;--sway:${rand(8, 26)}px;` +
        `animation-duration:${time}s;animation-delay:${delay}s`;
      node.innerHTML = motif;
      node.firstElementChild.style.animationDuration = `${rand(1.4, 2.6)}s`;
    }
    setTimeout(() => layer.remove(), longest * 1000 + 200);
  }

  // Snippets of thread, or petals, thrown from one or more points on the screen.
  function confetti({ from, colours, count, petals = false }) {
    if (still) return;
    const W = innerWidth, H = innerHeight;
    const layer = html("div", "oc-layer", document.body);
    const g = canvas("", layer, W, H, 2);
    const bits = from.flatMap(({ x, y, angle = -90, spread = 50, speed = [380, 820] }) =>
      Array.from({ length: Math.round(count / from.length) }, () => {
        const a = (angle + rand(-spread, spread)) * Math.PI / 180, v = rand(...speed);
        return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, turn: rand(0, 7), spin: rand(-7, 7),
          size: petals ? rand(4, 7) : rand(6, 11), bend: rand(-6, 6), sway: rand(0, 7), colour: pick(colours) };
      }));
    let t = 0;
    loop(dt => {
      t += dt;
      g.clearRect(0, 0, W, H);
      g.globalAlpha = Math.min(1, Math.max(0, 7 - t));
      let falling = false;
      for (const b of bits) {
        const drag = Math.exp(-(petals ? 2.6 : 1.9) * dt);
        b.vx *= drag;
        b.vy = b.vy * drag + (petals ? 260 : 420) * dt;
        b.x += (b.vx + Math.sin(t * 2.4 + b.sway) * 26) * dt;
        b.y += b.vy * dt;
        b.turn += b.spin * dt;
        if (b.y > H + 20) continue;
        falling = true;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.turn);
        g.beginPath();
        if (petals) {
          g.scale(1, .35 + .65 * Math.abs(Math.cos(t * 2 + b.sway)));
          g.ellipse(0, 0, b.size, b.size * .62, 0, 0, 7);
          g.fillStyle = b.colour;
          g.fill();
          g.lineWidth = .8;
          g.strokeStyle = "rgba(31,42,54,.16)";
        } else {
          g.moveTo(-b.size, 0);
          g.quadraticCurveTo(0, b.bend, b.size, 0);
          g.lineWidth = 3.2;
          g.strokeStyle = b.colour;
        }
        g.stroke();
        g.restore();
      }
      if (!falling || t > 7) { layer.remove(); return false; }
    });
  }

  addStyle(`
    html { overflow-x: clip; }
    header { position: relative; }
    .oc-button { appearance: none; border: 0; margin: 0; padding: 0; background: none; color: inherit; font: inherit;
      cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
    .oc-button svg, .oc-button canvas { display: block; }
    .oc-bleed { display: block; position: relative; width: 100vw; margin-left: calc(50% - 50vw); }
    .oc-greeting { margin: 12px 0 0; white-space: pre-line; animation: oc-appear .9s .5s ease-out both; }
    .oc-greeting strong { display: block; }
    .oc-greeting small { display: block; margin-top: 2px; font-size: 15px; color: var(--muted); }
    .oc-layer { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 10; }
    .oc-layer canvas { position: absolute; inset: 0; }
    .oc-drift { position: absolute; top: 0; animation: linear both; }
    .oc-drift svg { display: block; width: 100%; animation: oc-sway ease-in-out infinite alternate; }
    .oc-drift.oc-rise { animation-name: oc-rise; }
    .oc-drift.oc-fall { animation-name: oc-fall; }
    @keyframes oc-rise { from { transform: translateY(var(--from)); } to { transform: translateY(-12vh); } }
    @keyframes oc-fall { from { transform: translateY(-12vh); } to { transform: translateY(108vh); } }
    @keyframes oc-sway {
      from { transform: translateX(calc(var(--sway) * -1)) rotate(calc(var(--turn) * -1)); }
      to { transform: translateX(var(--sway)) rotate(var(--turn)); }
    }
    @keyframes oc-appear { from { opacity: 0; transform: translateY(8px); } }
    @keyframes oc-pop { from { transform: scale(0); } 70% { transform: scale(1.18); } }
    @media (prefers-reduced-motion: reduce) {
      [class^="oc-"], [class^="oc-"] * { animation: none !important; transition: none !important; }
    }
  `);

  // ---- Valentine's Day: a heart cross-stitches itself, and more float up the page ---------------------------------
  function valentine() {
    addStyle(`
      .oc-greeting { padding-right: 116px; }
      .oc-greeting strong { font: 700 37px/1.1 "Snell Roundhand", cursive; color: #D3264A; }
      .oc-greeting small { margin-top: 6px; }
      .oc-heart { position: absolute; right: 0; bottom: 4px; width: 108px; }
      .oc-heart svg { overflow: visible; animation: oc-beat 2.6s 3s ease-in-out infinite; }
      .oc-heart path { fill: none; stroke-width: .3; stroke-linecap: round; }
      .oc-heart .oc-stitch { animation: oc-appear-stitch .12s both; }
      @keyframes oc-appear-stitch { from { opacity: 0; } }
      @keyframes oc-beat { 0%, 36%, 100% { transform: scale(1); } 9%, 27% { transform: scale(1.09); } 18% { transform: scale(1.02); } }
    `);
    const HEART = [
      "..##...##..",
      ".####.####.",
      "###########",
      "###########",
      "###########",
      ".#########.",
      "..#######..",
      "...#####...",
      "....###....",
      ".....#.....",
    ];
    const SMALL = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
    const shades = ["#FF9DB0", "#FF7992", "#FF5773", "#EE546E", "#E0304F", "#C41E3F"];
    const motif = `<svg viewBox="0 0 7 6"><path d="${cells(SMALL).map(([x, y]) => crossPath(x, y)).join("")}"
      fill="none" stroke="currentColor" stroke-width=".38" stroke-linecap="round"/></svg>`;
    const hearts = more => drift({ motif, colours: shades, rise: true, ...more });

    const box = button("oc-heart", "Send more hearts", header);
    const art = svg("svg", { viewBox: "-.5 -.5 12 11" }, box);
    // Rows are worked alternately left to right and right to left, as she would stitch them.
    const order = cells(HEART).sort((a, b) => a[1] - b[1] || (a[1] % 2 ? b[0] - a[0] : a[0] - b[0]));
    const pace = 2.4 / order.length;
    order.forEach(([x, y], i) => {
      const shade = shades[Math.min(5, Math.floor((x + y * 1.3) / 4))];
      svg("path", { class: "oc-stitch", d: crossPath(x, y), stroke: shade, style: `animation-delay:${.3 + i * pace}s` }, art);
    });
    if (!still) {
      const needle = svg("g", {}, art);
      svg("path", { d: "M0 0L2.6 -2.6", stroke: "#8E99A5", style: "stroke-width:.26" }, needle);
      svg("path", { d: "M2.3 -2.3Q4.4 -3.2 4 -1T6 -2", stroke: "#E0304F", style: "stroke-width:.2" }, needle);
      play(.3 + 2.4, p => {
        const [x, y] = order[Math.max(0, Math.min(order.length - 1, Math.floor((p * 2.7 - .3) / pace)))];
        needle.setAttribute("transform", `translate(${x + .5} ${y + .5})`);
      }, () => needle.remove());
    }
    greet("valentine");
    hearts({ count: 26, size: [18, 50] });
    box.addEventListener("click", () => hearts({ count: 12, size: [14, 34], seconds: [2.5, 5], over: .6, from: centreOf(box) }));
  }

  // ---- Mother's Day: a garden grows along the top of the readings --------------------------------------------------
  function mothersday() {
    addStyle(`
      .oc-greeting strong { font: 700 28px/1.2 "Bradley Hand", "Noteworthy", cursive; color: #35791F; }
      .oc-garden { display: block; width: 100%; margin-top: -6px; }
      .oc-garden svg { overflow: visible; width: 100%; height: auto; }
      .oc-stem { fill: none; stroke-width: 2.6; stroke-linecap: round; stroke-dasharray: 1; animation: oc-grow .9s ease-out both; }
      .oc-bloom { animation: oc-pop .7s ease-out both; }
      .oc-swaying { animation: oc-breeze 3.4s ease-in-out infinite alternate; }
      .oc-trail { stroke: #6B7480; stroke-width: 1.4; stroke-linecap: round; animation: oc-fade 2.6s both; }
      @keyframes oc-grow { from { stroke-dashoffset: 1; opacity: 0; } 5% { opacity: 1; } to { stroke-dashoffset: 0; } }
      @keyframes oc-breeze { from { transform: rotate(-2.2deg); } to { transform: rotate(2.2deg); } }
      @keyframes oc-fade { to { opacity: 0; } }
    `);
    const H = 104, W = Math.round(main.clientWidth);
    const greens = ["#3F8F29", "#5FA02F", "#7FB335"];

    const petals = (g, count, d, attrs) => {
      for (let i = 0; i < count; i++) svg("path", { d, transform: `rotate(${i * 360 / count})`, ...attrs }, g);
    };
    const knots = (g, spots, r, colours) =>
      spots.forEach(([x, y], i) => svg("circle", { cx: x, cy: y, r, fill: colours[i % colours.length] }, g));

    const FLOWERS = {
      daisy(g) {
        petals(g, 11, "M0 -3C-4.4 -7 -3.6 -15 0 -15.5C3.6 -15 4.4 -7 0 -3Z", { fill: "#FFFFFF", stroke: "#94A8C6", "stroke-width": .9 });
        svg("circle", { r: 4.6, fill: "#FFB515" }, g);
        knots(g, [[-1.8, -1.6], [1.7, -1.7], [0, .4], [-2.2, 1.7], [2.2, 1.6], [0, -3], [0, 3.1]], 1.05, ["#FFE300", "#CD9D37"]);
      },
      daffodil(g) {
        petals(g, 6, "M0 0C-8 -5 -6.5 -14 0 -17.5C6.5 -14 8 -5 0 0Z", { fill: "#FFE300", stroke: "#E2AE12", "stroke-width": .9 });
        petals(g, 6, "M0 -7V-13", { fill: "none", stroke: "#FFB515", "stroke-width": 1, "stroke-linecap": "round" });
        svg("circle", { r: 6.4, fill: "#FFA32B", stroke: "#FF8313", "stroke-width": 1.8, "stroke-dasharray": "2.2 1.2" }, g);
        svg("circle", { r: 2.8, fill: "#E46A00" }, g);
      },
      tulip(g) {
        const colour = pick(["#FF7992", "#EE546E", "#FD5D35", "#835B8B"]);
        svg("path", { d: "M-9 -17C-12 -4 -7 3 0 3C7 3 12 -4 9 -17L4.4 -10L0 -19L-4.4 -10Z", fill: colour }, g);
        svg("path", { d: "M-6.4 -9V-3M-3.2 -8V0M0 -14V1M3.2 -8V0M6.4 -9V-3", fill: "none", stroke: "#FFFFFF", "stroke-opacity": .5, "stroke-width": 1, "stroke-linecap": "round" }, g);
      },
      lavender(g) {
        const spots = [];
        for (let i = 0; i < 9; i++) for (const side of i > 7 ? [0] : [-1, 1]) spots.push([side * (3.8 - i * .3), 10 - i * 4 + side]);
        knots(g, spots, 2.6, ["#835B8B", "#A98BC4", "#E3CBE3", "#835B8B", "#C3A2CF"]);
      },
      forgetmenot(g) {
        for (const [x, y] of [[-7, 1], [6, 3], [0, -8]]) {
          const f = svg("g", { transform: `translate(${x} ${y})` }, g);
          petals(f, 5, "M0 0C-4 -2.4 -3.4 -7 0 -7C3.4 -7 4 -2.4 0 0Z", { fill: "#6FA3E0", stroke: "#466A8E", "stroke-width": .5 });
          svg("circle", { r: 1.7, fill: "#FFE300" }, f);
        }
      },
    };

    const box = button("oc-garden", "Plant another flower");
    const art = svg("svg", { viewBox: `0 0 ${W} ${H}` }, box);
    main.before(box);

    function plant(x, kind, height, delay) {
      const root = svg("g", { transform: `translate(${x} ${H})` }, art);
      const g = svg("g", { class: "oc-swaying", style: `animation-delay:${rand(-4, 0)}s` }, root);
      const lean = rand(-7, 7), green = pick(greens);
      svg("path", { class: "oc-stem", pathLength: 1, d: `M0 2Q${-lean} ${-height / 2} ${lean} ${-height}`, stroke: green, style: `animation-delay:${delay}s` }, g);
      for (const side of [-1, 1]) {
        const leaf = svg("g", { class: "oc-bloom", style: `animation-delay:${delay + .35}s` }, g);
        const reach = side * rand(10, 15), tip = -height * rand(.45, .62);
        svg("path", { d: `M0 0C${reach * .2} ${tip * .7} ${reach * .7} ${tip * .9} ${reach} ${tip}C${reach * 1.1} ${tip * .5} ${reach * .7} ${tip * .1} 0 0Z`, fill: green, "fill-opacity": .85 }, leaf);
      }
      const top = svg("g", { transform: `translate(${lean} ${-height}) rotate(${lean * 1.5})` }, g);
      FLOWERS[kind](svg("g", { class: "oc-bloom", style: `animation-delay:${delay + .75}s` }, top));
    }

    const kinds = ["daffodil", "lavender", "daisy", "tulip", "forgetmenot"];
    const count = Math.max(9, Math.round(W / 32));
    for (let i = 0; i < count; i++) {
      const tall = i % 2 ? rand(38, 50) : rand(62, 80);
      plant((i + .5) / count * W + rand(-4, 4), kinds[i * 2 % kinds.length], tall, .3 + Math.abs(i - count / 2) * .16);
    }
    greet("mothersday");

    let planted = 0;
    box.addEventListener("click", e => {
      if (planted++ > 24) return;
      const r = box.getBoundingClientRect();
      // A click from the keyboard or VoiceOver has no position.
      const x = e.detail ? (e.clientX - r.left) / r.width * W : rand(12, W - 12);
      plant(x, pick(kinds), rand(34, 84), 0);
    });

    if (still) return;
    setTimeout(() => {
      const flight = svg("path", { fill: "none", d: `M-30 ${H * .5}C${W * .12} -20 ${W * .3} 0 ${W * .36} ${H * .3}S${W * .2} ${H * .7} ${W * .26} ${H * .2}
        S${W * .62} -30 ${W * .66} ${H * .22}S${W * .52} ${H * .5} ${W * .62} ${H * .1}S${W * .9} -20 ${W + 40} ${H * .3}` }, art);
      const trail = svg("g", {}, art), bee = svg("g", {}, art), body = svg("g", {}, bee);
      svg("ellipse", { cx: -2, cy: -6, rx: 4, ry: 6, fill: "#DCE9F2", stroke: "#94A8C6", "stroke-width": .7, transform: "rotate(-24)" }, body);
      svg("ellipse", { cx: 3, cy: -6, rx: 3.6, ry: 5.4, fill: "#DCE9F2", stroke: "#94A8C6", "stroke-width": .7, transform: "rotate(14)" }, body);
      svg("ellipse", { rx: 8, ry: 5.4, fill: "#FFB515" }, body);
      svg("path", { d: "M-3.6 -4.6V4.6M0 -5.2V5.2M3.6 -4.6V4.6", stroke: INK, "stroke-width": 1.8 }, body);
      svg("circle", { cx: 7.4, cy: -.6, r: 2.9, fill: INK }, body);
      const length = flight.getTotalLength();
      let dropped = 0;
      play(7, p => {
        const at = p * length, a = flight.getPointAtLength(at), b = flight.getPointAtLength(Math.min(length, at + 2));
        bee.setAttribute("transform", `translate(${a.x} ${a.y + Math.sin(p * 90) * 1.6})`);
        body.setAttribute("transform", `scale(${b.x < a.x ? -1 : 1} 1)`);
        for (; dropped + 14 < at; dropped += 9) {
          const c = flight.getPointAtLength(dropped), d = flight.getPointAtLength(dropped + 4.5);
          svg("line", { class: "oc-trail", x1: c.x, y1: c.y, x2: d.x, y2: d.y }, trail);
        }
      }, () => {
        bee.remove();
        setTimeout(() => trail.remove(), 2700);
      });
    }, 2600);
  }

  // ---- Wedding anniversary: two threads twist together and tie themselves into interlocking rings ------------------
  function anniversary() {
    addStyle(`
      .oc-greeting { text-align: center; margin-top: 2px; animation-delay: 2.6s; }
      .oc-greeting strong { font: italic 700 26px/1.2 Didot, "Bodoni 72", Georgia, serif; color: #2F5377; }
      .oc-knot { margin-top: 12px; }
      .oc-spark { position: absolute; width: 16px; height: 16px; margin: -8px; background: #D9A21B;
        clip-path: polygon(50% 0, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0 50%, 42% 42%); animation: oc-twinkle 2.4s ease-in-out infinite; }
      @keyframes oc-twinkle { 0%, 100% { transform: scale(0) rotate(0); } 50% { transform: scale(1) rotate(45deg); } }
    `);
    const W = pageWidth(), H = 96, cx = W / 2;
    const r = 31, apart = 38, amp = 5.5, cy = 38, baseline = cy + r + amp;
    // Each thread is a wave with one loop at a crest. The loops sit half a wavelength apart, so the waves
    // cross at every half wavelength and the two threads read as a twisted cord.
    const strand = (loopX, dir) => {
      const points = [], start = cx - dir * (cx + 14), end = cx + dir * (cx + 14);
      const crest = { x: loopX, y: cy + r };
      const wave = x => ({ x, y: baseline - amp * Math.cos((x - loopX) * Math.PI / apart) });
      for (let x = start; (loopX - x) * dir > 0; x += 1.5 * dir) points.push(wave(x));
      for (let a = 0; a < Math.PI * 2; a += 1.5 / r) points.push({ x: loopX + dir * r * Math.sin(a), y: cy + r * Math.cos(a) });
      points.push(crest);
      for (let x = loopX + 1.5 * dir; (end - x) * dir > 0; x += 1.5 * dir) points.push(wave(x));
      return points;
    };
    const blue = strand(cx - apart / 2, 1), rose = strand(cx + apart / 2, -1);

    // Rose is drawn over blue, so blue is drawn again wherever it should pass over: at the top of the rings and at every other twist.
    const over = [{ x: cx, y: cy - Math.sqrt(r * r - apart * apart / 4) }];
    for (let n = 1; n * apart < W; n += 2) for (const side of [-1, 1]) over.push({ x: cx + side * n * apart, y: baseline });
    const passesOver = blue.map(p => over.some(o => Math.hypot(o.x - p.x, o.y - p.y) < 10));

    const box = button("oc-bleed oc-knot", "Tie the knot again");
    const g = canvas("", box, W, H);
    header.append(box);

    function stitch(points, [dark, mid, light]) {
      if (points.length < 2) return;
      g.beginPath();
      points.forEach(p => g.lineTo(p.x, p.y));
      g.strokeStyle = dark; g.lineWidth = 6.4; g.stroke();
      g.strokeStyle = mid; g.lineWidth = 4.8; g.stroke();
      g.beginPath();
      for (let i = 2; i < points.length - 1; i += 3) {
        const a = Math.atan2(points[i + 1].y - points[i].y, points[i + 1].x - points[i].x) + .9;
        g.moveTo(points[i].x - Math.cos(a) * 1.9, points[i].y - Math.sin(a) * 1.9);
        g.lineTo(points[i].x + Math.cos(a) * 1.9, points[i].y + Math.sin(a) * 1.9);
      }
      g.strokeStyle = light; g.lineWidth = 1; g.stroke();
    }
    function needle(points, k) {
      const a = points[k - 1], b = points[Math.max(0, k - 4)];
      if (!a || !b || k >= points.length) return;
      const angle = Math.atan2(a.y - b.y, a.x - b.x);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(a.x + Math.cos(angle) * 24, a.y + Math.sin(angle) * 24);
      g.strokeStyle = "#7F8A96"; g.lineWidth = 2.4; g.stroke();
    }
    const BLUE = ["#2F4F70", "#5B86B4", "rgba(255,255,255,.5)"], ROSE = ["#B83450", "#FF7992", "rgba(255,255,255,.55)"];
    function draw(p) {
      const k = Math.floor(ease(p) * blue.length);
      g.clearRect(0, 0, W, H);
      stitch(blue.slice(0, k), BLUE);
      stitch(rose.slice(0, Math.floor(ease(p) * rose.length)), ROSE);
      for (let i = 0; i < k; i++) {
        if (!passesOver[i]) continue;
        const start = i;
        while (i < k && passesOver[i]) i++;
        stitch(blue.slice(start, i), BLUE);
      }
      needle(blue, k);
      needle(rose, k);
    }

    let tying = false;
    function tie() {
      if (tying) return;
      tying = true;
      box.querySelectorAll(".oc-spark").forEach(s => s.remove());
      play(4.2, draw, () => {
        tying = false;
        [[-44, 14], [47, 20], [0, 4], [-26, 58], [32, 62]].forEach(([x, y], i) => {
          const spark = html("span", "oc-spark", box);
          spark.style.cssText = `left:${cx + x}px;top:${y}px;animation-delay:${i * .45}s`;
        });
        confetti({ from: [{ ...centreOf(box), spread: 70, speed: [250, 900] }], petals: true, count: 90,
          colours: ["#FFFFFF", "#FFD9E0", "#FF9DB0", "#E3CBE3", "#B9CCE4", "#F6DC8C"] });
      });
    }
    greet("anniversary");
    tie();
    box.addEventListener("click", tie);
  }

  // ---- Birthday: bunting, thread confetti, and a cake whose candles can be blown out -------------------------------
  function birthday() {
    addStyle(`
      #stripe { display: none; }
      .oc-greeting { padding-right: 104px; }
      .oc-greeting strong { font: 400 31px/1.12 "Marker Felt", "Chalkboard SE", cursive; color: #C8385A; }
      .oc-bunting { height: 78px; margin-top: -12px; margin-bottom: 2px; animation: oc-drop 1.3s cubic-bezier(.3, 1.5, .5, 1) both; }
      .oc-bunting svg { display: block; margin: 0 auto; overflow: visible; }
      .oc-flag { animation: oc-breeze 1.7s ease-in-out infinite alternate; }
      .oc-cake { position: absolute; right: 0; bottom: 0; width: 98px; }
      .oc-cake svg { overflow: visible; }
      .oc-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: oc-flicker .5s ease-in-out infinite alternate; }
      .oc-candle g { transition: opacity .25s; }
      .oc-out .oc-candle g { opacity: 0; }
      .oc-smoke { fill: none; stroke: #9AA3AD; stroke-width: 1.6; stroke-linecap: round; opacity: 0; }
      .oc-out .oc-smoke { animation: oc-smoke 1.8s ease-out both; }
      @keyframes oc-drop { from { transform: translateY(-110px); } }
      @keyframes oc-breeze { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
      @keyframes oc-flicker { from { transform: scale(.9, .86) rotate(-5deg); } to { transform: scale(1.05, 1.12) rotate(5deg); } }
      @keyframes oc-smoke { from { opacity: .9; transform: none; } to { opacity: 0; transform: translateY(-16px); } }
    `);
    const W = Math.min(pageWidth(), 560), letters = [..." " + BUNTING + " "];
    const bunting = html("div", "oc-bleed oc-bunting");
    bunting.setAttribute("aria-hidden", "true");
    stripe.after(bunting);
    const line = svg("svg", { width: W, height: 78, viewBox: `0 0 ${W} 78` }, bunting);
    const sag = x => 5 + 24 * (1 - ((x - W / 2) / (W / 2)) ** 2);
    svg("path", { d: `M0 5Q${W / 2} 53 ${W} 5`, fill: "none", stroke: "#8A6A3E", "stroke-width": 2 }, line);
    const step = W / letters.length, half = Math.min(step * .44, 24);
    const colours = ["#FA3203", "#FF8313", "#FFB515", "#7FB335", "#3F8F29", "#12AEBA", "#466A8E", "#835B8B", "#FF5773"];
    letters.forEach((letter, i) => {
      const x = (i + .5) * step, colour = colours[i % colours.length];
      const slope = Math.atan2(sag(x + 5) - sag(x - 5), 10) * 180 / Math.PI;
      const flag = svg("g", { class: "oc-flag", style: `animation-delay:${-i * .37}s` },
        svg("g", { transform: `translate(${x} ${sag(x)}) rotate(${slope})` }, line));
      svg("path", { d: `M${-half} 0H${half}L0 ${half * 2.5}Z`, fill: colour }, flag);
      svg("path", { d: `M${-half + 5} 3H${half - 5}L0 ${half * 2.5 - 8}Z`, fill: "none", stroke: textOn(colour), "stroke-opacity": .7, "stroke-width": 1.2, "stroke-dasharray": "3 2.4" }, flag);
      const text = svg("text", { y: half * 1.13, "text-anchor": "middle", fill: textOn(colour), "font-size": half * 1.02, "font-weight": 800 }, flag);
      text.textContent = letter;
    });

    const cake = button("oc-cake", "Blow out the candles", header);
    const art = svg("svg", { viewBox: "0 0 96 92" }, cake);
    svg("ellipse", { cx: 48, cy: 85, rx: 46, ry: 5.5, fill: "#B9CCE4" }, art);
    svg("path", { d: "M10 56H86V80Q86 85 80 85H16Q10 85 10 80Z", fill: "#FF7992" }, art);
    svg("path", { d: "M10 60V55Q10 51 14 51H82Q86 51 86 55V60Q82 68 78 60Q73 71 68 61Q63 68 58 61Q53 72 48 61Q43 68 38 61Q33 71 28 61Q23 68 18 60Q14 67 10 60Z", fill: "#FFFFFF" }, art);
    svg("path", { d: "M16 77H81", stroke: "#FFFFFF", "stroke-width": 2, "stroke-dasharray": "5 4", "stroke-linecap": "round" }, art);
    svg("path", { d: "M24 34H72V51H24Z", fill: "#FFE36B" }, art);
    svg("path", { d: "M24 37V32Q24 28 28 28H68Q72 28 72 32V37Q68 44 64 37Q59 47 54 38Q48 45 42 38Q37 47 32 37Q28 44 24 37Z", fill: "#12AEBA" }, art);
    [34, 48, 62].forEach((x, i) => {
      const candle = svg("g", { class: "oc-candle", transform: `translate(${x} 28)` }, art);
      svg("path", { d: "M0 0V-13", stroke: ["#835B8B", "#FF5773", "#3F8F29"][i], "stroke-width": 4.6 }, candle);
      svg("path", { d: "M0 -1V-13", stroke: "#FFFFFF", "stroke-width": 4.6, "stroke-dasharray": "1.8 2.6" }, candle);
      const lit = svg("g", {}, candle);
      svg("circle", { cy: -20, r: 9, fill: "#FFB515", "fill-opacity": .22 }, lit);
      svg("path", { class: "oc-flame", d: "M0 -14C-5 -17 -3 -22 0 -27C3 -22 5 -17 0 -14Z", fill: "#FF8313", stroke: "#FFE300", "stroke-width": 1.2, style: `animation-delay:${-i * .21}s` }, lit);
      svg("path", { class: "oc-smoke", d: "M0 -15Q-4 -19 0 -23T0 -31" }, candle);
    });
    const small = greet("birthday").querySelector("small");

    if (!still) setTimeout(() => confetti({ colours: threads, count: 150, from: [
      { x: -10, y: innerHeight * .7, angle: -65, spread: 18, speed: [500, 1500] },
      { x: innerWidth + 10, y: innerHeight * .7, angle: -115, spread: 18, speed: [500, 1500] },
    ] }), 900);

    cake.addEventListener("click", () => {
      if (cake.classList.contains("oc-out")) return;
      cake.classList.add("oc-out");
      small.textContent = WISH_MADE;
      confetti({ colours: threads, count: 90, from: [{ ...centreOf(cake), angle: -105, spread: 60, speed: [250, 900] }] });
      // Trick candles: they come back so she can do it again.
      setTimeout(() => cake.classList.remove("oc-out"), 4500);
    });
  }

  // ---- Thanksgiving: a turkey struts in and fans a tail of all the threads -----------------------------------------
  function thanksgiving() {
    addStyle(`
      .oc-greeting strong { font: 700 25px/1.2 "American Typewriter", Rockwell, serif; color: #A84E10; }
      .oc-yard { height: 112px; margin-top: -8px; overflow: hidden; }
      .oc-turkey { position: absolute; bottom: 0; left: 0; width: 176px; }
      .oc-turkey svg { overflow: visible; }
      .oc-feather { transform: rotate(var(--shut)); transition: transform .55s cubic-bezier(.3, 1.6, .5, 1); }
      .oc-fanned .oc-feather { transform: rotate(var(--open)); }
      .oc-shake svg { animation: oc-shake .12s linear 6 alternate; }
      .oc-lid { animation: oc-blink 4s infinite; }
      .oc-bubble { position: absolute; max-width: 150px; padding: 7px 12px; border-radius: 16px; background: var(--card); color: #7A3A0C;
        font: 700 14px/1.25 "American Typewriter", Rockwell, serif; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,.14);
        transform-origin: 100% 100%; animation: oc-pop .4s ease-out both; }
      .oc-bubble::after { content: ""; position: absolute; right: -7px; bottom: 9px; border: 6px solid transparent; border-left-color: var(--card); border-right: 0; }
      @keyframes oc-shake { from { transform: translateX(-2px) rotate(-1deg); } to { transform: translateX(2px) rotate(1deg); } }
      @keyframes oc-blink { 0%, 93%, 100% { opacity: 0; } 95%, 98% { opacity: 1; } }
    `);
    const yard = html("div", "oc-bleed oc-yard");
    main.before(yard);
    const bird = button("oc-turkey", "Gobble", yard);
    const art = svg("svg", { viewBox: "-88 -108 176 110" }, bird);

    const tail = svg("g", { transform: "translate(6 -40)" }, art);
    threads.forEach((colour, i) => {
      const f = i / (threads.length - 1);
      const g = svg("g", { class: "oc-feather", style: `--shut:${68 + f * 14}deg;--open:${-104 + f * 208}deg;transition-delay:${i * 22}ms` }, tail);
      svg("path", { d: "M0 0C-5 -18 -8.5 -44 -5.5 -56Q0 -66 5.5 -56C8.5 -44 5 -18 0 0Z", fill: colour, stroke: "rgba(31,42,54,.28)", "stroke-width": .8 }, g);
      svg("path", { d: "M0 -30V-56", stroke: textOn(colour), "stroke-opacity": .6, "stroke-width": 1, "stroke-dasharray": "3 2.4", "stroke-linecap": "round" }, g);
    });

    const legs = [-5, 9].map(x => {
      const leg = svg("g", {}, svg("g", { transform: `translate(${x} -20)` }, art));
      svg("path", { d: "M0 0V19M0 19L-8 19.5M0 19L-6 15.5M0 19L4 19.5", fill: "none", stroke: "#E07A12", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }, leg);
      return leg;
    });
    const body = svg("g", {}, art);
    svg("path", { d: "M-16 -34C-26 -48 -28 -60 -26 -72L-14 -72C-12 -62 -8 -54 2 -50Z", fill: "#7B4B28" }, body);
    svg("ellipse", { cx: 3, cy: -36, rx: 27, ry: 22, fill: "#8A5630" }, body);
    svg("path", { d: "M-4 -44C6 -50 24 -46 28 -34C18 -24 2 -26 -4 -44Z", fill: "#CD9D37" }, body);
    svg("path", { d: "M3 -41Q10 -34 20 -33M8 -43Q14 -38 23 -37M4 -37Q9 -31 16 -30", fill: "none", stroke: "#8A5630", "stroke-width": 1.3, "stroke-dasharray": "3 2", "stroke-linecap": "round" }, body);
    svg("path", { d: "M-16 -30Q-10 -21 -1 -19M-19 -36Q-17 -31 -14 -28", fill: "none", stroke: "#C98F5C", "stroke-width": 1.4, "stroke-dasharray": "3 3", "stroke-linecap": "round" }, body);
    const head = svg("g", {}, body);
    svg("circle", { cx: -21, cy: -76, r: 10.5, fill: "#8A5630" }, head);
    svg("path", { d: "M-30 -79L-41 -74L-30 -71Z", fill: "#FFA32B" }, head);
    svg("path", { d: "M-32 -73C-37 -66 -34 -58 -30 -58C-26 -58 -26 -66 -28 -72Z", fill: "#FA3203" }, head);
    svg("circle", { cx: -24, cy: -79, r: 3.4, fill: "#FFFFFF" }, head);
    svg("circle", { cx: -25, cy: -79, r: 1.7, fill: INK }, head);
    svg("circle", { class: "oc-lid", cx: -24, cy: -79, r: 3.6, fill: "#7B4B28", opacity: 0 }, head);

    const W = pageWidth(), rest = Math.min(W / 2 + 6, W - 176);
    let bubble, said = 0;
    function gobble() {
      if (bubble) bubble.remove();
      bubble = html("div", "oc-bubble", yard);
      bubble.setAttribute("aria-live", "polite");
      bubble.style.right = `${W - rest - 42}px`;
      bubble.style.bottom = "56px";
      bubble.textContent = GOBBLES[said++ % GOBBLES.length];
    }
    greet("thanksgiving");
    play(4, p => {
      const walked = 1 - (1 - p) ** 1.4, stride = Math.sin(walked * Math.PI * 9), moving = Math.min(1, (1 - p) * 12);
      bird.style.transform = `translateX(${W + 40 + (rest - W - 40) * walked}px)`;
      legs[0].setAttribute("transform", `rotate(${stride * 26 * moving})`);
      legs[1].setAttribute("transform", `rotate(${-stride * 26 * moving})`);
      body.setAttribute("transform", `translate(0 ${-Math.abs(stride) * 2.5 * moving})`);
      head.setAttribute("transform", `translate(${stride * 3 * moving} 0)`);
    }, () => {
      bird.classList.add("oc-fanned");
      setTimeout(gobble, still ? 0 : 1000);
    });
    let busy = false;
    bird.addEventListener("click", () => {
      if (busy || !bubble) return;
      busy = true;
      bird.classList.remove("oc-fanned");
      setTimeout(() => {
        bird.classList.add("oc-fanned", "oc-shake");
        gobble();
        setTimeout(() => { bird.classList.remove("oc-shake"); busy = false; }, 1000);
      }, still ? 0 : 650);
    });
  }

  // ---- Christmas: a festive band stitches itself across the top while stitched snow falls --------------------------
  function christmas() {
    addStyle(`
      #stripe { display: none; }
      .oc-greeting strong { font: 700 30px/1.2 "Snell Roundhand", cursive; color: #A8202B; }
      .oc-sampler { margin-top: -12px; margin-bottom: 16px; background: #A8202B; }
    `);
    const TREE = [
      ".....*.....",
      "....***....",
      ".....#.....",
      "....###....",
      "...##o##...",
      "....###....",
      "...#o###...",
      "..#####o#..",
      "...#####...",
      "..#o###o#..",
      ".####o####.",
      "##o#####o##",
      ".....=.....",
      ".....=.....",
    ];
    const DEER = [
      ".......#.#..#",
      ".......#.#.#.",
      "........####.",
      ".........##..",
      ".........####",
      ".........###n",
      "#.......###..",
      ".##########..",
      "..#########..",
      "..#########..",
      "..##....###..",
      "..#.#...#.#..",
      "..#.#...#.#..",
      "..#..#..#..#.",
    ];
    const FLAKE = [
      "....#....",
      "..#.#.#..",
      ".#..#..#.",
      "...#.#...",
      "###.#.###",
      "...#.#...",
      ".#..#..#.",
      "..#.#.#..",
      "....#....",
    ];
    const flip = rows => rows.map(row => [...row].reverse().join(""));
    const W = pageWidth(), size = 5, cols = Math.ceil(W / size), rows = 22, middle = Math.floor(cols / 2);
    const box = button("oc-bleed oc-sampler", "Make the reindeer jump");
    const g = canvas("", box, W, rows * size);
    stripe.after(box);

    const stitches = [];
    const add = (motif, left, top, deer = -1) => cells(motif).forEach(([x, y, c]) => stitches.push({ x: left + x, y: top + y, c, deer }));
    for (let x = 0; x < cols; x++) {
      const k = Math.abs(x - middle) % 4;
      for (const [row, edge] of [[1, 0], [rows - 2, rows - 1]]) {
        if (k !== 2) stitches.push({ x, y: edge, c: "#", deer: -1 });
        if (k === 0) stitches.push({ x, y: row, c: "#", deer: -1 });
      }
    }
    add(TREE, middle - 5, 4);
    add(DEER, middle - 21, 4, 0);
    add(flip(DEER), middle + 9, 4, 1);
    for (let left = middle + 25; left < cols; left += 27) {
      add(FLAKE, left, 6);
      add(FLAKE, 2 * middle - left - 8, 6);
      add(TREE, left + 11, 4);
      add(TREE, 2 * middle - left - 21, 4);
    }
    // Worked outwards from the middle, as a sampler is.
    stitches.forEach(s => { s.at = Math.min(.97, (Math.abs(s.x - middle) / middle * .85 + rand(0, .12))); });
    const bulbs = stitches.filter(s => s.c === "o");
    const bright = threads.filter(c => textOn(c) !== "#FFFFFF").concat("#FA3203", "#12AEBA");
    const relight = () => bulbs.forEach(b => { if (!b.colour || Math.random() < .4) b.colour = pick(bright); });

    const jump = [0, 0];
    function draw(p) {
      g.clearRect(0, 0, W, rows * size);
      g.fillStyle = "rgba(0,0,0,.13)";
      for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) g.fillRect(x * size - .5, y * size - .5, 1, 1);
      for (const s of stitches) {
        if (s.at > p) continue;
        const x = s.x * size, y = (s.y - (s.deer < 0 ? 0 : jump[s.deer])) * size;
        const colour = { "#": "#FBF6EC", "*": "#FFD84A", "=": "#CD9D37", n: "#FF6A3D", o: s.colour }[s.c];
        if (s.c === "o" || s.c === "n") {
          g.fillStyle = colour;
          g.globalAlpha = .35;
          g.beginPath();
          g.arc(x + size / 2, y + size / 2, size * .95, 0, 7);
          g.fill();
          g.globalAlpha = 1;
        }
        g.strokeStyle = colour;
        g.lineWidth = 1.7;
        g.beginPath();
        g.moveTo(x + .9, y + size - .9); g.lineTo(x + size - .9, y + .9);
        g.moveTo(x + .9, y + .9); g.lineTo(x + size - .9, y + size - .9);
        g.stroke();
      }
    }
    relight();
    let hopping = false;
    function hop() {
      if (hopping || still) return;
      hopping = true;
      const arc = [1, 2, 2, 1, 0];
      let frame = 0;
      const timer = setInterval(() => {
        jump[0] = arc[frame] ?? 0;
        jump[1] = arc[frame - 3] ?? 0;
        draw(1);
        if (++frame > 8) { clearInterval(timer); hopping = false; }
      }, 80);
    }
    play(3, p => draw(p), () => {
      if (still) return;
      hop();
      setInterval(() => { relight(); if (!hopping) draw(1); }, 700);
    });
    greet("christmas");

    const arm = "M0 0V-10M0 -5.5L-2.6 -8.1M0 -5.5L2.6 -8.1M0 -2.8L-2 -4.8M0 -2.8L2 -4.8";
    const motif = `<svg viewBox="-11 -11 22 22"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">${
      [0, 60, 120, 180, 240, 300].map(a => `<path d="${arm}" transform="rotate(${a})"/>`).join("")}</g></svg>`;
    const snow = count => drift({ motif, colours: ["#7FA6CC", "#94B8D8", "#A9C6E2", "#6C93BD"], count, size: [12, 32], seconds: [7, 12], over: 6 });
    snow(34);
    let flurries = 0;
    box.addEventListener("click", () => {
      hop();
      if (flurries < 3) {
        flurries++;
        snow(12);
        setTimeout(() => flurries--, 9000);
      }
    });
  }

  // ---- New Year's Eve: the header becomes the night sky over the village, with fireworks ---------------------------
  function newyear() {
    addStyle(`
      .oc-sky { position: absolute; top: 0; left: 0; right: 0; z-index: -1; overflow: hidden; border-radius: 0 0 22px 22px;
        background: linear-gradient(#070B22, #141D4A 55%, #3A3470 88%, #6A4A7E); animation: oc-appear-sky 1.2s both; }
      .oc-sky canvas { position: absolute; top: 0; left: 0; }
      .oc-star { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #FFFFFF; animation: oc-glimmer 3s ease-in-out infinite alternate; }
      .oc-village { position: absolute; left: 0; bottom: -1px; width: 100%; height: 62px; overflow: visible; }
      header { cursor: pointer; -webkit-tap-highlight-color: transparent; animation: oc-lights-down 1.2s both; }
      header .place, header .sub, .oc-greeting small { color: #C5CBE6; }
      header h1 { color: #FFFFFF; }
      .oc-greeting strong { font: 600 25px/1.25 Futura, "Avenir Next", sans-serif; letter-spacing: .01em; color: #FFD66B; }
      .oc-fuse { height: 122px; }
      nav { margin-top: 16px; }
      @keyframes oc-appear-sky { from { opacity: 0; } }
      @keyframes oc-glimmer { from { opacity: .9; } to { opacity: .2; } }
    `);
    document.querySelector('meta[name="theme-color"]').content = "#070B22";
    greet("newyear");
    html("div", "oc-fuse", header);

    const sky = html("div", "oc-sky", document.body);
    sky.setAttribute("aria-hidden", "true");
    const W = pageWidth(), H = Math.round(header.getBoundingClientRect().bottom + scrollY);
    sky.style.height = `${H}px`;
    for (let i = 0; i < 46; i++) {
      html("i", "oc-star", sky).style.cssText = `left:${rand(0, 100)}%;top:${rand(0, 72)}%;opacity:${rand(.3, .9)};animation-delay:${rand(-6, 0)}s`;
    }
    const g = canvas("", sky, W, H, 2);
    const village = svg("svg", { class: "oc-village", viewBox: "0 0 390 62", preserveAspectRatio: "xMidYMax meet" }, sky);
    svg("path", { fill: "#0A0D22", d: `M-2000 64V50H0V46H8V36L22 26L36 36V46H44V40L62 28H88L104 40V32H110V46H118
      Q120 34 130 34Q140 34 142 46H150V22H176V12H179V8H183V12H187V8H191V12H195V8H199V12H203V46H206Q208 38 216 38Q224 38 226 46H232V38L246 27L260 38V46H266
      V36L284 24H316L332 36V28H338V46H344Q346 32 357 32Q368 32 370 46H376V40L390 30L404 40V50H2400V64Z` }, village);
    svg("path", { fill: "#FFCB5C", d: "M17 38h4v5h-4zM25 38h4v5h-4zM66 40h4v4h-4zM82 40h4v4h-4zM187 20a3 3 0 0 1 6 0v7h-6zM157 32h3v7h-3zM165 32h3v7h-3zM244 38h5v5h-5zM286 36h4v5h-4zM298 36h4v5h-4zM312 36h4v5h-4z" }, village);

    // Dark threads would vanish against the sky.
    const colours = threads.filter(c => textOn(c) !== "#FFFFFF").concat("#FA3203", "#FF5773", "#12AEBA", "#EE546E");
    const rockets = [], sparks = [];
    const nextYear = String(Number(londonToday().slice(0, 4)) + 1);

    function yearPoints() {
      const c = document.createElement("canvas");
      c.width = 220; c.height = 70;
      const t = c.getContext("2d", { willReadFrequently: true });
      t.font = "700 66px Futura, 'Avenir Next', sans-serif";
      t.textAlign = "center";
      t.textBaseline = "middle";
      t.fillText(nextYear, 110, 37);
      const data = t.getImageData(0, 0, 220, 70).data, points = [];
      for (let y = 0; y < 70; y += 4) for (let x = 0; x < 220; x += 4) if (data[(y * 220 + x) * 4 + 3] > 128) points.push([(x - 110) * .82, (y - 35) * .82]);
      return points;
    }
    function burst(x, y, kind) {
      const colour = pick(colours), second = pick(colours);
      const spark = more => sparks.push({ x, y, trail: [], age: 0, life: rand(1, 1.6), drag: 2.1, fall: 46, colour, ...more });
      if (kind === "year") {
        for (const [dx, dy] of yearPoints()) spark({ goal: [x + dx, y + dy], origin: [x, y], life: rand(4.6, 5.4), colour: pick(["#FFD66B", "#FFE9A8", "#FFFFFF"]) });
      } else if (kind === "heart") {
        for (let i = 0; i < 60; i++) {
          const a = i / 60 * Math.PI * 2, k = 9.5;
          spark({ vx: 16 * Math.sin(a) ** 3 * k, vy: -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k, colour: "#FF5773", life: rand(1.5, 1.9), fall: 22 });
        }
      } else {
        const willow = kind === "willow", ring = kind === "ring";
        for (let i = 0; i < (ring ? 44 : 84); i++) {
          const a = ring ? i / 44 * Math.PI * 2 : rand(0, Math.PI * 2), v = ring ? 165 : 190 * Math.sqrt(Math.random());
          spark({ vx: Math.cos(a) * v, vy: Math.sin(a) * v * (ring ? .55 : 1), colour: willow ? "#FFCE6B" : i % 3 ? colour : second,
            ...(willow && { life: rand(1.8, 2.6), fall: 62 }) });
        }
      }
    }
    const launch = (x, y, kind) => rockets.push({ x, y: H - 30, goal: y, kind, vy: -Math.sqrt(2 * 300 * Math.max(20, H - 30 - y)) });

    // A faint tail behind a bright head.
    function streak(points, colour, width) {
      const alpha = g.globalAlpha, head = points.slice(-Math.ceil(points.length / 3) - 1);
      g.strokeStyle = colour;
      for (const [part, strength, thickness] of [[points, .35, width * .7], [head, 1, width]]) {
        g.globalAlpha = alpha * strength;
        g.lineWidth = thickness;
        g.beginPath();
        // The nudge keeps a spark visible while it hangs still: Safari draws nothing for a line of no length.
        part.forEach(([x, y], i) => g.lineTo(x + i * .01, y));
        g.stroke();
      }
      g.globalAlpha = alpha;
    }
    function step(dt) {
      g.clearRect(0, 0, W, H);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.vy += 300 * dt;
        r.y += r.vy * dt;
        streak([[r.x, r.y - r.vy * .09], [r.x, r.y - r.vy * .03], [r.x, r.y]], "#FFE3A3", 2);
        if (r.vy > -25) { rockets.splice(i, 1); burst(r.x, r.y, r.kind); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age > s.life) { sparks.splice(i, 1); continue; }
        s.trail.push([s.x, s.y]);
        if (s.trail.length > 15) s.trail.shift();
        if (s.goal && s.age < s.life - 1.1) {
          const p = 1 - (1 - Math.min(1, s.age / .8)) ** 3;
          s.x = s.origin[0] + (s.goal[0] - s.origin[0]) * p;
          s.y = s.origin[1] + (s.goal[1] - s.origin[1]) * p;
          s.vx = rand(-14, 14); s.vy = rand(-10, 6);
        } else {
          const drag = Math.exp(-s.drag * dt);
          s.vx *= drag;
          s.vy = s.vy * drag + s.fall * dt;
          s.x += s.vx * dt; s.y += s.vy * dt;
        }
        g.globalAlpha = Math.min(1, (s.life - s.age) * 1.8) * (s.goal && Math.random() < .12 ? .35 : 1);
        streak([...s.trail, [s.x, s.y]], s.colour, s.goal ? 2.8 : 2.2);
        g.globalAlpha = 1;
      }
      return rockets.length + sparks.length > 0;
    }

    // Runs only while something is in the air, so the phone can rest between fireworks.
    let running = false;
    function run() {
      if (running) return;
      running = true;
      let idle = 0;
      loop(dt => {
        idle = step(dt) ? 0 : idle + dt;
        if (idle < 1.5) return;
        g.clearRect(0, 0, W, H);
        running = false;
        return false;
      });
    }

    const low = H - 96;
    if (still) {
      burst(W * .8, 70, "ring");
      burst(W / 2, low, "year");
      for (let i = 0; i < 26; i++) step(1 / 30);
      return;
    }
    const kinds = ["peony", "ring", "willow", "peony", "heart"];
    const show = [[.8, .78, 80, "peony"], [1.7, .25, 110, "willow"], [2.5, .62, 60, "ring"], [3.2, .86, 130, "peony"], [3.7, .14, 70, "peony"],
      [4.6, .5, 90, "heart"], [5.6, .8, 60, "willow"], [6, .3, 80, "ring"], [6.5, .66, 120, "peony"], [7.6, .5, low, "year"]];
    for (const [at, x, y, kind] of show) setTimeout(() => { launch(W * x, y, kind); run(); }, at * 1000);

    let taps = 0;
    header.addEventListener("click", e => {
      if (rockets.length > 5) return;
      const y = e.clientY + scrollY;
      launch(e.clientX, Math.min(Math.max(y, 45), H - 70), kinds[taps++ % kinds.length]);
      run();
    });
  }

  return { valentine, mothersday, anniversary, birthday, thanksgiving, christmas, newyear };
})();
