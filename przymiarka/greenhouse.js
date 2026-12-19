// The glasshouse is entirely scenic. All solid borders sit at the edge of the playable floor.
function buildGreenhouse(T, fixed, salon, kit) {
  const { mat, texture, group, mesh, oval, box, surface, height, gold, teal, green } = kit;
  const { w, d } = salon;
  const tau = Math.PI * 2;
  const eaves = 14.5,
    rise = 10;
  const iron = mat(0x125052),
    lime = mat(0x94cd62),
    leaf = mat(0x4ea167);
  function ellipse(g, color, x, y, a, b, tilt = 0) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, a, b, tilt, 0, tau);
    g.fill();
  }

  // Four hand-painted tile quarters meet at a copper and celadon water lily.
  const tile = texture(512, 512, (g) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * 128,
          y = j * 128;
        g.fillStyle = '#abaf94';
        g.fillRect(x, y, 128, 128);
        g.fillStyle = '#fff9d6';
        g.fillRect(x + 1, y + 1, 126, 126);
        g.fillStyle = (i + j) % 2 ? '#e1ead4' : '#f6ead1';
        g.fillRect(x + 3, y + 3, 124, 124);
        for (let k = 0; k < 4; k++) {
          g.save();
          g.translate(x + 64, y + 64);
          g.rotate((k * tau) / 4);
          g.fillStyle = '#83b7a5';
          g.beginPath();
          g.moveTo(-62, -62);
          g.lineTo(-45, -62);
          g.lineTo(-62, -45);
          g.fill();
          g.restore();
        }
      }
    for (const x of [128, 384])
      for (const y of [128, 384]) {
        g.save();
        g.translate(x, y);
        for (let i = 0; i < 8; i++) {
          g.rotate(tau / 8);
          ellipse(g, i % 2 ? '#66ac9c' : '#a3c6a9', 0, 31, 9, i % 2 ? 25 : 17);
          ellipse(g, '#fdf6cf', 0, 23, 3, 14);
          if (i % 2) ellipse(g, '#c19c60', 0, 63, 3.8, 3.8);
        }
        ellipse(g, '#177e77', 0, 0, 13, 13);
        ellipse(g, '#ffd675', 0, 0, 8, 8);
        g.restore();
      }
  });
  tile.repeat.set(w / 4, d / 4);
  surface(mat(0xffffff, 0.48, { map: tile }), 0, 0, w * 2, d * 2, 0);

  // The cut-out tracery reveals the actual scenery. Opaque ivy avoids transparent sorting.
  const archArt = texture(512, 768, (g) => {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    function line(path, color, width) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke(new Path2D(path));
    }
    for (const side of [-1, 1]) {
      g.save();
      g.translate(256, 0);
      g.scale(side, 1);
      const rib = 'M0 39 C135 74 226 141 226 297 V765 M0 66 C145 101 199 193 199 283 V767';
      line(rib, '#125655', 14);
      line(rib, '#83ba9b', 4);
      line(
        'M0 37 Q158 37 248 10 M242 335 Q129 219 166 171 Q202 129 232 192 Q248 241 205 232 Q177 223 194 199',
        '#23695e',
        10
      );
      line('M0 94 Q112 106 124 196 Q24 177 0 94', '#d69c51', 8);
      line('M0 94 Q-45 137 0 225', '#206659', 9);
      ellipse(g, '#ffb347', 0, 134, 17, 40);
      ellipse(g, '#65b7a7', 69, 146, 17, 49, -0.84);
      // Hanging sprays of leaves and wisteria.
      for (let v = 0; v < 6; v++) {
        const sx = 237 - v * 41,
          len = [19, 8, 5, 4, 3, 2][v] + (side < 0 && v < 3 ? 3 : 0);
        const point = (j) => sx + 12 * Math.sin(j * 0.55 + v);
        g.strokeStyle = '#27523d';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(sx, 0);
        for (let j = 1; j <= len; j++) g.lineTo(point(j), j * 16);
        g.stroke();
        for (let j = 0; j < len; j++) {
          const s = j % 2 ? 1 : -1;
          ellipse(g, ['#2d7957', '#4c9e64', '#99cb5b'][(j + v) % 3], point(j) + s * 11, 16 * j, 10, 21, -s * 0.75);
        }
        if (v === 0 || v === 2)
          for (let j = 0; j < 10; j++)
            ellipse(
              g,
              ['#9284c6', '#cdb2eb', '#f6ddff'][j % 3],
              point(len) + (j % 2 ? 1 : -1) * (8 - j * 0.7),
              len * 16 + j * 8,
              13 - j,
              11 - j * 0.4,
              0.65
            );
      }
      g.restore();
    }
  });
  archArt.wrapS = archArt.wrapT = T.ClampToEdgeWrapping;
  const tracery = new T.MeshBasicMaterial({ map: archArt, alphaTest: 0.5 });
  const pane = new T.PlaneGeometry(1, 1);
  function wall(x, z, yaw, span, n) {
    const frame = group(fixed, x, 0, z);
    frame.rotation.y = yaw;
    const step = (2 * span) / n;
    const base = (u) => height(x + u * Math.cos(yaw), z - u * Math.sin(yaw));
    for (let i = 0; i <= n; i++) {
      const u = i * step - span;
      box(frame, iron, u, eaves / 2, 0, 0.32, eaves, 0.36);
      box(frame, teal, u, eaves / 2, 0.2, 0.16, eaves, 0.08);
      box(frame, gold, u, base(u) + 1.2, 0.09, 0.43, 0.13, 0.43);
      if (i === n) continue;
      const bottom = Math.min(base(u), base(u + step));
      mesh(frame, pane, tracery, u + step / 2, (eaves + bottom) / 2, 0.12, step, eaves - bottom);
    }
    // Split the sill exactly at the slope breaks, with its lower edge below the floor.
    const breaks = Math.abs(x)
      ? salon.heights
          .map(([v]) => Math.sign(x) * v)
          .filter((v) => Math.abs(v) < span)
          .sort((a, b) => a - b)
      : [];
    const cuts = [-span, ...breaks, span];
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i],
        dy = base(b) - base(a);
      const sill = group(frame, (a + b) / 2, (base(a) + base(b)) / 2, 0);
      sill.rotation.z = Math.atan2(dy, b - a);
      const length = Math.hypot(b - a, dy);
      box(sill, iron, 0, 0.2, 0, length + 0.4, 1.12, 0.33);
      box(sill, teal, 0, 0.4, 0.18, length + 0.14, 0.51, 0.08);
      box(sill, gold, 0, 0.79, 0, length + 0.33, 0.09, 0.48);
      box(sill, iron, 0, 1.25, 0, length + 0.38, 0.1, 0.18);
    }
    box(frame, iron, 0, eaves, 0, 2 * span, 0.42, 0.49);
    box(frame, gold, 0, eaves - 0.23, 0, 2 * span, 0.08, 0.51);
  }
  for (const s of [-1, 1]) {
    wall(0, s * d, s === -1 ? 0 : Math.PI, w, 10);
    wall(s * w, 0, (-s * Math.PI) / 2, d, 12);
  }

  // A ribbed barrel vault with radial fanlights at both ends.
  const ribs = new T.TorusGeometry(1, 0.008, 5, 32, Math.PI);
  for (let k = 0; k <= 12; k++) mesh(fixed, ribs, iron, 0, eaves, -d + (k * d) / 6, w, rise, 20);
  for (let j = 1; j < 20; j++) {
    const a = (j * Math.PI) / 20,
      x = w * Math.cos(a),
      y = rise * Math.sin(a);
    box(fixed, teal, x, eaves + y, 0, 0.18, 0.18, 2 * d);
    if (j % 2 === 0)
      for (const s of [-1, 1])
        box(fixed, iron, x / 2, eaves + y / 2, s * d, Math.hypot(x, y), 0.16, 0.19).rotation.z = Math.atan2(y, x);
  }

  // Distant panorama plus free-standing trees beyond the glass for parallax.
  const sky = texture(2048, 512, (g, width, h) => {
    const air = g.createLinearGradient(0, 0, 0, h);
    air.addColorStop(0, '#52b9ee');
    air.addColorStop(0.55, '#99e3f6');
    air.addColorStop(0.8, '#fff0b0');
    g.fillStyle = air;
    g.fillRect(0, 0, width, h);
    const sun = g.createRadialGradient(968, 170, 22, 968, 170, 138);
    sun.addColorStop(0, '#fffdd1');
    sun.addColorStop(0.3, '#ffe794a6');
    sun.addColorStop(1, '#fff4af00');
    g.fillStyle = sun;
    g.fillRect(830, 32, 276, 276);
    for (let i = 0; i < 17; i++) {
      const x = (width * (i + 0.5)) / 17,
        y = 200 + 74 * Math.sin(i * 1.83);
      for (let j = -2; j <= 2; j++) ellipse(g, '#fffef1', x + j * 17, y + j * j * 2, 22, 22 - j * j * 3);
    }
    for (let i = 0; i < 20; i++) {
      const x = (i * width) / 20,
        y = 230 + 54 * Math.cos((i * tau * 7) / 20);
      for (const center of i === 0 ? [0, width] : [x]) {
        g.fillStyle = '#82bbcf';
        g.beginPath();
        g.moveTo(center - 150, 430);
        g.lineTo(center, y);
        g.lineTo(center + 150, 430);
        g.fill();
        g.fillStyle = '#6e9ebd';
        g.beginPath();
        g.moveTo(center, y);
        g.lineTo(center + 150, 430);
        g.lineTo(center + 15, 430);
        g.lineTo(center - 5, y + 67);
        g.lineTo(center + 9, y + 44);
        g.fill();
        g.fillStyle = '#fcfffc';
        g.beginPath();
        g.moveTo(center - 30, y + 0.2 * (430 - y));
        g.lineTo(center, y);
        g.lineTo(center + 30, y + 0.2 * (430 - y));
        g.lineTo(center + 9, y + 19);
        g.lineTo(center - 4, y + 29);
        g.lineTo(center - 13, y + 20);
        g.fill();
      }
    }
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#7bbaae', '#78ba87', '#a0d076'][i];
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= width; x += 4) {
        const a = (tau * x) / width;
        g.lineTo(x, 333 + i * 32 + 27 * Math.sin(a * 7 + i * 2) + 11 * Math.cos(a * 15 + i));
      }
      g.lineTo(width, h);
      g.fill();
    }
  });
  sky.wrapT = T.ClampToEdgeWrapping;
  const outside = new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false });
  mesh(fixed, new T.CylinderGeometry(70, 70, 64, 64, 1, true), outside, 0, 23, 0);
  mesh(fixed, pane, new T.MeshBasicMaterial({ color: 0x54b8ed, fog: false }), 0, 54, 0, 142, 142).rotation.x =
    Math.PI / 2;
  const fir = new T.ConeGeometry(1, 1, 7);
  for (let i = 0; i < 84; i++) {
    const a = (tau * i) / 84,
      s = Math.sin(a),
      c = Math.cos(a);
    const r = Math.min(w / Math.abs(s), d / Math.abs(c)) + 6 + Math.sin(17 * a) * 2;
    const x = r * s,
      z = r * c,
      y = height(x, z);
    oval(fixed, leaf, x, y - 1.6, z, 6, 2.4, 6);
    if (i % 4) {
      const size = 5 + 3 * Math.sin(a * 31);
      for (let j = 0; j < 3; j++)
        mesh(
          fixed,
          fir,
          [teal, green, leaf][j],
          x,
          y + size * (0.32 + j * 0.24),
          z,
          2.4 - j * 0.47,
          size * 0.74,
          2.4 - j * 0.47
        );
    } else {
      box(fixed, iron, x, y + 1.6, z, 0.6, 3.2, 0.6);
      oval(fixed, lime, x, y + 5, z, 4, 3.5, 3.9);
      oval(fixed, green, x + 1, y + 4.4, z, 3.4, 2.5, 3.7);
    }
  }
}

// The four beds and fountain share footprints with the movement simulation.
function buildGarden(T, scene, salon, kit) {
  const {
    mat,
    texture,
    group,
    mesh,
    oval,
    drum,
    box,
    ring,
    flower,
    glow,
    prop,
    batch,
    height,
    gold,
    ivory,
    teal,
    green,
    light,
    pink,
  } = kit;
  const tau = Math.PI * 2;
  const coral = mat(0xf0596e),
    violet = mat(0x9b6ade),
    leaf = mat(0x6dab4e),
    clay = mat(0xc36842);
  const water = mat(0x33c6d6, 0.22, { metalness: 0.18 });
  const foam = new T.MeshBasicMaterial({ color: 0xadf4ff });
  const cascade = new T.TubeGeometry(
    new T.QuadraticBezierCurve3(
      new T.Vector3(0, 0.21, -0.13),
      new T.Vector3(0, 0.48, 0.28),
      new T.Vector3(0, -1.38, 0.37)
    ),
    10,
    0.036,
    5,
    false
  );
  const ripples = texture(512, 512, (g, w, h) => {
    const depth = g.createRadialGradient(256, 256, 30, 256, 256, 320);
    depth.addColorStop(0, '#166888');
    depth.addColorStop(0.7, '#51dbd7');
    depth.addColorStop(1, '#1688a2');
    g.fillStyle = depth;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e6fff6a1';
    g.lineWidth = 2.4;
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10;
      const x = 256 + Math.sin(a) * 172,
        y = 256 + Math.cos(a) * 172;
      for (const r of [12, 19, 34, 52]) {
        g.beginPath();
        g.arc(x, y, r, a + r, a + r + 4.8);
        g.stroke();
      }
    }
    g.fillStyle = '#ecffffbe';
    for (let i = 0; i < 80; i++) {
      g.beginPath();
      g.ellipse(255 + 241 * Math.cos(i * 3.8), 255 + 241 * Math.sin(i * 1.74), 6, 2, i, 0, tau);
      g.fill();
    }
  });
  const stationary = group(scene);
  let spray;
  for (const b of salon.walls) {
    if (b.fountain) {
      const pool = prop(b);
      box(pool, teal, 0, 0.42, 0, 6.6, 0.9, 6.6);
      box(pool, mat(0xffffff, 0.24, { map: ripples }), 0, 0.91, 0, 6.2, 0.09, 6.2);
      for (let j = 0; j < 4; j++) {
        const rail = group(pool);
        rail.rotation.y = (j * tau) / 4;
        box(rail, ivory, 0, 0.99, 3.14, 6.6, 0.22, 0.35);
        box(rail, gold, 0, 0.76, 3.29, 6.6, 0.078, 0.045);
        drum(rail, ivory, 3.02, 1.14, 3.02, 0.29, 0.29);
        oval(rail, gold, 3.02, 1.37, 3.02, 0.2);
        for (let k = -2; k <= 2; k++) flower(rail, k * 1.04, 0.43, 3.32, 0.19, ivory);
        const lily = group(rail, 1.4, 0.983, 1.8);
        drum(lily, green, 0, 0, 0, 0.56, 0.05);
        for (let k = 0; k < 8; k++) {
          const bud = group(lily);
          bud.rotation.y = (k * tau) / 8;
          oval(bud, pink, 0, 0.18, 0.17, 0.13, 0.28, 0.11).rotation.x = 0.74;
        }
        oval(lily, gold, 0, 0.25, 0, 0.18);
      }
      for (const [y, r] of [
        [2.3, 1.72],
        [3.86, 0.94],
      ]) {
        drum(pool, ivory, 0, y - 0.76, 0, r * 0.26, 1.59);
        oval(pool, ivory, 0, y, 0, r, 0.36, r);
        drum(pool, gold, 0, y + 0.105, 0, r, 0.09);
        drum(pool, water, 0, y + 0.16, 0, r * 0.91, 0.15);
        for (let i = 0; i < 10; i++) {
          const a = (i * tau) / 10;
          const stream = group(pool, 0, y, 0);
          stream.rotation.y = a;
          mesh(stream, cascade, foam, 0, 0, r);
          oval(stream, foam, 0, -1.32, r + 0.37, 0.124, 0.069, 0.13);
          oval(stream, light, 0.11, -1.18, r + 0.42, 0.037, 0.063, 0.037);
        }
      }
      batch(pool);
      spray = group(scene, 0, 4.1, 0);
      for (let j = 0; j < 9; j++) {
        const jet = group(spray);
        jet.rotation.y = (j * tau) / 9;
        for (let k = 0; k < 11; k++) {
          const t = k * 0.1;
          oval(jet, k % 2 ? foam : light, 0, 4 * t * (1 - t), 0.69 * t, 0.047, 0.097, 0.047);
        }
      }
      batch(spray);
    } else if (b.bed || b.hedge) {
      const g = group(stationary, b.x, b.y, b.z);
      const drop = b.y - b.bottom;
      box(g, clay, 0, (0.72 - drop) / 2, 0, b.w * 2, 0.72 + drop, b.h * 2);
      box(g, ivory, 0, 0.69, 0, b.w * 2 + 0.06, 0.16, b.h * 2 + 0.04);
      box(g, teal, 0, 0.41, 0, b.w * 2 + 0.03, 0.11, b.h * 2 + 0.02);
      const tall = b.hedge;
      for (let x = -b.w + 0.7; x < b.w; x += 1.36) {
        const h = tall ? 2.16 + 0.16 * Math.cos(x * 3) : 0.97;
        oval(g, tall ? green : leaf, x, h, 0, 0.94, tall ? 1.83 : 0.53, 1.08);
        for (const s of [-1, 1]) {
          const stem = group(g, x, tall ? 2 + 0.65 * Math.sin(x + s) : 1.24, s * 0.81);
          if (s < 0) stem.rotation.y = Math.PI;
          flower(stem, 0, 0, 0.18, 0.36, x > 0 ? pink : ivory);
          oval(stem, leaf, 0.35, -0.18, 0.08, 0.28, 0.12, 0.17).rotation.z = 0.54;
          if (tall) oval(stem, leaf, -0.38, 0.19, 0.07, 0.29, 0.13, 0.15).rotation.z = 0.56;
        }
      }
    }
  }
  // Citrus canopies above the tall planters. Keep the walking lanes clear below them.
  const bark = mat(0x865039),
    fruit = mat(0xff9825),
    mint = mat(0x9aca55);
  const twig = new T.CylinderGeometry(0.085, 0.18, 1, 7);
  const tuft = new T.SphereGeometry(1, 8, 5);
  for (const s of [-1, 1]) {
    for (const x of [13.7, 21.5]) {
      const trunk = group(stationary, x * s, 0.1, 8 * s);
      const h = x < 17 ? 6.6 : 8;
      drum(trunk, bark, 0, h * 0.5, 0, 0.32, h);
      for (let j = 0; j < 7; j++) {
        const branch = group(trunk);
        branch.rotation.y = (j * tau) / 7;
        const y = h + Math.cos(j * 2.7) * 1.04;
        mesh(branch, twig, bark, 0, y - 1, 0.85, 1, 2.77, 1).rotation.x = 0.74;
        mesh(branch, tuft, j % 2 ? leaf : green, 0, y, 1.76, 1.9, 1.41, 1.93);
        mesh(branch, tuft, mint, 0, y + 0.97, 1.67, 1.61, 0.91, 1.65);
        for (let k = 0; k < 4; k++) {
          const dx = Math.cos(k * 2.5),
            dy = Math.sin(k * 2.5);
          oval(branch, fruit, dx, y + dy * 0.5 - 0.38, 3.3, 0.28);
          oval(branch, green, dx + 0.1, y + dy * 0.5 - 0.11, 3.3, 0.22, 0.076, 0.11).rotation.z = 0.62;
        }
      }
      mesh(trunk, tuft, mint, 0, h + 1.6, 0, 2.05, 1.45, 2.05);
    }
  }
  const rings = [];
  const loop = new T.TorusGeometry(2.07, 0.145, 7, 40);
  const inner = new T.TorusGeometry(1.84, 0.041, 6, 40);
  salon.portals.forEach((a) => {
    const gate = group(stationary, a.x, a.y, a.z);
    const color = a.violet ? violet : coral;
    gate.rotation.y = Math.sign(a.x * a.z) * 0.26;
    const halo = group(scene, a.x, a.y + 2.18, a.z);
    const field = new T.MeshBasicMaterial({
      color: a.violet ? 0xbe9dff : 0xff94be,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: T.DoubleSide,
    });
    mesh(halo, new T.CircleGeometry(1.86, 36), field, 0, 0, 0);
    halo.rotation.y = gate.rotation.y;
    mesh(gate, loop, teal, 0, 2.18, 0);
    mesh(halo, inner, light, 0, 0, 0);
    for (let j = 0; j < 3; j++) {
      const arrow = group(gate, 0, 1.6 + j * 0.46, 0);
      for (const s of [-1, 1]) box(arrow, light, s * 0.32, 0, 0, 0.82, 0.127, 0.1).rotation.z = -s * 0.51;
    }
    for (let j = 0; j < 18; j++) {
      const branch = group(gate, 0, 2.18, 0);
      branch.rotation.z = (j * tau) / 18;
      oval(branch, green, 0.24, 2.12, 0, 0.53, 0.2, 0.17).rotation.z = 0.63;
      if (j >= 7 && j <= 11) continue;
      for (const side of [-1, 1]) {
        const rose = group(branch, 0, 2.08, side * 0.12);
        rose.rotation.y = side < 0 ? Math.PI : 0;
        flower(rose, 0, 0, 0, 0.33, j % 3 ? color : ivory);
      }
      oval(halo, light, 1.69 * Math.sin((j * tau) / 18), 1.69 * Math.cos((j * tau) / 18), 0, 0.058);
    }
    const pad = group(gate);
    pad.rotation.order = 'YXZ';
    pad.rotation.y = -gate.rotation.y;
    pad.rotation.x = -Math.atan(height(a.x, a.z + 0.5) - height(a.x, a.z - 0.5));
    drum(pad, color, 0, 0.07, 0, 1.92, 0.1);
    drum(pad, teal, 0, 0.12, 0, 1.76, 0.04);
    const marks = group(pad);
    marks.rotation.y = gate.rotation.y;
    for (const s of [-1, 1]) {
      const arrow = group(marks, 0, 0.15, s * 0.35);
      for (const k of [-1, 1]) box(arrow, light, 0.38 * k, 0, 0, 0.95, 0.03, 0.18).rotation.y = -k * 0.54;
    }
    glow(halo, 0, 1.68, 0, 1.7);
    batch(halo);
    rings.push(halo);
  });
  batch(stationary);
  // A corked bottle with a rolled up note. Reading it unfolds a little sailing boat.
  const mail = group(scene, salon.bottle.x, 1.45, salon.bottle.z);
  const bottle = group(mail);
  const glass = new T.MeshBasicMaterial({ color: 0x1afae6, transparent: true, opacity: 0.42, depthWrite: false });
  const shape = [
    [0, -0.65],
    [0.25, -0.65],
    [0.29, -0.59],
    [0.29, 0.12],
    [0.25, 0.22],
    [0.125, 0.34],
    [0.125, 0.63],
    [0.15, 0.65],
    [0.15, 0.72],
    [0, 0.72],
  ];
  mesh(
    bottle,
    new T.LatheGeometry(
      shape.map(([x, y]) => new T.Vector2(x, y)),
      16
    ),
    glass,
    0,
    0,
    0
  );
  drum(bottle, ivory, 0, -0.21, 0, 0.17, 0.7);
  drum(bottle, coral, 0, -0.21, 0, 0.18, 0.092);
  drum(bottle, bark, 0, 0.73, 0, 0.119, 0.21);
  for (const [y, r] of [
    [-0.61, 0.272],
    [0.64, 0.148],
    [0.7, 0.144],
  ])
    drum(bottle, teal, 0, y, 0, r, 0.055);
  oval(bottle, light, 0.14, -0.24, 0.245, 0.028, 0.26, 0.022);
  for (const s of [-1, 1]) oval(bottle, coral, s * 0.15, 0.45, 0.1, 0.201, 0.09, 0.079).rotation.z = s * 0.4;
  batch(bottle);
  glow(bottle, 0, 0.33, 0, 1.36);
  bottle.rotation.z = -0.87;
  const boat = group(mail);
  const hull = new T.CylinderGeometry(0.69, 0.46, 0.29, 10);
  mesh(boat, hull, coral, 0, 0, 0).scale.z = 0.45;
  drum(boat, ivory, 0, 0.15, 0, 0.706, 0.055).scale.z = 0.46;
  drum(boat, bark, -0.08, 0.81, 0, 0.032, 1.34);
  // A shallow curved sail catches light from both sides.
  const sail = new T.PlaneGeometry(1, 1, 6, 3);
  const pos = sail.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5,
      v = pos.getY(i) + 0.5;
    pos.setXYZ(i, u * (1 - v), v, Math.sin(Math.PI * u) * 0.24 * (1 - v));
  }
  sail.computeVertexNormals();
  const canvas = mat(0xfff5ce, 0.85, { side: T.DoubleSide });
  mesh(boat, sail, canvas, -0.03, 0.26, 0, 0.67, 1.005, 1);
  mesh(boat, sail, canvas, -0.129, 0.26, 0, -0.46, 0.84, 0.7);
  mesh(boat, sail, mat(0xe93047, 0.6, { side: T.DoubleSide }), -0.08, 1.49, 0, 0.46, 0.23, 0.45).rotation.z = Math.PI;
  batch(boat);
  return (t, opened) => {
    bottle.visible = !opened;
    boat.visible = opened;
    mail.position.y = (opened ? 1.122 : 1.45) + Math.sin(t * 3.4) * 0.045;
    mail.rotation.z = Math.sin(t * 2.4) * 0.074;
    mail.rotation.y = Math.sin(t * 1.06) * 0.34;
    if (opened) mail.position.x = Math.sin(t * 0.76) * 0.95;
    else mail.position.x = salon.bottle.x;
    spray.rotation.y = t * 0.66;
    rings.forEach((g, i) => (g.rotation.z = (i % 2 ? 1 : -1) * t * 0.55));
  };
}
