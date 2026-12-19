function buildIslandRun(T, scene, level, kit, mi, miShadow) {
  const {
    mat,
    mesh,
    group,
    texture,
    oval,
    drum,
    box,
    ring,
    batch,
    glow,
    feather,
    ivory,
    gold,
    green,
    wood,
    pink,
    flat,
    teal,
  } = kit;
  const tau = Math.PI * 2;
  const scarlet = mat(0xe83e40),
    lime = mat(0x9eca52),
    moss = mat(0x358765),
    stone = mat(0x58728c),
    rock = mat(0x476074);
  const brown = mat(0xb56339),
    oak = mat(0xe69d55),
    straw = mat(0xffbf5b),
    plum = mat(0x9656cd);
  const bright = (color) => new T.MeshBasicMaterial({ color });
  const light = bright(0xfff99a),
    foam = bright(0xdbfffc),
    pine = mat(0x165866);
  const crown = dressBride(T, mi, kit);
  const water = texture(512, 512, (g, w, h) => {
    g.fillStyle = '#199eb8';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = ['#ffffff50', '#64eeff40', '#28598148', '#a3fff555'][i % 4];
      g.beginPath();
      g.ellipse(Math.random() * w, Math.random() * h, Math.random() * 22 + 3, Math.random() * 3 + 0.6, 0, 0, tau);
      g.fill();
    }
  });
  water.repeat.set(14, 15);
  flat(scene, mat(0xffffff, 0.75, { map: water }), 0, 0, -59, 252, 238);
  const cone = new T.ConeGeometry(1, 1, 9);
  const trunk = new T.CylinderGeometry(0.8, 1, 1, 10);
  const shore = group(scene);
  for (const s of [-1, 1])
    for (let i = 0; i < 42; i++) {
      const x = s * (i < 13 ? 22 + i * 3.4 : 63 + 3 * Math.sin(i)),
        z = 5 - i * 3.75;
      const h = 4 + 3 * Math.sin(i * 7) + i * 0.42;
      mesh(shore, trunk, stone, x, h / 2 - 1, z, 6, h + 1.6, 6);
      oval(shore, moss, x, h - 0.14, z, 5.4, 1.58, 5.4);
      for (let j = 0; j < 2; j++) {
        const tx = x + 3 * Math.sin(i * 5 + j * 3),
          tz = z + 1.3 * j,
          ty = h + 1;
        drum(shore, wood, tx, ty + 1, tz, 0.31, 3);
        for (let k = 0; k < 3; k++)
          mesh(shore, cone, [pine, green, moss][k], tx, ty + 2 + k * 1.55, tz, 2.25 - 0.42 * k, 4, 2.25 - 0.42 * k);
      }
    }
  batch(shore);
  const cliffs = group(scene);
  for (let i = -5; i <= 5; i++) {
    const x = -27 + i * 5.2,
      h = 37 + Math.cos(i * 1.28) * 3;
    mesh(cliffs, trunk, rock, x, h / 2 - 1, -126, 5.3, h, 6);
    oval(cliffs, green, x, h - 1, -126, 5.25, 1.82, 6.1);
  }
  const falls = texture(256, 512, (g, w, h) => {
    g.fillStyle = '#8de4ee';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 130; j++) {
      g.fillStyle = j % 3 ? '#efffff6b' : '#2999d339';
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 11, 20 + Math.random() * 130);
    }
  });
  falls.repeat.set(1, 3);
  const flow = mat(0xffffff, 0.62, { map: falls });
  for (const i of [-1, 1]) {
    const x = -27 + i * 8;
    box(cliffs, flow, x, 18, -119, 6.3, 36, 2.7);
    for (let j = 0; j < 12; j++) oval(cliffs, foam, x + 4 * Math.cos(j * 11), 0.3, -116 + Math.sin(j) * 2, 2, 1.5, 2);
  }
  const tower = group(cliffs, 47, 22, -129);
  mesh(tower, trunk, rock, 0, -11, 0, 6.7, 23, 6.7);
  oval(tower, moss, 0, 0, 0, 6.3, 0.85, 6.3);
  for (let j = 0; j < 6; j++) drum(tower, j % 2 ? scarlet : ivory, 0, 1.65 + j * 2.7, 0, 3.8 - 0.29 * j, 2.7);
  drum(tower, teal, 0, 16.9, 0, 3.2, 0.51);
  drum(tower, light, 0, 18.3, 0, 2.23, 2.44);
  for (let j = 0; j < 8; j++)
    drum(tower, teal, 2.22 * Math.sin((j * tau) / 8), 18.3, 2.22 * Math.cos((j * tau) / 8), 0.115, 2.53);
  mesh(tower, cone, scarlet, 0, 21, 0, 3.04, 3.4, 3.04);
  glow(tower, 0, 18.3, 2.5, 17);
  batch(cliffs);

  const rings = [];
  const islands = level.islands.map((a) => {
    const g = group(scene, a.x, a.y, a.z),
      radius = a.radius;
    const { kind } = a;
    if (kind === 'raft' || kind === 'flag' || kind === 'hub') {
      for (const s of [-1, 1])
        for (const dir of [-1, 1]) {
          const v = radius * 0.57;
          drum(g, wood, s * v, -a.y / 2 - 0.14, dir * v, 0.19, a.y + 0.2);
          drum(g, ivory, s * v, -0.65, dir * v, 0.21, 0.18);
        }
      drum(g, wood, 0, -0.31, 0, radius, 0.44);
      for (let j = -5; j <= 5; j++) {
        const x = (j * radius) / 5.65,
          length = Math.sqrt(radius * radius - x * x) * 2;
        box(g, j % 2 ? oak : straw, x, -0.132, 0, radius / 5.86, 0.254, length);
        for (const s of [-1, 1]) drum(g, brown, x, -0.005, s * (length / 2 - 0.23), 0.061, 0.026);
      }
      for (const y of [-0.16, -0.37]) ring(g, ivory, 0, y, 0, radius, 0.067).rotation.x = Math.PI / 2;
      if (a.flag || a.id === level.fork) {
        const pole = group(g, a.id === 0 ? 1.65 : -1.89, 0, -2.62);
        drum(pole, wood, 0, 1.54, 0, 0.083, 3.08);
        oval(pole, gold, 0, 3.14, 0, 0.146);
        box(pole, scarlet, 0.6, 2.66, 0, 1.21, 0.72, 0.07);
        oval(pole, ivory, 0.6, 2.65, 0.04, 0.16, 0.16, 0.02);
      }
    } else if (kind === 'lily') {
      drum(g, green, 0, -0.19, 0, radius, 0.36);
      ring(g, lime, 0, -0.04, 0, radius - 0.05, 0.076).rotation.x = Math.PI / 2;
      drum(g, green, 0, -0.04, 0, radius - 0.12, 0.08);
      for (let j = 0; j < 10; j++) {
        const vein = group(g);
        vein.rotation.y = (tau * j) / 10;
        oval(vein, lime, 0, 0.006, 1, 0.038, 0.02, 1.12);
        oval(vein, green, 0, -0.13, 2.22, 0.64, 0.21, 0.33);
        oval(vein, lime, 0, -0.08, 2.3, 0.52, 0.09, 0.19);
      }
      const lily = group(g, 1.75, 0, -0.62);
      for (let j = 0; j < 9; j++) {
        const petal = group(lily);
        petal.rotation.y = (tau * j) / 9;
        oval(petal, j % 2 ? ivory : pink, 0, 0.22, 0.33, 0.2, 0.17, 0.56).rotation.x = -0.36;
      }
      oval(lily, gold, 0, 0.31, 0, 0.21);
    } else if (kind === 'spring') {
      drum(g, ivory, 0, -(a.y + 0.5) / 2, 0, 0.82, a.y - 0.1);
      oval(g, ivory, 0, -0.57, 0, radius, 0.59, radius);
      drum(g, scarlet, 0, -0.255, 0, radius, 0.48);
      for (let j = 0; j < 12; j++)
        oval(g, ivory, 2.04 * Math.sin((j * tau) / 12), -0.014, 2.04 * Math.cos((j * tau) / 12), 0.29, 0.04, 0.29);
      for (let j = 0; j < 2; j++)
        for (const s of [-1, 1])
          box(g, light, s * 0.45, 0.022, j * 0.77 - 0.38, 0.99, 0.04, 0.19).rotation.y = -s * 0.53;
    } else {
      if (kind === 'lift') {
        drum(g, plum, 0, -0.47, 0, radius, 0.7);
        ring(g, gold, 0, 0.015, 0, 2.44, 0.072).rotation.x = Math.PI / 2;
        for (let i = 0; i < 10; i++) {
          const petal = group(g);
          petal.rotation.y = (tau * i) / 10;
          oval(petal, ivory, 0, 0, 1.26, 0.26, 0.06, 0.82);
        }
        drum(g, gold, 0, 0.026, 0, 0.57, 0.07);
        for (let j = 0; j < 10; j++)
          oval(g, pink, 2.42 * Math.sin((j * tau) / 10), -0.27, 2.42 * Math.cos((j * tau) / 10), 0.67, 0.24, 0.67);
        mesh(g, cone, gold, 0, -1.15, 0, 2.13, 1.12, 2.13).rotation.x = Math.PI;
      } else {
        mesh(g, trunk, stone, 0, -(a.y + 1) / 2 - 0.33, 0, radius * 1.14, a.y + 1, radius * 1.14);
        for (let i = 0; i < 8; i++) {
          const side = group(g);
          side.rotation.y = (tau * i) / 8;
          const size = (a.y + 0.15) * (0.53 + 0.33 * Math.sin(a.id + i * 5));
          mesh(side, trunk, i % 2 ? rock : stone, 0, size / 2 - a.y - 0.5, radius * 0.84, 0.98, size, 0.98);
          if (a.y > 4) {
            oval(side, moss, 0, -0.8, radius * 0.95, 0.54, 0.73, 0.28);
            for (let j = 0; j < 3; j++)
              oval(side, green, 0.14 * Math.sin(i + j), -1.6 - 0.41 * j, radius + 0.07, 0.21, 0.35, 0.13).rotation.z =
                Math.sin(i + j) * 0.5;
          }
        }
        drum(g, moss, 0, -0.37, 0, radius + 0.09, 0.63);
        for (let j = 0; j < 9; j++) {
          const tuft = group(g);
          tuft.rotation.y = (tau * j) / 9;
          oval(tuft, green, 0, -0.24, radius - 0.18, 0.81, 0.28, 0.58);
          oval(tuft, j % 2 ? pink : ivory, 0, 0.06, radius - 0.11, 0.19);
        }
      }
      drum(g, kind === 'lift' ? pink : lime, 0, -0.09, 0, radius, 0.18);
    }
    if (a.ring) {
      oval(g, scarlet, 0, 0.22, 0, 1.56, 0.26, 1.31);
      ring(g, gold, 0, 0.22, 0, 1.51, 0.045).rotation.x = Math.PI / 2;
      for (let k = 0; k < 16; k++) {
        const petal = group(g);
        petal.rotation.y = (k * tau) / 16;
        oval(petal, k % 2 ? pink : ivory, 0, 0.036, 2.52 + 0.22 * Math.cos(k * 3), 0.119, 0.061, 0.274).rotation.y = k;
      }
    }
    batch(g);
    if (a.ring) {
      const jewel = group(g);
      // A wide, softly bevelled, polished gold wedding band.
      const band = new T.LatheGeometry(
        [
          [0.73, -0.125],
          [0.78, -0.18],
          [0.91, -0.18],
          [0.96, -0.13],
          [0.96, 0.13],
          [0.91, 0.18],
          [0.78, 0.18],
          [0.73, 0.125],
          [0.73, -0.125],
        ].map(([x, y]) => new T.Vector2(x, y)),
        48
      );
      mesh(jewel, band, mat(0xffae18, 0.23, { emissive: 0x9d4900 }), 0, 0, 0);
      for (const s of [-1, 1]) ring(jewel, light, 0, s * 0.113, 0, 0.96, 0.027).rotation.x = Math.PI / 2;
      glow(jewel, 0, 0, 0, 5);
      rings.push({ jewel, branch: a.branch });
    }
    return g;
  });
  const gates = [-1, 1].map((s) => {
    const a = level.islands[level.fork];
    const g = group(scene, s * 4, a.y + 1.5, a.z - 1.6);
    ring(g, gold, 0, 0.42, 0, 0.49, 0.115);
    for (const dir of [-1, 1]) box(g, light, 0, -0.47 + dir * 0.2, 0, 0.69, 0.129, 0.15).rotation.z = -dir * s * 0.63;
    return g;
  });
  // The pearl arc leads into jumps even when the next ledge is higher than the camera.
  const path = Array.from({ length: 6 }, () => oval(scene, light, 0, 0, 0, 0.119));
  const carrier = islandCarriers(T, kit);
  const guards = level.islands
    .filter((a) => a.guard)
    .map(() => {
      const g = group(scene);
      const guard = carrier(g);
      g.scale.setScalar(1.64);
      ring(g, bright(0xff5d74), 0, 0.05, 0, 0.74, 0.052).rotation.x = Math.PI / 2;
      return { g, ...guard };
    });
  const feathers = level.pads.map((a) => feather(a, a.y));
  const destination = ring(scene, light, 0, 0, 0, 1, 0.03);
  const landing = ring(scene, bright(0xffffff), 0, 0, 0, 0.42, 0.048);
  const whirl = ring(mi.root, light, 0, 0.76, 0, 1.72, 0.064);
  destination.rotation.x = landing.rotation.x = whirl.rotation.x = Math.PI / 2;
  return (r, t, posing) => {
    const p = r.player;
    const origin = posing ? level.start : p;
    crown(1, t);
    water.offset.set(0.021 * t, 0.04 * t);
    falls.offset.y = t * 0.61;
    islands.forEach((g, i) => {
      const a = r.islands[i];
      g.visible = distance(a, origin) < 76;
      g.position.set(a.x, a.y, a.z);
    });
    rings.forEach(({ jewel, branch }) => {
      jewel.visible = !r.rings.includes(branch);
      jewel.position.y = 1.83 + 0.19 * Math.cos(t * 3);
      jewel.rotation.set(1.08 + Math.sin(t * 2) * 0.22, -r.cameraYaw + Math.sin(t * 1.7) * 0.53, 0.24, 'YXZ');
    });
    gates.forEach((g, i) => (g.visible = !r.rings.includes(i ? 1 : -1)));
    guards.forEach(({ g, body, hands }, i) => {
      const a = r.guards[i],
        elapsed = a.out ? r.elapsed - a.out : 0;
      g.visible = !posing && elapsed < 0.65 && distance(a, p) < 51;
      g.position.set(a.x + elapsed * 8, a.y + 0.07 + elapsed * (6 - 22 * elapsed), a.z);
      g.rotation.y = Math.PI - bearing(a, p);
      body.rotation.z = elapsed * 10 + 0.08 * Math.sin(t * 5 + i);
      hands[1].rotation.z = hands[0].rotation.z = 0.15 * Math.cos(t * 5 + i);
    });
    feathers.forEach((g, i) => {
      const a = level.pads[i];
      g.visible = !r.feathers.includes(a);
      g.rotation.y = Math.cos(t * 3);
      g.position.y = a.y + 0.2 * Math.sin(t * 4);
    });
    const target = nextIsland(r);
    const both = r.lastIsland === level.fork && !r.rings.length && Math.abs(p.x) < 1.9;
    const prev = r.islands[r.lastIsland];
    path.forEach((o, j) => {
      const u = (j + 1) / 7;
      o.visible = !posing && !both && prev !== target;
      o.position.lerpVectors(prev, target, u);
      o.position.y += 0.46 + Math.sin(u * Math.PI) * (prev.kind === 'spring' ? 4 : 2.45);
      o.scale.setScalar(0.105 + 0.047 * Math.sin(6 * t - j));
    });
    destination.visible = !posing && !both;
    destination.position.set(target.x, target.y + 0.095, target.z);
    destination.scale.setScalar(target.radius - 0.16 + 0.05 * Math.sin(t * 5));
    landing.visible = !posing && !p.grounded;
    landing.position.set(p.x, p.floor + 0.08, p.z);
    whirl.visible = !posing && r.dash > 0;
    if (whirl.visible) {
      const phase = r.dash / 0.46;
      whirl.scale.setScalar(0.68 + Math.sin(phase * Math.PI) * 0.82);
      whirl.rotation.y = 0.27 * Math.sin(phase * tau);
      mi.spin.rotation.y = phase * tau;
      mi.armR.rotation.z = 1.56;
      mi.armL.rotation.z = -1.56;
    }
  };
}
