// scene.js - draws the land, the cloud and the rain on a <canvas>.
// Everything is drawn from two numbers: green (0 dry to 1 alive) and rain (0 to 1).
'use strict';

const W = 1200; // we always draw on a 1200 x 760 picture...
const H = 760;  // ...and stretch it to fit the window
const GROUND = 540;

const clamp = (n) => Math.max(0, Math.min(1, n));
const mix = (a, b, t) => a + (b - a) * t;
// 0 until "from", then grows to 1 at "to". Used to make things appear in turn.
const between = (n, from, to) => clamp((n - from) / (to - from));

// Blends two colours, each written as [red, green, blue].
function colour(a, b, t) {
  return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(',')})`;
}

// Random numbers that come out the same every time, so the grass stays put.
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const rand = seeded(42);
const grass = Array.from({ length: 900 }, () => {
  const depth = rand();
  return { x: rand() * W, y: GROUND + 8 + depth * (H - GROUND), depth, lean: rand() - 0.5, start: rand() * 0.6 };
}).sort((a, b) => a.y - b.y);
const flowers = Array.from({ length: 60 }, () => (
  { x: rand() * W, y: GROUND + 50 + rand() * 150, pink: rand() > 0.5, start: 0.65 + rand() * 0.25 }));
const cracks = Array.from({ length: 34 }, () => {
  const x = rand() * W;
  const y = GROUND + 25 + rand() * 185;
  return Array.from({ length: 5 }, (_, i) => [x + i * 22 + rand() * 14, y + (rand() - 0.5) * 26]);
});
const drops = Array.from({ length: 420 }, () => ({ x: rand(), y: rand(), speed: 0.9 + rand() * 0.6 }));

function makeScene(canvas) {
  const c = canvas.getContext('2d');
  let time = 0;
  let puff = 0.5; // smooth copy of the chest movement

  function hills(green) {
    c.fillStyle = colour([196, 140, 98], [92, 134, 122], green);
    c.beginPath();
    c.moveTo(0, GROUND);
    c.lineTo(0, 455);
    c.bezierCurveTo(140, 400, 230, 395, 330, 450);
    c.bezierCurveTo(430, 500, 520, 420, 640, 435);
    c.bezierCurveTo(780, 455, 860, 380, 980, 392);
    c.bezierCurveTo(1080, 402, 1140, 440, W, 430);
    c.lineTo(W, GROUND);
    c.fill();
  }

  // A flat-topped acacia tree. Its leaves fill in as the land gets greener.
  function acacia(x, y, size, green) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.strokeStyle = '#5a3b28';
    c.lineCap = 'round';
    const branch = (width, ...p) => {
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.quadraticCurveTo(p[2], p[3], p[4], p[5]);
      c.stroke();
    };
    branch(13, 0, 0, 4, -50, -4, -90);
    branch(8, -4, -85, -20, -125, -75, -150);
    branch(8, -4, -88, 14, -125, 70, -155);
    branch(6, -4, -90, -4, -130, 0, -165);
    branch(4, -40, -134, -70, -140, -105, -152);
    branch(4, 38, -138, 70, -142, 105, -156);
    const leaves = between(green, 0.1, 0.7);
    c.fillStyle = colour([150, 128, 66], [62, 120, 58], leaves);
    c.globalAlpha = 0.25 + 0.75 * leaves;
    for (const [lx, ly, r] of [[-80, -158, 48], [-25, -172, 58], [35, -174, 60], [88, -160, 46]]) {
      c.beginPath();
      c.ellipse(lx, ly, r * mix(0.6, 1.1, leaves), 20 * mix(0.6, 1.1, leaves), 0, 0, 7);
      c.fill();
    }
    c.restore();
  }

  function giraffe(x, y, size, show) {
    if (show <= 0) return;
    c.save();
    c.globalAlpha = show;
    c.translate(x + (1 - show) * 120, y); // walks in from the right
    c.scale(size, size);
    c.strokeStyle = '#c98a45';
    c.fillStyle = '#c98a45';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 8;
    for (const lx of [-34, -22, 24, 36]) { // legs
      c.beginPath(); c.moveTo(lx, -85); c.lineTo(lx, 0); c.stroke();
    }
    c.beginPath(); c.ellipse(0, -98, 48, 25, -0.18 + Math.PI, 0, 7); c.fill(); // body
    c.beginPath(); // neck
    c.moveTo(-46, -100); c.lineTo(-78, -212); c.lineTo(-62, -214); c.lineTo(-14, -112); c.fill();
    c.beginPath(); c.ellipse(-82, -216, 22, 10, -0.35, 0, 7); c.fill(); // head
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(-70, -222); c.lineTo(-68, -238); c.moveTo(-62, -220); c.lineTo(-58, -235); c.stroke();
    c.beginPath(); c.moveTo(46, -104); c.quadraticCurveTo(60, -85, 55, -62); c.stroke(); // tail
    c.fillStyle = '#7d4a22'; // patches
    for (const [px, py, r] of [[-24, -102, 10], [-2, -108, 9], [18, -98, 10], [-8, -90, 8], [34, -108, 7],
      [-38, -124, 7], [-46, -146, 7], [-55, -168, 6], [-62, -190, 5]]) {
      c.beginPath(); c.ellipse(px, py, r, r * 0.8, 0.4, 0, 7); c.fill();
    }
    c.fillStyle = '#2b1a10';
    c.beginPath(); c.arc(-80, -219, 2.4, 0, 7); c.fill(); // eye
    c.restore();
  }

  function camel(x, y, size, show) {
    if (show <= 0) return;
    c.save();
    c.globalAlpha = show;
    c.translate(x - (1 - show) * 120, y); // walks in from the left
    c.scale(size, size);
    c.fillStyle = '#a8713d';
    c.strokeStyle = '#a8713d';
    c.lineCap = 'round';
    c.lineWidth = 8;
    for (const lx of [-32, -20, 24, 36]) {
      c.beginPath(); c.moveTo(lx, -60); c.lineTo(lx, 0); c.stroke();
    }
    c.beginPath(); c.ellipse(0, -72, 50, 23, 0, 0, 7); c.fill();
    c.beginPath(); // one hump: camels in Kenya are dromedaries
    c.moveTo(-34, -82); c.quadraticCurveTo(0, -140, 34, -82); c.fill();
    c.lineWidth = 15;
    c.beginPath(); c.moveTo(42, -74); c.quadraticCurveTo(72, -62, 80, -112); c.stroke(); // neck
    c.beginPath(); c.ellipse(91, -117, 20, 9, 0.15, 0, 7); c.fill();
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(78, -122); c.lineTo(75, -131); c.stroke(); // ear
    c.beginPath(); c.moveTo(-49, -76); c.quadraticCurveTo(-60, -60, -55, -42); c.stroke();
    c.fillStyle = '#2b1a10';
    c.beginPath(); c.arc(90, -120, 2.4, 0, 7); c.fill();
    c.restore();
  }

  function birds(show) {
    if (show <= 0) return;
    c.save();
    c.globalAlpha = show;
    c.strokeStyle = '#3a3a40';
    c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const x = ((time * 26 + i * 48) % (W + 300)) - 150;
      const y = 330 + (i % 3) * 20 + Math.sin(time + i) * 6;
      const flap = Math.sin(time * 6 + i) * 6;
      c.beginPath();
      c.moveTo(x - 13, y - flap);
      c.quadraticCurveTo(x - 5, y - 5, x, y);
      c.quadraticCurveTo(x + 5, y - 5, x + 13, y - flap);
      c.stroke();
    }
    c.restore();
  }

  // The cloud. "fill" is how full of rain it is, puff is your breathing.
  function cloud(fill, rain, happy) {
    const size = mix(0.72, 1.12, fill) * mix(0.94, 1.08, puff);
    c.save();
    c.translate(W / 2, 185 + Math.sin(time * 0.5) * 6);
    c.scale(size, size);
    c.fillStyle = colour([255, 250, 242], [150, 166, 190], rain * 0.75);
    c.beginPath();
    for (const [x, y, r] of [[-150, 22, 58], [-85, -22, 78], [0, -48, 95], [90, -20, 80], [155, 24, 56], [-50, 32, 66], [50, 34, 68]]) {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, 7);
    }
    c.fill();
    // The face: sleepy at first, smiling when it rains.
    c.strokeStyle = '#3d4454';
    c.fillStyle = '#3d4454';
    c.lineWidth = 6;
    c.lineCap = 'round';
    for (const x of [-38, 38]) {
      c.beginPath();
      if (happy > 0.35) c.arc(x, 0, 11, Math.PI * 1.1, Math.PI * 1.9); // smiling eyes
      else c.arc(x, -8, 11, Math.PI * 0.1, Math.PI * 0.9);             // sleeping eyes
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 14, 13, Math.PI * mix(0.35, 0.1, happy), Math.PI * mix(0.65, 0.9, happy));
    c.stroke();
    c.fillStyle = `rgba(240,130,130,${0.15 + happy * 0.35})`;
    for (const x of [-66, 66]) { c.beginPath(); c.ellipse(x, 16, 14, 9, 0, 0, 7); c.fill(); }
    c.restore();
  }

  function rainfall(rain, dt) {
    c.strokeStyle = 'rgba(214,232,250,0.8)';
    c.lineWidth = 2;
    c.beginPath();
    const count = Math.floor(drops.length * rain);
    for (let i = 0; i < count; i++) {
      const d = drops[i];
      d.y = (d.y + d.speed * dt) % 1;
      const x = W / 2 + (d.x - 0.5) * mix(420, 1250, d.y); // spreads as it falls
      const y = mix(255, H, d.y);
      c.moveTo(x, y);
      c.lineTo(x + (d.x - 0.5) * 8, y + 17);
    }
    c.stroke();
  }

  // Draws one picture. Called about 30 times a second.
  return function draw({ green, rain, chest, gather }, dt) {
    time += dt;
    puff += (chest - puff) * Math.min(1, dt * 5);

    // Fit the 1200 x 760 picture to the window, filling it completely.
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const scale = Math.max(canvas.width / W, canvas.height / H);
    c.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);

    // Sky, then sun, then hills
    const sky = c.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, colour([231, 160, 92], [104, 164, 204], green));
    sky.addColorStop(1, colour([250, 222, 170], [214, 236, 238], green));
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,240,196,0.85)';
    c.beginPath(); c.arc(965, 170, 52, 0, 7); c.fill();
    hills(green);

    // Ground
    const ground = c.createLinearGradient(0, GROUND, 0, H);
    ground.addColorStop(0, colour([206, 142, 88], [126, 164, 84], green));
    ground.addColorStop(1, colour([172, 104, 62], [74, 122, 58], green));
    c.fillStyle = ground;
    c.fillRect(0, GROUND, W, H - GROUND);

    // Cracks in the dry soil fade away as it gets wet
    c.strokeStyle = `rgba(104,58,34,${0.55 * (1 - between(green, 0, 0.4))})`;
    c.lineWidth = 2.5;
    for (const line of cracks) {
      c.beginPath();
      line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }

    birds(between(green, 0.3, 0.4));
    acacia(215, 580, 1.05, green);
    acacia(1050, 562, 0.75, green);
    camel(405, 612, 0.95, between(green, 0.5, 0.62));
    giraffe(850, 618, 1, between(green, 0.75, 0.88));

    // Grass: every blade starts growing at its own moment
    c.lineCap = 'round';
    for (const g of grass) {
      const grown = between(green, g.start, g.start + 0.4);
      if (grown <= 0) continue;
      const tall = grown * mix(8, 30, g.depth);
      const sway = Math.sin(time * 1.3 + g.x * 0.02) * 3 * grown;
      c.strokeStyle = g.lean > 0 ? '#5f9a45' : '#467f3a';
      c.lineWidth = mix(1.5, 3, g.depth);
      c.beginPath();
      c.moveTo(g.x, g.y);
      c.quadraticCurveTo(g.x, g.y - tall * 0.6, g.x + g.lean * 12 + sway, g.y - tall);
      c.stroke();
    }
    for (const f of flowers) {
      const r = 5 * between(green, f.start, f.start + 0.1);
      if (r <= 0) continue;
      c.fillStyle = f.pink ? '#e9709a' : '#f6cf4d';
      c.beginPath(); c.arc(f.x, f.y - 14, r, 0, 7); c.fill();
    }

    rainfall(rain, dt);
    cloud(gather, rain, clamp(rain + green * 0.6));
  };
}

module.exports = { makeScene };
