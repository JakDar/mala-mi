// Both final stages use the dress and the wreath that Mi earns on the ride.
function dressBride(T, mi, kit) {
  const { group, mesh, oval, mat, green, ivory, gold, batch, ring } = kit;
  const { wardrobe, silk } = buildGowns(T, [{ cut: 'petals', width: 0.63, color: 0xffffff }], 2, kit);
  mi.body.add(wardrobe[0]);
  mi.dress.visible = false;
  mi.setSleeves(silk);
  const vine = group(mi.head, 0, 0.273, -0.036);
  vine.rotation.x = 0.11;
  ring(vine, green, 0, 0, 0, 0.359, 0.017).rotation.x = Math.PI / 2;
  const pink = mat(0xff6d93),
    blush = mat(0xffb3bc),
    leaf = mat(0x92be55),
    white = mat(0xfffffa);
  const blossoms = group(vine);
  const sprigEnds = [0];
  // Start at the back so even the first sprig is visible over the rider's shoulder.
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 6;
    const sprig = group(blossoms, 0.36 * Math.sin(a), 0, 0.36 * Math.cos(a));
    sprig.rotation.set(-0.42, a, 0, 'YXZ');
    for (const s of [-1, 1]) {
      oval(sprig, s < 0 ? leaf : green, s * 0.073, s * 0.04, 0, 0.078, 0.026, 0.016).rotation.z = 0.51;
      oval(sprig, ivory, s * 0.08, -s * 0.047, 0.021, 0.022);
    }
    const rose = i % 3 === 0;
    for (let k = 0; k < 8; k++) {
      const u = (k * Math.PI) / 4;
      const petal = group(sprig);
      petal.rotation.z = u;
      oval(petal, rose ? blush : white, 0, 0.048, 0.028, 0.03, 0.052, 0.016).rotation.x = 0.32;
      if (rose && k % 2 === 0) oval(petal, pink, 0.012, 0.026, 0.062, 0.032, 0.04, 0.021).rotation.y = 0.4;
    }
    oval(sprig, rose ? blush : gold, 0, 0, rose ? 0.08 : 0.051, rose ? 0.023 : 0.034);
    let pieces = 0;
    sprig.traverse((o) => {
      if (o.isMesh) pieces++;
    });
    sprigEnds.push(sprigEnds.at(-1) + pieces);
  }
  batch(blossoms);
  const blooms = blossoms.children.find((o) => o.isInstancedMesh);
  blooms.frustumCulled = false;
  // A pair of forked satin tails secured under the last flowers.
  const bow = group(vine, 0, -0.038, -0.399);
  for (const s of [-1, 1]) {
    oval(bow, blush, s * 0.083, 0, 0, 0.106, 0.056, 0.04).rotation.z = s * 0.32;
    const tail = new T.Shape();
    tail.moveTo(-0.036, 0);
    tail.lineTo(0.036, 0);
    tail.lineTo(0.049, -0.424);
    tail.lineTo(0, -0.36);
    tail.lineTo(-0.049, -0.424);
    tail.closePath();
    const o = mesh(bow, new T.ShapeGeometry(tail), mat(0xffb0b4, 0.4, { side: T.DoubleSide }), s * 0.036, -0.02, 0);
    o.rotation.set(0.46, 0, 0.33 * s);
  }
  oval(bow, pink, 0, 0, -0.03, 0.047);
  return (amount, t) => {
    vine.visible = amount > 0;
    blooms.count = sprigEnds[Math.ceil(amount * 12)];
    bow.visible = amount >= 1;
    bow.rotation.x = 0.14 * Math.sin(t * 5);
    bow.rotation.z = 0.09 * Math.sin(t * 4);
  };
}

const ribbonX = (z) => 6 * Math.sin(z * 0.031) + 2.2 * Math.sin(z * 0.057);
const ribbonY = (z) => 2.3 * Math.sin(z * 0.038);

// Paint each bank as one silhouette, with a sunlit rim and overlapping folds of shade.
function paintCloud(g, lobes, front, rosy = false) {
  g.scale(2, 2);
  function layer(shapes, top, base, colors) {
    const path = new Path2D();
    for (const [x, y, w, h] of shapes) {
      path.moveTo(x + w, y);
      path.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    }
    const wash = g.createLinearGradient(0, top, 0, base);
    colors.forEach((c, i) => wash.addColorStop(i / (colors.length - 1), c));
    g.save();
    g.fillStyle = '#fffbea';
    g.fill(path);
    g.shadowColor = 'transparent';
    g.clip(path);
    g.translate(-2, 3);
    g.fillStyle = wash;
    g.fill(path);
    // Break up the long gradient with soft patches of light on the upper lobes.
    for (const [x, y, w, h] of shapes) {
      if (h < 13) continue;
      const light = g.createRadialGradient(x, y, 0, x, y, Math.max(w, h));
      light.addColorStop(0, '#fffdf8aa');
      light.addColorStop(1, '#fffdf800');
      g.fillStyle = light;
      g.fill(path);
    }
    g.restore();
  }
  layer(lobes, 19, 110, rosy
    ? ['#fff8df', '#ffddd9', '#ff9ebc', '#ea75ae']
    : ['#fff8ed', '#ffe4df', '#e7d8f6', '#9fa9df']);
  layer(front, 59, 113, rosy
    ? ['#fff6dc', '#ffc7ca', '#f593b5']
    : ['#fffef7', '#ffe5eb', '#c4b8e4']);
}

function buildRibbonSky(T, bank, { mesh, texture, batch }) {
  const plane = new T.PlaneGeometry();
  const crowns = [
    [[67, 65, 16, 16], [94, 64, 24, 21], [135, 57, 36, 36], [166, 56, 20, 19], [184, 72, 22, 23]],
    [[79, 63, 23, 24], [107, 57, 39, 43], [140, 46, 18, 19], [156, 66, 26, 29], [184, 71, 16, 17]],
    [[82, 72, 25, 16], [109, 72, 17, 15], [143, 69, 29, 22], [177, 69, 29, 32], [200, 74, 16, 15]],
  ];
  const clouds = crowns.map((crown, i) => {
    const map = texture(512, 256, (g) => {
      const offset = (i - 1) * 29;
      paintCloud(g, [
        [13, 97, 8, 3], [40, 89, 21, 12], [57, 80, 19, 17], ...crown,
        [115, 86, 85, 22], [210, 87, 24, 15], [232, 98, 18, 4],
      ], [
        [51, 101, 19, 5], [86, 97, 27, 12], [111 + offset, 92, 24, 21], [131 + offset, 89, 17, 15],
        [141, 99, 41, 12], [185, 94, 17, 13], [198, 102, 20, 4],
      ]);
    });
    return new T.MeshBasicMaterial({ map, alphaTest: 0.25, alphaToCoverage: true });
  });
  function cloud(parent, i, x, y, z, width) {
    mesh(parent, plane, clouds[i % clouds.length], x, y, z, width, width * (0.45 + 0.09 * Math.cos(i * 5)));
  }
  // Leave the sun and the vanishing point clear. Stay inside the 110 m sky dome.
  const skyline = [
    [-52, 18, -57, 25], [-38, 9, -60, 12], [-30, 25, -54, 29], [-19, 11, -66, 18],
    [-8, 24, -61, 14], [-1, 21, -62, 9], [9, 31, -53, 26], [22, 6, -64, 12],
    [35, 18, -56, 25], [47, 28, -59, 18], [56, 8, -56, 12],
  ];
  skyline.forEach(([x, y, z, width], i) => cloud(bank, i, x, y, z, width));
  batch(bank);
  return cloud;
}

function buildRibbonRun(T, scene, level, kit, mi, miShadow, bank) {
  const { mat, mesh, group, texture, oval, drum, box, ring, batch, glow, feather, ivory, gold, green } = kit;
  const tau = Math.PI * 2;
  const pink = mat(0xff7c9f),
    cream = mat(0xfff9ea),
    red = mat(0xf21e36),
    lilac = mat(0x7966c1),
    teal = mat(0x139792);
  const lit = (color) => new T.MeshBasicMaterial({ color });
  const light = lit(0xfff8aa),
    flame = lit(0xff9a27);
  const crown = dressBride(T, mi, kit);
  const cloud = buildRibbonSky(T, bank, kit);
  const ride = group(mi.root);
  const pepper = group(ride);
  pepper.rotation.x = Math.PI / 2;
  const profile = [
    [0.26, -1.07],
    [0.48, -1.01],
    [0.555, -0.84],
    [0.56, -0.52],
    [0.487, 0.05],
    [0.351, 0.63],
    [0.21, 1.04],
    [0.102, 1.37],
    [0.03, 1.63],
    [0, 1.68],
  ];
  const skin = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    32
  );
  const pts = skin.attributes.position;
  for (let i = 0; i < pts.count; i++) {
    const y = pts.getY(i);
    pts.setZ(i, pts.getZ(i) * 0.78 - 0.22 * Math.max(y, 0) ** 2);
  }
  skin.computeVertexNormals();
  mesh(pepper, skin, mat(0xff1934, 0.28, { emissive: 0x510413 }), 0, 0, 0);
  oval(pepper, cream, 0.365, -0.46, -0.316, 0.045, 0.36, 0.025);
  for (let i = 0; i < 7; i++) {
    const sprig = group(pepper);
    sprig.rotation.y = (i * tau) / 7;
    oval(sprig, green, 0, -0.978, 0.338, 0.15, 0.22, 0.123).rotation.x = 0.92;
  }
  for (const s of [-1, 1]) {
    const fin = oval(ride, red, s * 0.56, -0.062, -0.71, 0.15, 0.103, 0.525);
    fin.rotation.y = -s * 0.69;
    oval(ride, gold, s * 0.72, -0.06, -0.963, 0.094, 0.109, 0.191).rotation.y = -s * 0.69;
  }
  drum(pepper, green, 0, -1.1, 0, 0.29, 0.26);
  drum(pepper, gold, 0, -1.226, 0, 0.314, 0.11);
  drum(pepper, flame, 0, -1.29, 0, 0.226, 0.08);
  batch(ride);
  const exhaust = group(ride, 0, 0, -1.31);
  oval(exhaust, light, 0, 0, -0.36, 0.174, 0.174, 0.55);
  oval(exhaust, flame, 0, 0, -0.64, 0.126, 0.126, 0.61);
  const steam = texture(256, 256, (g) => {
    g.shadowColor = '#ffbfcb';
    g.shadowBlur = 9;
    paintCloud(g, [
      [28, 73, 16, 16], [36, 54, 18, 19], [60, 44, 26, 29], [81, 46, 16, 18],
      [95, 63, 21, 21], [89, 84, 19, 17], [60, 78, 35, 29], [37, 91, 13, 11],
    ], [[38, 89, 15, 15], [55, 84, 19, 21], [74, 94, 19, 15], [87, 87, 12, 12]], true);
  });
  const smoke = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
    map: steam, vertexColors: true, transparent: true, depthWrite: false,
  }), 10);
  const tint = new T.InstancedBufferAttribute(new Float32Array(smoke.count * 4), 4);
  smoke.geometry.setAttribute('color', tint);
  smoke.frustumCulled = false;
  ride.add(smoke);
  const puff = new T.Matrix4(),
    puffScale = new T.Vector3();
  const roll = new T.Euler(0, 0, 0, 'YXZ');
  glow(ride, 0, 0, -1.5, 1.82);

  // The faux embroidery is painted once per ribbon. The same curves place the
  // pickups, the rider, the camera, and the ribbon vertices.
  for (const lane of [-1, 0, 1]) {
    const satin = texture(256, 512, (g, w, h) => {
      const sheen = g.createLinearGradient(0, 0, w, 0);
      const [edge, middle] = [
        ['#32468e', '#779aea'],
        ['#9b2861', '#e96385'],
        ['#087179', '#53c3b9'],
      ][lane + 1];
      for (const [x, c] of [
        [0, edge],
        [0.14, middle],
        [0.36, edge],
        [0.83, middle],
        [1, edge],
      ])
        sheen.addColorStop(x, c);
      g.fillStyle = sheen;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffdd92';
      for (const x of [3, 245]) g.fillRect(x, 0, 8, h);
      g.fillStyle = '#fff9cead';
      for (let y = 0; y < h; y += 32) for (const x of [18, 236]) g.fillRect(x, y, 2, 17);
      g.strokeStyle = '#fffcde37';
      g.lineWidth = 7;
      for (let y = 40; y < h; y += 256) {
        g.beginPath();
        g.moveTo(73, y + 38);
        g.lineTo(128, y);
        g.lineTo(183, y + 38);
        g.stroke();
      }
    });
    satin.repeat.y = (level.length + 64) / 7;
    const strip = new T.PlaneGeometry(3.21, level.length + 64, 1, level.length / 2 + 32);
    const pos = strip.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getY(i) - level.length / 2;
      pos.setXYZ(i, pos.getX(i) + lane * level.spacing + ribbonX(z), ribbonY(z), z);
    }
    mesh(scene, strip, new T.MeshBasicMaterial({ map: satin, side: T.DoubleSide }), 0, 0, 0);
  }
  const blossom = new T.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    oval(blossom, cream, -Math.sin(a) * 0.37, Math.cos(a) * 0.37, 0, 0.161, 0.302, 0.115).rotation.z = a;
  }
  oval(blossom, gold, 0, 0, 0.074, 0.285, 0.285, 0.161);
  oval(blossom, light, -0.078, 0.065, 0.228, 0.076);
  batch(blossom);

  function bow(parent, y, size, m) {
    const g = group(parent, 0, y, 0);
    g.scale.setScalar(size);
    for (const s of [-1, 1]) {
      oval(g, m, s * 0.378, 0, 0, 0.44, 0.276, 0.19).rotation.z = s * 0.28;
      box(g, m, s * 0.26, -0.32, 0, 0.232, 0.66, 0.108).rotation.z = s * 0.43;
    }
    oval(g, gold, 0, 0, 0.1, 0.227);
  }
  const gift = new T.Group();
  for (let j = 0; j < 2; j++) {
    const g = group(gift, 0, 1.02 + j * 1.94, 0);
    g.rotation.y = j ? 0.17 : -0.08;
    box(g, j ? lilac : teal, 0, 0, 0, 2.38, 1.97, 1.93);
    box(g, j ? pink : red, 0, 0.824, 0, 2.52, 0.38, 2.05);
    box(g, gold, 0, 0, 0, 0.344, 2.062, 2.088);
    box(g, gold, 0, 0.29, 0, 2.406, 0.24, 1.96);
  }
  bow(gift, 4.14, 1.17, pink);
  batch(gift);
  const cake = new T.Group();
  for (let j = 0; j < 2; j++) {
    const rad = 1.28 - j * 0.48;
    drum(cake, cream, 0, 0.387 + j * 0.67, 0, rad, 0.67);
    drum(cake, pink, 0, 0.158 + j * 0.67, 0, rad + 0.015, 0.181);
    for (let k = 0; k < 12; k++) {
      const a = (k * tau) / 12;
      oval(
        cake,
        j ? red : ivory,
        Math.sin(a) * (rad - 0.15),
        0.723 + j * 0.67,
        Math.cos(a) * (rad - 0.15),
        0.155,
        j ? 0.19 : 0.142,
        0.155
      );
    }
  }
  batch(cake);
  const sash = new T.Group();
  for (const s of [-1, 1]) {
    drum(sash, gold, s * 1.5, 1.8, 0, 0.076, 3.55);
    oval(sash, light, s * 1.5, 3.66, 0, 0.17);
  }
  box(sash, red, 0, 2.31, 0, 3.22, 0.96, 0.167);
  box(sash, gold, 0, 1.91, 0.094, 3.22, 0.08, 0.08);
  bow(sash, 2.73, 1.26, pink);
  batch(sash);
  const models = { gift, cake, bow: sash };
  const slots = Array.from({ length: 5 }, () => ({
    flowers: Array.from({ length: 3 }, () => {
      const o = blossom.clone();
      scene.add(o);
      return o;
    }),
    blocks: Array.from({ length: 3 }, () =>
      Object.fromEntries(
        Object.entries(models).map(([k, model]) => {
          const o = model.clone();
          scene.add(o);
          return [k, o];
        })
      )
    ),
  }));
  function place(g, x, y, z) {
    g.position.set(ribbonX(z) + x, ribbonY(z) + y, z);
  }
  const feathers = level.pads.map((a) => {
    const f = feather(a, a.y);
    place(f, a.x, a.y, a.z);
    return f;
  });
  const passing = Array.from({ length: 14 }, (_, i) => {
    const g = group(scene);
    const s = i % 2 ? 1 : -1;
    cloud(g, i, 0, -3.62, 0, 16 + Math.cos(i));
    if (i % 3 === 1) cloud(g, i + 1, s * 5.2, -5.3, 1.7, 7.6);
    if (i % 3 === 0) {
      const balloon = group(g, 0, 4, 0);
      const m = i % 2 ? red : lilac;
      oval(balloon, m, 0, 0, 0, 2.45, 3.02, 2.45);
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        oval(balloon, pink, Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75, 0.829, 2.76, 0.829);
      }
      drum(balloon, gold, 0, -2.61, 0, 1.32, 0.19);
      for (const side of [-1, 1]) drum(balloon, ivory, side * 0.73, -3.53, 0, 0.044, 1.86);
      drum(balloon, teal, 0, -4.76, 0, 0.926, 0.93);
    } else {
      const post = group(g, -s * 3.85, 0, -0.15);
      drum(post, gold, 0, -0.85, 0, 0.074, 6.7);
      oval(post, light, 0, 2.52, 0, 0.208);
      bow(post, 1.83, 0.96, i % 2 ? pink : teal);
    }
    batch(g);
    return g;
  });
  const finish = group(scene);
  for (const s of [-1, 1]) {
    drum(finish, ivory, s * 5.18, 3, 0, 0.25, 6);
    bow(group(finish, s * 5.18, 0, 0), 5.41, 1.59, red);
  }
  const arc = new T.TorusGeometry(5.18, 0.213, 8, 36, Math.PI);
  mesh(finish, arc, gold, 0, 6, 0);
  for (let k = 0; k < 15; k++) {
    const a = (k * Math.PI) / 14;
    const f = blossom.clone();
    f.position.set(Math.cos(a) * 5.18, 6 + Math.sin(a) * 5.18, 0.18);
    finish.add(f);
  }
  place(finish, 0, 0, -level.length);
  return (r, t, posing) => {
    const p = r.player,
      z = posing ? 0 : p.z;
    const steer = posing ? 0 : clamp((r.lane * level.spacing - p.x) * 0.5, -1, 1);
    crown(posing && !r.result ? 1 : Math.min(1, r.progress / level.required), t);
    const duck = !posing && r.slide > 0;
    const bob = Math.sin(t * 5) * 0.045;
    place(mi.root, posing ? 0 : p.x, (posing ? 0 : p.y) + 0.91 + bob, z);
    mi.root.rotation.y = posing
      ? 1.13 + 0.14 * Math.sin(t)
      : Math.PI - 0.28 * steer + (ribbonX(z + 1) - ribbonX(z - 1)) * 0.46;
    mi.root.scale.y = 1;
    mi.spin.scale.y = duck ? 0.47 : 1;
    mi.spin.position.y = duck ? 0.41 : 0.8;
    mi.spin.rotation.set(duck ? 0.92 : posing ? -0.09 : 0.28, -0.35, 0.17 * steer);
    if (!posing) {
      // Reach into a turn, pulling the other hand in close when ducking.
      const lift = Math.min(1, p.y * 0.58);
      mi.head.rotation.y = steer * 0.46;
      mi.armL.rotation.set(-0.53, 0, -1.05 - 0.24 * steer - 0.41 * lift + bob);
      mi.armR.rotation.set(0.35, 0, 0.91 - 0.26 * steer + 0.38 * lift + bob);
      mi.armL.elbow.rotation.set(-0.77, 0, -0.16);
      mi.armR.elbow.rotation.set(duck ? -1.83 : -1.13, 0, 0.19);
    }
    mi.legL.rotation.x = 0.26;
    mi.legR.rotation.x = -0.26;
    ride.position.y = -0.316;
    ride.rotation.z = steer * 0.32;
    exhaust.scale.z = 1 + 0.14 * Math.sin(t * 37);
    // Draw the oldest wisps last. They spread out and fade as they approach the camera.
    const flow = t * 13;
    for (let i = 0; i < smoke.count; i++) {
      const u = (i + flow % 1) / smoke.count;
      const seed = Math.floor(flow) - i;
      const side = Math.sin(seed * 2.4);
      const size = (0.36 + u * 1.52) * (1 + 0.19 * Math.cos(seed * 4));
      roll.set(posing ? 0 : -0.82, -mi.root.rotation.y, side * (0.3 + u), 'YXZ');
      puff.makeRotationFromEuler(roll).scale(puffScale.set(size, size, size));
      puff.setPosition(side * u * 0.68, u * (0.17 * Math.sin(seed * 7) + u * 0.75), -1.96 - u * 3.4);
      tint.setXYZW(i, 1, 1 - u * 0.35, 1, Math.min(1, u * 14) * (1 - u * u) ** 2);
      smoke.setMatrixAt(i, puff);
    }
    tint.needsUpdate = true;
    smoke.instanceMatrix.needsUpdate = true;
    miShadow.visible = !posing;
    place(miShadow, p.x, 0.03, z);
    passing.forEach((g, i) => {
      const depth = z + 24 - ((i * 16 - z + 24) % 224);
      place(g, (i % 2 ? 1 : -1) * (12 + 2 * Math.cos(i)), Math.sin(i * 11) * 2, depth);
    });
    feathers.forEach((o, i) => {
      o.visible = !r.feathers.includes(level.pads[i]);
      o.rotation.y = Math.sin(t * 3) * 0.65;
    });
    slots.forEach(({ flowers, blocks }, i) => {
      const row = r.rows[r.row + i];
      flowers.forEach((o, j) => {
        o.visible = !posing && !!row && (i > 0 || j >= r.flower) && !(j === 1 && row.feather);
        if (!o.visible) return;
        const height = row.action === 'cake' ? [1.86, 3.18, 1.86][j] : row.action === 'bow' ? 0.85 : 1.26;
        place(o, row.lane * level.spacing, height + 0.1 * Math.sin(t * 5 + j), row.z + 8 - j * 8);
        o.rotation.z = t * 0.82 + j;
      });
      blocks.forEach((set, j) => {
        for (const kind in set) {
          const o = set[kind];
          o.visible = !posing && row?.blocks[j] === kind && z > row.z - 1.28;
          if (o.visible) place(o, (j - 1) * level.spacing, 0, row.z);
        }
      });
    });
  };
}
