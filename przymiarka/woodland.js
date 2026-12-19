// Fixed trails connect each clearing to the same sun mirror. Camera looks north.
function buildWoodland(T, scene, level, kit) {
  const { group, mesh, oval, flat, mat, drum, ring, texture, batch, glow, wood, ivory, gold, pink } = kit;
  const tau = 2 * Math.PI;
  const radius = level.radius;
  const span = (radius + 18) * 2;
  let seed = 8542;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const green = mat(0x44784c),
    fern = mat(0x9fc655),
    berry = mat(0xd04121);
  const lamp = new T.MeshBasicMaterial({ color: 0xffe6a3 });
  const field = texture(1536, 1536, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.scale(w / span, h / span);
    const moss = g.createRadialGradient(0, 0, 2, 0, 0, 54);
    ['#93b467', '#7ca660', '#598856', '#31665a'].forEach((c, i) => moss.addColorStop(i / 3, c));
    g.fillStyle = moss;
    g.fillRect(-span / 2, -span / 2, span, span);
    function leaf(x, z, a, b, c) {
      g.beginPath();
      g.ellipse(x, z, a, b, rand() * tau, 0, tau);
      g.fillStyle = c;
      g.fill();
    }
    for (let i = 0; i < 1800; i++)
      leaf(
        rand() * span - span / 2,
        rand() * span - span / 2,
        rand() * 2.2,
        rand() * 1.7,
        i % 2 ? '#203b5114' : '#ffed8722'
      );
    g.lineCap = 'round';
    for (const [width, tint] of [
      [6, '#ddc47e3d'],
      [4.4, '#c8af70a1'],
      [3.4, '#e1bd81'],
      [2.2, '#eace93'],
    ]) {
      for (const d of level.slots) {
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(
          d.x * 0.4 - d.z * 0.13,
          d.z * 0.4 + d.x * 0.13,
          d.x * 0.68 + d.z * 0.13,
          d.z * 0.68 - d.x * 0.13,
          d.x,
          d.z
        );
        g.lineWidth = width;
        g.strokeStyle = tint;
        g.stroke();
      }
    }
    for (const d of [level.mirrors[0], ...level.slots]) {
      for (let j = 0; j < 20; j++) leaf(d.x + rand() * 2 - 1, d.z + rand() * 2 - 1, 2.4 + rand(), 2.3, '#eace9370');
      for (let j = 0; j < 22; j++) {
        const a = (j * tau) / 22;
        leaf(d.x + 3.46 * Math.cos(a), d.z + 3.46 * Math.sin(a), 0.19 + rand() * 0.22, 0.12, '#79634365');
      }
    }
    for (let j = 0; j < 13500; j++) {
      const x = rand() * span - span / 2,
        z = rand() * span - span / 2;
      leaf(x, z, rand() * 0.24 + 0.07, 0.065, ['#fff7b246', '#295c4845', '#ffe6ab75', '#31574040'][j % 4]);
    }
    // Flickers of sunlight and leaf shadows at the edge of the canopy.
    for (const a of level.groves) {
      for (let j = 0; j < 155; j++)
        leaf(a.x + 2.5 + rand() * 8 - 4, a.z + rand() * 5 - 2.5, 0.3 + rand(), 0.55, '#132f4518');
      leaf(a.x, a.z, 1.9, 1.6, '#203d3d8c');
      for (let j = 0; j < 40; j++)
        leaf(a.x + rand() * 7 - 3.5, a.z + rand() * 6 - 3, 0.18 + rand() * 0.32, 0.13, '#c7df8a69');
    }
    for (let j = 0; j < 1400; j++) {
      const a = rand() * tau,
        d = radius - 3 + rand() * 9;
      leaf(Math.sin(a) * d, Math.cos(a) * d, 2.2, 1.2, '#122e4825');
    }
  });
  const grass = mat(0xffffff, 1, { map: field });
  flat(scene, grass, 0, 0, 0, span, span);
  let trees = group(scene);
  const pineColors = [0x104742, 0x23644e, 0x377c51, 0x6da259].map((c) => mat(c));
  const crown = new T.ConeGeometry(1, 1, 10);
  const trunk = new T.CylinderGeometry(0.7, 1, 1, 8);
  const birch = mat(0xf6d9ab);
  const pebble = mat(0x697b80);
  const pine = (x, z, h) => {
    mesh(trees, trunk, wood, x, h * 0.19, z, h * 0.055, h * 0.42, h * 0.055);
    pineColors.forEach((m, k) => {
      const w = h * (0.29 - k * 0.047);
      mesh(trees, crown, m, x, h * (0.35 + k * 0.167), z, w, h * 0.47, w).rotation.z = (rand() - 0.5) * 0.18;
    });
  };
  function mushroom(x, z, size) {
    mesh(trees, trunk, ivory, x, size * 0.28, z, size * 0.19, size * 0.57, size * 0.19);
    oval(trees, berry, x, size * 0.61, z, size * 0.52, size * 0.35, size * 0.52);
    for (let j = 0; j < 3; j++)
      oval(
        trees,
        ivory,
        x + Math.sin(j * 2.1) * size * 0.26,
        size * 0.9,
        z + Math.cos(j * 2.1) * size * 0.26,
        size * 0.084,
        size * 0.04,
        size * 0.084
      );
  }
  for (let i = 0; i < 110; i++) {
    // Keep far sections of the treeline outside the camera's draw list.
    if (i && i % 11 === 0) {
      batch(trees);
      trees = group(scene);
    }
    const a = (tau * i) / 110,
      x = Math.sin(a),
      z = Math.cos(a);
    const edge = radius + (z > 0 ? 2.34 : 1.85);
    const h = (8 + rand() * 13) * (z > 0.42 ? 0.35 : 1);
    pine(x * (radius + 9 + rand() * 4), z * (radius + 11), h);
    oval(trees, i % 3 ? green : pebble, x * edge, 0, z * edge, 2.05, 0.92 + rand() * (z > 0 ? 0.35 : 1), 2.05);
    if (i % 4 === 0) {
      const size = z > 0.5 ? 4.5 : 9 + rand() * 4;
      const line = edge + (z > 0 ? 8 : 1);
      mesh(trees, trunk, birch, x * line, size * 0.4, z * line, 0.6, size * 0.88, 0.6);
      for (let j = 1; j <= 6; j++) {
        const y = j * size * 0.09;
        oval(trees, wood, x * line + 0.3 * Math.sin(j * 3), y, z * line + 0.36, 0.32, 0.06, 0.11);
        const t = (tau * j) / 6;
        oval(
          trees,
          pineColors[1 + (j % 3)],
          x * line + 1.4 * Math.cos(t),
          size * (0.83 + 0.12 * Math.sin(j * 2)),
          z * line + Math.sin(t),
          2.3,
          1.73,
          2.38
        );
      }
    }
    if (i % 2 === 0) mushroom(x * (radius - 0.8), z * (radius - 0.8), 0.6 + rand() * 0.5);
  }
  batch(trees);
  trees = group(scene);
  const pip = new T.IcosahedronGeometry(1, 0);
  const lupine = mat(0x9b7acc);
  for (const a of level.groves) {
    const { x, z } = a;
    oval(trees, green, x, 0.17, z, 1.49, 0.69, 1.38);
    pine(x - 0.4, z - 0.18, 4.3 + rand() * 0.72);
    pine(x + 0.79, z + 0.12, 2.96);
    mushroom(x - 0.74, z + 1.16, 0.9);
    mushroom(x - 1.22, z + 0.74, 0.66);
    for (let i = 0; i < 9; i++) {
      const angle = (i * tau) / 9;
      oval(
        trees,
        i % 2 ? fern : green,
        x + Math.sin(angle) * 1.25,
        0.42,
        z + Math.cos(angle) * 1.25,
        0.26,
        0.53,
        0.26
      ).rotation.z = Math.sin(angle) * -0.94;
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + 0.33,
        dx = Math.sin(a),
        dz = Math.cos(a);
      const u = x + dx * (1.9 + rand()),
        v = z + dz * (1.9 + rand());
      for (let j = -2; j <= 2; j++) {
        const blade = mesh(
          trees,
          pip,
          j % 2 ? fern : green,
          u + dx * j * 0.16,
          0.28,
          v + dz * j * 0.16,
          0.16,
          0.47,
          0.12
        );
        blade.rotation.set(dz * j * 0.55, 0, -dx * j * 0.55);
      }
      if (i % 2)
        for (let k = 0; k < 6; k++) {
          const size = 0.16 - k * 0.016;
          mesh(
            trees,
            pip,
            k === 5 ? pink : lupine,
            u + Math.sin(k * 2) * 0.07,
            0.46 + 0.12 * k,
            v,
            size,
            size * 1.35,
            size
          );
        }
    }
  }
  // Flower clumps, warm lamps and a ring of fireflies. No solid walls inside the glade.
  const wild = [ivory, pink, mat(0xbea6ea)];
  for (let i = 0; i < 320; i++) {
    const a = rand() * tau,
      d = 6 + rand() * (radius - 7);
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d;
    for (let j = 0; j < 4; j++) {
      mesh(trees, pip, j % 2 ? green : fern, x, 0.11, z, 0.078, 0.16 + rand() * 0.26, 0.091).rotation.z = j - 1.5;
    }
    if (i % 2 === 0) {
      for (let j = 0; j < 5; j++)
        mesh(
          trees,
          pip,
          wild[i % 3],
          x + 0.12 * Math.sin((j * tau) / 5),
          0.37,
          z + 0.12 * Math.cos((j * tau) / 5),
          0.12,
          0.07,
          0.12
        );
      mesh(trees, pip, gold, x, 0.42, z, 0.098, 0.065, 0.098);
    }
  }
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36,
      x = Math.sin(a) * (radius + 2.55),
      z = Math.cos(a) * (radius + 2.55);
    mesh(trees, trunk, wood, x, 1.27, z, 0.094, 2.54, 0.094);
    oval(trees, lamp, x, 2.5, z, 0.27, 0.46, 0.27);
    mesh(trees, crown, gold, x, 2.96, z, 0.35, 0.34, 0.35);
    for (let j = 1; j < 7; j++) {
      const b = a + (j * tau) / 252;
      mesh(
        trees,
        pip,
        lamp,
        Math.sin(b) * (radius + 2.55),
        2.54 - Math.sin((j * Math.PI) / 7) * 0.69,
        Math.cos(b) * (radius + 2.55),
        0.1,
        0.15,
        0.1
      );
    }
  }
  batch(trees);
  const motes = group(scene);
  for (let i = 0; i < 198; i++) {
    const a = rand() * tau,
      d = rand() * radius;
    mesh(motes, pip, lamp, d * Math.sin(a), 0.55 + rand() * 2.5, d * Math.cos(a), 0.053, 0.07, 0.053);
  }
  batch(motes);
  const mirror = group(scene);
  const gleam = texture(256, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    ['#315980', '#58cfe3', '#ffefba', '#78dbd7', '#3a649a'].forEach((c, i) => sky.addColorStop(i / 4, c));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fffbda';
    g.beginPath();
    g.arc(147, 92, 34, 0, tau);
    g.fill();
    for (let i = 0; i < 18; i++) {
      const x = rand() * w,
        y = 210 - rand() * 64;
      g.fillStyle = i % 2 ? '#28606c' : '#318779';
      g.beginPath();
      g.moveTo(x, y - 55);
      g.lineTo(x - 25, y + 20);
      g.lineTo(x + 25, y + 20);
      g.fill();
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = i % 2 ? '#fff9e7ad' : '#62c6ce';
      g.fillRect(rand() * w, 174 + rand() * 72, rand() * 110, 2 + rand() * 3);
    }
    g.rotate(Math.PI * 0.27);
    for (const x of [133, 154, 228]) {
      g.fillStyle = '#ffffff57';
      g.fillRect(x, -170, x === 154 ? 27 : 10, 380);
    }
  });
  const glass = new T.MeshBasicMaterial({ map: gleam, side: T.DoubleSide });
  drum(mirror, wood, 0, 0.12, 0, 2.15, 0.24);
  drum(mirror, gold, 0, 0.25, 0, 2, 0.08);
  const disc = group(mirror, 0, 2, 0);
  disc.rotation.x = -0.68;
  mesh(disc, new T.CircleGeometry(1.7, 56), glass, 0, 0, 0);
  ring(disc, wood, 0, 0, 0, 1.86, 0.18);
  ring(disc, gold, 0, 0, 0.07, 1.71, 0.068);
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36;
    const ray = group(disc, Math.sin(a) * 2, Math.cos(a) * 2, 0);
    ray.rotation.z = -a;
    mesh(ray, crown, i % 2 ? gold : lamp, 0, i % 2 ? 0.14 : 0.31, 0, 0.13, i % 2 ? 0.35 : 0.7, 0.13);
    oval(ray, i % 3 ? ivory : pink, 0, -0.13, 0.15, 0.119);
  }
  batch(mirror);
  const aura = group(mirror);
  ring(aura, lamp, 0, 0.09, 0, 2.86, 0.06).rotation.x = Math.PI / 2;
  glow(aura, 0, 4.6, 0, 6);
  return {
    mirror,
    update(r, t) {
      aura.visible = !!r.worn;
      aura.scale.setScalar(1 + 0.035 * Math.sin(t * 5));
      motes.position.y = Math.sin(t * 1.6) * 0.34;
      motes.rotation.y = Math.sin(t * 0.37) * 0.028;
    },
  };
}
