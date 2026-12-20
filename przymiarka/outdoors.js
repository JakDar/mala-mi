function islandCarriers(T, kit) {
  const { mat, texture, mesh, group, batch } = kit;
  const tau = Math.PI * 2;
  // Reshape only the island's copy of the Mi Tower mesh. Keep its full height.
  const { hatBodyGeo, hatFingerGeo, hatEyeGeo } = hatifnatParts(T);
  const stalk = hatBodyGeo.attributes.position;
  for (let i = 0; i < stalk.count; i++) {
    const y = stalk.getY(i);
    const base = Math.max(0, 1 - y / 0.7);
    const width = 0.81 - 0.085 * base;
    // Round the cap above the last straight ring and soften the scalloped hem.
    const height = y > 1.1 ? 1.4 - (1.4 - y) * 0.56 : y * (y < 0.03 ? 0.5 : 1.12);
    stalk.setXYZ(i, stalk.getX(i) * width - 0.05 * base ** 2, height, stalk.getZ(i) * width);
  }
  hatBodyGeo.rotateY(Math.PI); // Keep the lathe seam away from the face.
  hatBodyGeo.computeVertexNormals();
  const ghost = mat(0xe9f9ff, 0.64, { emissive: 0x527594, emissiveIntensity: 0.45 });
  // Project the ink, sclera and pupil onto each eye, sharing one draw for the pair.
  const eyeMap = texture(128, 128, (g) => {
    g.fillStyle = '#493542';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#f2fbff';
    g.beginPath();
    g.arc(64, 64, 55, 0, tau);
    g.fill();
    g.fillStyle = '#852736';
    g.beginPath();
    g.arc(64, 50, 18, 0, tau);
    g.fill();
  });
  const gaze = new T.MeshBasicMaterial({ map: eyeMap });
  const { position, uv } = hatEyeGeo.attributes;
  const diameter = 2 * hatEyeGeo.parameters.radius;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / diameter, 0.5 + position.getY(i) / diameter);
  return (g, hasCargo = false) => {
    const body = group(g);
    mesh(body, hatBodyGeo, ghost, 0, 0, 0);
    for (const s of [-1, 1]) {
      const eye = mesh(body, hatEyeGeo, gaze, s * 0.059, 1.19, 0.133, 1, 1.16, 0.3);
      eye.rotation.set(-0.09, s * 0.4, 0, 'YXZ');
    }
    batch(body);
    const hands = [-1, 1].map((s) => {
      const hand = group(body, s * 0.132, 0.84, 0);
      const carrying = hasCargo && s < 0;
      for (let j = -2; j <= 2; j++) {
        const length = (carrying ? 0.91 : 0.68) - Math.abs(j) * 0.04;
        const finger = mesh(hand, hatFingerGeo, ghost, 0, j * 0.009, 0, 1.05, length, 1.05);
        const grip = carrying ? (j === 0 ? 1.03 : 0.4) : 0;
        finger.rotation.set(0, grip, s * (-Math.PI / 2 + j * (carrying ? 0.3 : 0.52)), 'YXZ');
      }
      batch(hand);
      return hand;
    });
    return { body, hands };
  };
}

function buildOutdoors(T, scene, level, kit) {
  const {
    mat,
    texture,
    group,
    mesh,
    oval,
    drum,
    box,
    ring,
    shadow,
    batch,
    feather,
    buildMi,
    ivory,
    pink,
    teal,
    green,
  } = kit;
  const tau = Math.PI * 2;
  const forest = level.mode === 'spray',
    flying = level.mode === 'flight';
  const blue = mat(0x2981aa),
    ruby = mat(0xe42c4a),
    leaf = mat(0x7bbf58),
    honey = mat(0xffbe5b);
  const lit = (color) => new T.MeshBasicMaterial({ color });
  const aqua = lit(0x7affff),
    lamp = lit(0xffec94),
    snow = lit(0xfff9f2);
  const cone = new T.ConeGeometry(1, 1, 9);
  const party = forest ? kit.bridalParty() : null;
  const mi = party?.mi || buildMi();
  if (!forest) scene.add(mi.root);
  const miShadow = party?.miShadow || shadow(scene, 2.4);
  miShadow.visible = !flying;

  // The sky and sun follow the camera, with cloud banks at several real depths.
  const sky = group(scene);
  const dome = new T.SphereGeometry(110, 32, 28);
  const gradient = [];
  const horizon = new T.Color(level.fog),
    zenith = new T.Color(forest ? 0x2a719b : flying ? 0x6883e9 : 0x39a0db);
  for (let i = 0; i < dome.attributes.position.count; i++) {
    const t = dome.attributes.position.getY(i) / 110;
    const c = horizon.clone().lerp(zenith, clamp((t + 0.03) * 1.95, 0, 1));
    gradient.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new T.Float32BufferAttribute(gradient, 3));
  mesh(sky, dome, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }), 0, 0, 0);
  const sun = lit(0xfff2b1);
  sun.fog = false;
  mesh(sky, new T.CircleGeometry(forest ? 7 : 11, 48), sun, forest ? -27 : 23, forest ? 18 : 12, -88);
  const hills = group(scene);
  const mountain = mat(forest ? 0x496b7c : flying ? 0x9664a9 : 0x357293);
  for (let i = -6; i <= 6; i++) {
    if (!forest && Math.abs(i) < 2) continue;
    const h = 14 + 9 * Math.sin(i * 2);
    mesh(hills, cone, mountain, i * 14, -6, -63 - Math.abs(i % 4) * 4, 19, h * 2, 16);
    if (!forest) mesh(hills, cone, ivory, i * 14, h * 0.78 - 5.8, -63 - Math.abs(i % 4) * 4, 4.35, h * 0.45, 3.8);
  }
  batch(hills);
  const bank = group(scene);
  if (forest) {
    for (let i = 0; i < 75; i++)
      oval(bank, lamp, Math.random() * 160 - 80, Math.random() * 56 + 6, -65, 0.045 + Math.random() * 0.11);
  } else if (!flying) {
    const puff = new T.SphereGeometry(1, 14, 9);
    const cloudMat = new T.MeshBasicMaterial({ vertexColors: true });
    const shades = [];
    for (let i = 0; i < puff.attributes.position.count; i++) {
      const c = new T.Color(0xc0bfe9).lerp(
        new T.Color(0xfffcf8),
        clamp(0.65 + puff.attributes.position.getY(i) * 0.78, 0, 1)
      );
      shades.push(c.r, c.g, c.b);
    }
    puff.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
    for (let i = 0; i < 33; i++) {
      const x = Math.random() * 180 - 90,
        y = 4 + Math.random() * 24,
        z = -50 - Math.random() * 30;
      for (let j = 0; j < 3; j++) mesh(bank, puff, cloudMat, x + j * 3, y, z, 4, j === 1 ? 2.45 : 1.55, 3.2);
    }
  }
  if (!flying) batch(bank);

  if (!forest) {
    const stage = flying
      ? buildRibbonRun(T, scene, level, kit, mi, miShadow, bank)
      : buildIslandRun(T, scene, level, kit, mi, miShadow);
    return {
      mi,
      miShadow,
      update(r, t, posing) {
        const p = posing ? level.start : r.player;
        sky.position.set(p.x, p.y, p.z);
        hills.position.set(p.x, p.y - 4, p.z);
        bank.position.set(p.x, p.y, p.z);
        stage(r, t, posing);
      },
    };
  }

  const feathers = level.pads.map((a) => feather(a, a.y));
  const enemies = [],
    jets = [];
  const aimLight = lit(0xffcc34);
  const woodland = buildWoodland(T, scene, level, kit);
  party.props.push(woodland.mirror);
  const blot = texture(256, 256, (g, w, h) => {
    g.fillStyle = '#fff';
    for (let j = 0; j < 4; j++) {
      const x = 32 + 64 * j,
        y = 75 + 40 * Math.sin(j * 4);
      for (let i = 0; i < 30; i++) {
        const a = (i * tau) / 30,
          r = i % 3 ? 16 + Math.sin(j + i * 2) * 4 : 31;
        g.beginPath();
        g.ellipse(x + Math.sin(a) * r, y + Math.cos(a) * r * 1.6, i % 3 ? 10 : 4, i % 3 ? 21 : 8, a, 0, tau);
        g.fill();
      }
    }
  });
  const dye = new T.MeshBasicMaterial({
    map: blot,
    alphaTest: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const splats = party.wardrobe.map((gown) => {
    const spots = group(mi.body);
    gown.traverse((o) => {
      if (o.geometry?.type === 'LatheGeometry') mesh(spots, o.geometry, dye, 0, 0, 0, 1.008, 1, 1.008);
    });
    return spots;
  });

  const ink = stains.map((a) => mat(a.color));
  const bottle = mat(0x392340);
  const items = stains.map((_, i) => {
    const g = new T.Group();
    const juice = ink[i];
    if (i === 0) {
      oval(g, juice, 0, 0, 0, 0.255, 0.24, 0.26);
      mesh(g, cone, juice, 0, -0.22, 0, 0.14, 0.27, 0.14).rotation.x = Math.PI;
      for (const s of [-1, 0, 1])
        oval(g, s === 0 ? green : leaf, s * 0.1, 0.335, 0, 0.08, 0.2, 0.073).rotation.z = -s * 0.69;
    } else if (i === 1) {
      drum(g, bottle, 0, 0, 0, 0.161, 0.51);
      oval(g, bottle, 0, 0.22, 0, 0.16, 0.15, 0.16);
      drum(g, bottle, 0, 0.4, 0, 0.073, 0.29);
      drum(g, juice, 0, 0.52, 0, 0.087, 0.14);
      drum(g, ivory, 0, 0.03, 0, 0.164, 0.265);
      oval(g, juice, 0, 0.03, 0.159, 0.083, 0.089, 0.014);
    } else {
      drum(g, juice, 0, 0, 0, 0.211, 0.34);
      drum(g, ivory, 0, 0.17, 0, 0.226, 0.073);
      drum(g, pink, 0, -0.14, 0, 0.218, 0.058);
      for (let j = 0; j < 8; j++)
        oval(
          g,
          j % 2 ? juice : bottle,
          Math.sin(j * 2.4) * 0.13,
          0.2 + 0.07 * Math.sin(j),
          Math.cos(j * 2.4) * 0.13,
          0.088
        );
      oval(g, leaf, 0.02, 0.325, 0, 0.134, 0.062, 0.08).rotation.z = 0.56;
    }
    batch(g);
    return g;
  });
  const carrier = islandCarriers(T, kit);
  for (let i = 0; i < level.total + 3; i++) {
    const g = group(scene);
    const { body, hands } = carrier(g, true);
    const halo = ring(g, aqua, 0, 0.03, 0, 0.46, 0.025);
    halo.rotation.x = Math.PI / 2;
    const spark = group(g, 0, 1.49, 0);
    for (let j = 0; j < 3; j++)
      box(spark, lamp, 0, j * 0.105, 0, 0.057, 0.185, 0.054).rotation.z = j === 1 ? -1.35 : 0.54;
    batch(spark);
    const cargo = items.map((item) => {
      const o = item.clone();
      hands[0].add(o);
      o.position.set(-0.232, -0.015, 0.143);
      o.rotation.z = 0.18;
      o.scale.setScalar(0.7);
      return o;
    });
    shadow(g, 1.5);
    enemies.push({ g, body, hands, spark, halo, cargo });
  }
  const blaster = group(mi.body, 0.52, 0.86, 0.27);
  blaster.scale.setScalar(1.37);
  const barrel = group(blaster);
  barrel.rotation.x = Math.PI / 2;
  drum(barrel, blue, 0, 0.05, 0, 0.128, 0.48);
  drum(barrel, honey, 0, 0.34, 0, 0.091, 0.38);
  drum(barrel, ruby, 0, 0.54, 0, 0.115, 0.09);
  drum(barrel, teal, 0, 0.59, 0, 0.07, 0.015);
  oval(blaster, aqua, 0, 0.18, -0.045, 0.154, 0.139, 0.24);
  drum(blaster, honey, 0, 0.32, -0.1, 0.081, 0.065);
  oval(blaster, snow, 0.113, 0.244, -0.1, 0.038, 0.03, 0.095);
  box(blaster, ruby, 0, -0.145, -0.097, 0.105, 0.28, 0.13).rotation.x = 0.26;
  batch(blaster);
  party.props.push(blaster);
  for (let i = 0; i < 7; i++) {
    const g = group(scene);
    oval(g, aqua, 0, 0, 0, 0.177, 0.177, 0.59);
    oval(g, snow, 0, 0.07, 0, 0.07, 0.1, 0.24);
    oval(g, aqua, 0, 0, -0.81, 0.107, 0.107, 0.2);
    batch(g);
    jets.push(g);
  }
  function update(r, t, posing) {
    const p = r.player;
    const z = posing ? level.start.z : p.z;
    sky.position.z = hills.position.z = bank.position.z = z;
    feathers.forEach((o, i) => {
      const a = level.pads[i];
      o.visible = !r.feathers.includes(a) && Math.abs(a.z - z) < 64;
      o.position.y = a.y + Math.sin(t * 3 + i) * 0.14;
      o.rotation.y = Math.sin(t * 3) * 0.89;
    });
    woodland.update(r, t);
    party.stands.forEach(({ g, dress }, i) => {
      const d = r.dresses[i];
      g.visible = d !== r.worn && d !== r.stain?.dress && !r.photos.includes(d);
      dress.rotation.y = t * 0.65 + i;
      splats[i].visible = !posing && r.stain?.dress === d;
      splats[i].rotation.z = party.wardrobe[i].rotation.z;
    });
    if (r.stain) dye.color.set(r.stain.cargo.color);
    party.mama.g.visible = party.mamaShadow.visible = !posing;
    mi.armR.rotation.set(-1.17, 0, 1.12);
    mi.armR.elbow.rotation.set(0, 0, 0);
    mi.armR.wrist.rotation.set(0, 0, 0);
    blaster.position.z = 0.27 - r.fire * 0.42;
    blaster.rotation.y = posing ? 0.34 : 0;
    blaster.scale.setScalar(posing ? 1.18 : 1.37);
    enemies.forEach(({ g, body, hands, spark, halo, cargo }, i) => {
      const a = r.enemies[i];
      g.visible = !!a && !posing;
      if (!a) return;
      cargo.forEach((o, j) => (o.visible = a.cargo === stains[j]));
      g.position.set(a.x, 0, a.z);
      g.rotation.y = Math.PI - bearing(a, p);
      g.scale.setScalar(a.size);
      const sway = Math.sin(t * 5 + a.phase);
      body.position.y = 0.07 + 0.044 * sway;
      body.rotation.z = 0.095 * sway;
      hands[0].rotation.z = -0.07 * sway;
      hands[1].rotation.z = 0.14 * sway;
      body.scale.y = a.stun ? 0.6 : posing ? 1 : clamp(1.2 - a.delay, 0.03, 1);
      halo.material = a === r.aim ? aimLight : aqua;
      halo.scale.setScalar(
        a === r.aim ? 1.32 + 0.17 * Math.sin(t * 12) : a.delay > 0 ? 1 + 0.16 * Math.sin(t * 12) : 0.84
      );
      spark.visible = a.hp > 1 && (a.delay <= 0 || posing);
      spark.rotation.y = t * 3;
    });
    jets.forEach((g, i) => {
      const b = r.shots[i];
      g.visible = !!b && !posing;
      if (b) {
        g.position.set(b.x, b.y, b.z);
        g.rotation.y = Math.atan2(b.vx, b.vz);
      }
    });
  }
  return { ...party, mi, miShadow, update };
}
