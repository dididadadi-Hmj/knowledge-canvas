// The 3D Reconstruction demo draws its covers locally from the geometry below.
// Keep these illustrations independent of personal images in app/figure/.
(() => {
  'use strict';
  const W = 720, H = 350, PI = Math.PI, cache = new Map();
  const { cos, sin, sqrt, exp, abs, hypot, min, max } = Math;
  const clamp = x => min(1, max(0, x));
  let seed;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noise = () => rand() * 2 - 1;
  function path(c, points, fill, stroke, width = 1) {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, color, a = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, a, 0, PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function background(c, center, edge) {
    const g = c.createRadialGradient(320, 150, 48, 360, 170, 430);
    g.addColorStop(0, center);
    g.addColorStop(1, edge);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function shadow(c, x, y, rx, ry, color) {
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function grid(c, color) {
    for (let i = -12; i <= 12; i++) {
      for (const s of [-1, 1]) {
        path(c, [[360 + i * 70, 212], [360 + i * 70 + s * 400, 350]], null, color);
      }
    }
  }
  function palette(stops) {
    return Array.from({ length: 128 }, (_, i) => {
      const t = (stops.length - 1) * i / 127;
      const j = min(stops.length - 2, Math.floor(t));
      const rgb = stops[j].map((v, k) => Math.round(v + (stops[j + 1][k] - v) * (t - j)));
      return 'rgb(' + rgb.join(',') + ')';
    });
  }
  // Blend ellipsoid depth maps, then shade a jittered point sample of the visible surface.
  function bunny(c) {
    background(c, '#fcfaff', '#e5e1fe');
    grid(c, '#7465da18');
    shadow(c, 370, 300, 296, 41, '#6451d265');
    shadow(c, 378, 305, 185, 20, '#5443bd72');
    const z = new Float32Array(W * H).fill(-300);
    const pigment = new Float32Array(W * H);
    function ellipsoid(cx, cy, rx, ry, rz, cz, degrees, blend, ear = false) {
      const theta = degrees * PI / 180, co = cos(theta), si = sin(theta);
      const dx = hypot(rx * co, ry * si), dy = hypot(ry * co, rx * si);
      for (let y = max(1, Math.floor(cy - dy)); y <= min(H - 2, cy + dy); y++) {
        for (let x = max(1, Math.floor(cx - dx)); x <= min(W - 2, cx + dx); x++) {
          const u = ((x - cx) * co + (y - cy) * si) / rx;
          const v = ((y - cy) * co - (x - cx) * si) / ry;
          const d = 1 - u * u - v * v;
          if (d < 0) continue;
          const crease = ear ? exp(-2.4 * u * u - 6 * (v + 0.04) ** 2) : 0;
          const depth = cz + rz * sqrt(d) - 13 * crease;
          const i = y * W + x, t = clamp(0.5 + (depth - z[i]) / (2 * blend));
          z[i] = z[i] * (1 - t) + depth * t + blend * t * (1 - t);
          pigment[i] = pigment[i] * (1 - t) + crease * t;
        }
      }
    }
    // Tail, hindquarters, shoulders, legs and haunch.
    ellipsoid(534, 224, 38, 35, 36, -20, -38, 14);
    ellipsoid(401, 206, 132, 100, 98, -6, 11, 19);
    ellipsoid(304, 204, 84, 91, 78, -4, -13, 35);
    ellipsoid(244, 287, 56, 18, 22, -16, -4, 10);
    ellipsoid(277, 249, 31, 56, 30, -13, 20, 18);
    ellipsoid(305, 253, 29, 54, 32, 33, 17, 14);
    ellipsoid(268, 301, 52, 18, 23, 37, -6, 13);
    ellipsoid(401, 300, 73, 19, 37, 32, -1, 12);
    ellipsoid(435, 234, 90, 76, 80, 33, 9, 14);
    // Slender pinnae, neck, muzzle and cheek.
    ellipsoid(283, 66, 78, 21, 19, -13, -37, 12, true);
    ellipsoid(346, 73, 97, 24, 24, 6, -21, 13, true);
    ellipsoid(276, 166, 68, 70, 63, 0, -5, 24);
    ellipsoid(227, 143, 79, 69, 69, 5, -21, 24);
    ellipsoid(181, 166, 43, 34, 40, 15, -18, 19);
    ellipsoid(219, 170, 51, 39, 49, 26, -7, 14);
    const shades = palette([[38, 25, 115], [72, 50, 188], [107, 83, 233],
      [144, 128, 251], [184, 176, 255], [230, 231, 255]]);
    for (let i = 0; i < 1250; i++) {
      const x = 360 + noise() * 334, y = 175 + noise() * 165;
      if (z[Math.floor(y) * W + Math.floor(x)] > -250) continue;
      c.globalAlpha = 0.08 + 0.4 * rand() ** 3;
      oval(c, x, y, rand() * 1.8 + 0.4, 1.1, '#755ce3');
    }
    for (let y = 2; y < H - 2; y += 2.8) {
      for (let x = 2; x < W - 2; x += 2.8) {
        const px = x + noise() * 1.28, py = y + noise() * 1.28;
        const i = Math.round(py) * W + Math.round(px), h = z[i];
        if (h < -200) continue;
        const nx = (z[i - 1] - z[i + 1]) * 0.5, ny = (z[i - W] - z[i + W]) * 0.5;
        const length = hypot(nx, ny, 1);
        const light = (-0.53 * nx - 0.72 * ny + 0.43) / length;
        const ao = clamp(((z[i - 14 * W - 10] ?? -300) - h - 13) / 24);
        const tone = 0.32 + 0.46 * light + 0.13 * noise() - ao * 0.26 - pigment[i] * 0.32;
        const radius = 1.2 + 0.99 * rand();
        c.globalAlpha = 0.83 + rand() * 0.17;
        oval(c, px, py, radius, radius, shades[Math.round(127 * clamp(tone))]);
        if (rand() < 0.016) {
          c.globalAlpha = 0.55;
          oval(c, px + 17 * noise(), py + 15 * noise(), 1.5, 1.5, '#7860e0');
        }
      }
    }
    c.globalAlpha = 1;
    shadow(c, 200, 138, 22, 19, '#33238c9c');
    oval(c, 200, 137, 9, 10, '#251663', 0.4);
    oval(c, 197, 133, 2.8, 2.8, '#f4f2ff');
    oval(c, 142, 164, 6, 4.5, '#382589', 0.2);
    for (const dy of [-14, -4, 9]) {
      c.beginPath(); c.moveTo(174, 178 + dy * 0.42);
      c.quadraticCurveTo(129, 170 + dy, 97, 187 + dy * 1.7);
      c.strokeStyle = '#5041bf6b'; c.lineWidth = 1; c.stroke();
    }
  }

  function wire(c) {
    background(c, '#f6fcff', '#d6eaff');
    grid(c, '#358ce722');
    shadow(c, 363, 235, 309, 105, '#307de456');
    const n = 36, points = [];
    const colors = palette([[45, 104, 222], [80, 154, 243], [146, 205, 255],
      [207, 234, 255], [244, 253, 255]]);
    for (let i = 0; i <= n; i++) {
      const row = [], u = 2 * i / n - 1;
      for (let j = 0; j <= n; j++) {
        const v = 2 * j / n - 1;
        const hill = (x, y, a, b) => exp(-(((u - x) / a) ** 2 + ((v - y) / b) ** 2));
        const amp = 139 * hill(-0.29, -0.12, 0.38, 0.31) + 94 * hill(0.36, -0.43, 0.31, 0.34)
          + 65 * hill(-0.62, 0.39, 0.32, 0.27) + 58 * hill(0.35, 0.29, 0.41, 0.27);
        const h = amp * (1 + 0.1 * sin(13 * u + 12 * v) + 0.055 * sin(21 * u - 9 * v) + 0.038 * noise())
          + 3 * sin(u * 9 + v * 7) + 1.7 * noise();
        row.push([360 + 155 * (u - v), 217 + 48 * (u + v) - h, h]);
      }
      points.push(row);
    }
    for (const [x, y] of [points[0][0], points[0][n], points[n][0], points[n][n]]) {
      path(c, [[x, y + 12], [x, y - 104]], null, '#4080e261', 1.4);
      oval(c, x, y - 104, 3, 3, '#549dee');
    }
    function face(a, b, d) {
      const slope = (b[2] - a[2] + b[2] - d[2]) / 30;
      const tone = 0.59 + 0.25 * Math.tanh(slope * 1.7) + 0.16 * a[2] / 145 + 0.04 * noise();
      path(c, [a, b, d, a], colors[Math.round(127 * clamp(tone))], '#3174cd90', 0.88);
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const a = points[i][j], b = points[i + 1][j], d = points[i][j + 1], e = points[i + 1][j + 1];
        face(a, b, d); face(b, e, d);
        if (i % 4 === 0 && j % 4 === 0) oval(c, a[0], a[1], 2.2, 2.2, '#2068d3');
      }
    }
  }

  // Point-sampled house and garden, orthographically projected and sorted back to front.
  function splat(c) {
    background(c, '#fff9ec', '#ffe9dc');
    shadow(c, 367, 251, 293, 82, '#b2644247');
    const particles = [];
    function add(x, z, h, color, size, angle = noise() * PI) {
      particles.push([360 + x * 0.87 - z * 0.52, 221 + x * 0.26 + z * 0.4 - h,
        x * 0.52 + z * 0.87 + h * 0.54, color, size, angle]);
    }
    const pick = arr => arr[Math.floor(rand() * arr.length)];
    const grass = ['#728955', '#8aa16d', '#b9b96f', '#e3bf70', '#97ab65', '#d8d18a'];
    for (let i = 0; i < 6200; i++) {
      const a = rand() * 2 * PI, r = sqrt(rand()) * (1 + noise() * 0.1);
      const x = 248 * r * cos(a), z = 142 * r * sin(a);
      const walkway = z > 50 && abs(x - 28 - 0.57 * (z - 50)) < 16;
      add(x, z, noise() * 3, walkway ? pick(['#f8dca4','#ffe5be','#bd9076']) :
        x > 8 && z < 46 ? pick(['#866653','#916941','#708356']) : pick(grass), 2 + rand() * 5, -0.26);
    }
    for (let x = -73; x <= 73; x += 2.8) {
      for (let h = 0; h < 91; h += 2.8) {
        const window = (abs(x + 43) < 14 || abs(x + 7) < 10) && h > 32 && h < 66;
        const door = abs(x - 36) < 15 && h < 62;
        const color = window ? pick(['#23515c', '#283e4c', '#6c9392']) :
          door ? pick(['#76452e', '#9c5436']) : h > 79 ? '#d29c72' : pick(['#f8dfb2','#fff1d1','#ffedca']);
        add(x, 53, h, color, 3.1 + rand(), 1.4);
      }
    }
    for (let z = -53; z <= 53; z += 2.6) {
      for (let h = 0; h < 145 - abs(z); h += 2.6) {
        const window = hypot(z, h - 108) < 10 || abs(z) < 22 && h < 61 && h > 21;
        add(73, z, h, window ? '#414849' : pick(['#bc795c','#d68e66','#e3a67b']), 3.9, 1.4);
      }
    }
    for (let x = -82; x <= 82; x += 2.8) {
      for (let z = -64; z <= 64; z += 2.7) {
        const color = abs(z) > 60 || x > 79 ? '#863d32' :
          pick(['#d55532','#ec6838','#f58543','#d8522d','#ff9552','#cd4e2a']);
        add(x, z, 150 - abs(z), color, 3 + 1.8 * rand(), -1.06);
      }
    }
    for (let i = 0; i < 190; i++) add(-51 + 9 * noise(), -20 + 7 * noise(), 120 + 50 * rand(), '#ae5b41', 3);
    function tree(x, z, h, radius, colors) {
      for (let y = 0; y < h * 0.88; y += 1.3) add(x + noise() * 2, z, y, '#744531', 5, 1.55);
      for (let i = 0; i < 17; i++) {
        const cx = x + noise() * radius * 0.58, cz = z + noise() * radius * 0.58;
        const cy = h - radius * 0.35 + noise() * radius * 0.62;
        for (let j = 0; j < 94; j++) {
          const dx = noise(), dz = noise(), dy = noise();
          if (dx * dx + dz * dz + dy * dy > 1) continue;
          const r = 0.62 * radius, lit = (cy - h) / radius + dy * 0.48 - dx * 0.3 + noise() * 0.3;
          add(cx + r * dx, cz + r * dz, cy + r * dy, colors[Math.round(clamp(0.64 + 0.5 * lit) * 4)],
            2.5 + 4.6 * rand());
        }
      }
    }
    const gold = ['#ae4230', '#d45124', '#ef692c', '#ff943e', '#ffc360'];
    const green = ['#264b47', '#296962', '#3b8d7a', '#79ad7a', '#a7be76'];
    tree(-159, 36, 140, 47, gold);
    tree(-207, -9, 82, 29, green);
    tree(122, -83, 131, 37, green);
    tree(175, -33, 86, 30, gold);
    tree(-108, 80, 34, 24, green);
    particles.sort((a, b) => a[2] - b[2]);
    for (const [x, y, , color, r, a] of particles) {
      c.globalAlpha = 0.62 + rand() * 0.32;
      oval(c, x, y, r, r * 0.61, color, a);
      if (rand() < 0.071) {
        c.globalAlpha = 0.37;
        oval(c, x + noise() * 39, y + noise() * 33, r * 0.64, r * 0.36, color, a);
      }
    }
    c.globalAlpha = 1;
  }

  function nerf(c) {
    background(c, '#f6fffa', '#d8f5ee');
    grid(c, '#258d7418');
    shadow(c, 441, 279, 201, 50, '#418e833b');
    const box = [[300, 93], [429, 36], [584, 91], [455, 154]];
    const bottom = box.map(([x, y]) => [x, y + 156]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      path(c, [box[i], box[j], bottom[j], bottom[i], box[i]], '#64d8be16', '#249d89a3', 2);
    }
    for (const [x, y] of [[170, 159], [216, 254], [273, 59]]) {
      const t = Math.atan2(174 - y, 440 - x);
      c.save(); c.translate(x, y); c.rotate(t);
      const distance = hypot(440 - x, 174 - y);
      for (let i = -3; i <= 3; i++) {
        path(c, [[0, 0], [distance + 90, i * 35]], null, '#10856e65', 1.6);
        for (let j = 85; j < distance; j += 25) {
          oval(c, j, i * 35 * j / (distance + 90), 2.3, 2.3, '#199e8b');
        }
      }
      path(c, [[-42, -21], [0, -21], [0, 21], [-42, 21], [-42, -21]], '#197868', '#116b62', 2);
      path(c, [[0, 0], [44, -24], [44, 24], [0, 0]], '#97e9cf94', '#168975', 2.7);
      oval(c, -20, 0, 8, 8, '#bdf7e7');
      c.restore();
    }
    const tones = palette([[12, 70, 98], [23, 147, 129], [65, 199, 158], [204, 255, 214]]);
    for (let i = 0; i < 3200; i++) {
      const a = rand() * PI * 2, b = rand() * PI * 2, r = 55 + 21 * cos(b);
      const x = r * cos(a), y = r * sin(a) * 0.48 + 21 * sin(b);
      const shade = clamp(0.45 - sin(b) * 0.33 - cos(a) * 0.14 + noise() * 0.19);
      oval(c, 442 + x * 0.83 + y * 0.56, 173 + y * 0.83 - x * 0.56, 2, 2, tones[Math.round(shade * 127)]);
    }
  }
  const drawings = { bunny, wire, splat, nerf };
  window.graphArt = kind => {
    if (!Object.prototype.hasOwnProperty.call(drawings, kind)) return '';
    if (!cache.has(kind)) {
      seed = 50793;
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      drawings[kind](canvas.getContext('2d'));
      cache.set(kind, canvas.toDataURL('image/png'));
    }
    return cache.get(kind);
  };
})();
