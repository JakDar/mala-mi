function buildOutdoors(T, scene, level, kit) {
  const {
    mat,
    texture,
    group,
    mesh,
    oval,
    drum,
    flat,
    box,
    ring,
    shadow,
    glow,
    batch,
    feather,
    buildMi,
    gold,
    ivory,
    wood,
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
  const feathers = level.pads.map((a) => feather(a, a.y));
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
    if (!forest && !flying && Math.abs(i) < 2) continue;
    const h = 14 + 9 * Math.sin(i * 2);
    mesh(hills, cone, mountain, i * 14, -6, -63 - Math.abs(i % 4) * 4, 19, h * 2, 16);
    if (!forest) mesh(hills, cone, ivory, i * 14, h * 0.78 - 5.8, -63 - Math.abs(i % 4) * 4, 4.35, h * 0.45, 3.8);
  }
  batch(hills);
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
  const puffAt = (parent, ...args) => mesh(parent, puff, cloudMat, ...args);
  const bank = group(scene);
  for (let i = 0; i < (forest ? 75 : 33); i++) {
    if (forest) oval(bank, lamp, Math.random() * 160 - 80, Math.random() * 56 + 6, -65, 0.045 + Math.random() * 0.11);
    else {
      const x = Math.random() * 180 - 90,
        y = 4 + Math.random() * 24,
        z = -50 - Math.random() * 30;
      for (let j = 0; j < 3; j++) puffAt(bank, x + j * 3, y, z, 4, j === 1 ? 2.45 : 1.55, 3.2);
    }
  }
  batch(bank);

  // A jointed fir silhouette with three differently shaded tiers.
  const firColors = [0x196259, 0x228260, 0x67af67].map((c) => mat(c));
  function pine(parent, x, y, z, h) {
    drum(parent, wood, x, y + h * 0.24, z, h * 0.045, h * 0.48);
    firColors.forEach((m, j) =>
      mesh(parent, cone, m, x, y + h * (0.37 + j * 0.205), z, h * (0.26 - j * 0.04), h * 0.53, h * (0.26 - j * 0.04))
    );
  }
  const banks = [];
  if (!forest) {
    const count = flying ? 14 : 6;
    for (let i = 0; i < count; i++) {
      const section = group(scene, 0, 0, -i * (flying ? 60 : 43));
      banks.push(section);
      for (const s of [-1, 1]) {
        for (let j = 0; j < 11; j++) {
          const x = s * ((flying ? 24 : 19) + Math.sin(i * 11 + j) * 4),
            z = -j * (flying ? 5.5 : 4);
          const base = flying ? -10 : -1.6;
          oval(section, mountain, x, base, z, 6, 5.1, 7.8);
          oval(section, green, x, base + 2, z, 6.3, 3.7, 7.9);
          pine(section, x, base + 4, z, Math.random() * 8 + 5);
          if (flying) {
            if (j % 2 === 0)
              for (let k = 0; k < 3; k++)
                puffAt(section, x + s * (k * 3 - 10), Math.sin(j) * 4.5 - 2, z, 5, k === 2 ? 3 : 2, 5);
          } else {
            oval(section, leaf, x - s * 3, base + 4, z, 1.35, 1.32, 1.62);
            oval(section, pink, x - s * 3, base + 4.9, z, 0.92, 0.78, 1.37);
            oval(section, ivory, x - s * 4, 0.08, z, 3.85, 0.13, 4.4);
            oval(section, mountain, x - s * 4, 0.11, z, 3.35, 1, 4.1);
          }
        }
      }
      batch(section);
    }
  }
  let water;
  if (!forest && !flying) {
    water = texture(512, 512, (g, w, h) => {
      g.fillStyle = '#148ba5';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 450; j++) {
        const x = Math.random() * w,
          y = Math.random() * h;
        g.fillStyle = ['#ffffff50', '#64eeff40', '#28598148', '#a3fff555'][j % 4];
        g.beginPath();
        g.ellipse(x, y, Math.random() * 23 + 3, Math.random() * 2.5 + 0.7, 0, 0, tau);
        g.fill();
      }
    });
    water.repeat.set(6, 16);
    flat(scene, mat(0xffffff, 0.85, { map: water }), 0, 0, -96, 120, 280);
  } else if (flying) {
    const mist = group(scene);
    for (let j = 0; j < 54; j++) {
      puffAt(mist, Math.random() * 100 - 50, -12 + Math.sin(j) * 2, Math.random() * 95 - 78, 15, 4, 14);
    }
    batch(mist);
    banks.push(mist);
  }

  const enemies = [],
    jets = [],
    gates = [],
    rafts = [];
  let bubble, blaster, tower, beacon, woodland, splats, dye;
  const aimLight = lit(0xffcc34);
  const focusRing = ring(scene, lit(0xfffaba), 0, 0, 0, 1, 0.022);
  focusRing.visible = !forest;
  if (!flying) focusRing.rotation.x = Math.PI / 2;
  const footprint = ring(scene, lit(0xffffcc), 0, 0, 0, 0.37, 0.036);
  footprint.rotation.x = Math.PI / 2;
  if (forest) {
    woodland = buildWoodland(T, scene, level, kit);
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
    dye = new T.MeshBasicMaterial({
      map: blot,
      alphaTest: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    splats = party.wardrobe.map((gown) => {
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
    for (let i = 0; i < level.total + 3; i++) {
      const g = group(scene),
        body = group(g);
      mesh(body, hatBodyGeo, ghost, 0, 0, 0);
      for (const s of [-1, 1]) {
        const eye = mesh(body, hatEyeGeo, gaze, s * 0.059, 1.19, 0.133, 1, 1.16, 0.3);
        eye.rotation.set(-0.09, s * 0.4, 0, 'YXZ');
      }
      batch(body);
      const hands = [-1, 1].map((s) => {
        const hand = group(body, s * 0.132, 0.84, 0);
        const carrying = s < 0;
        for (let j = -2; j <= 2; j++) {
          const length = (carrying ? 0.91 : 0.68) - Math.abs(j) * 0.04;
          const finger = mesh(hand, hatFingerGeo, ghost, 0, j * 0.009, 0, 1.05, length, 1.05);
          const grip = carrying ? (j === 0 ? 1.03 : 0.4) : 0;
          finger.rotation.set(0, grip, s * (-Math.PI / 2 + j * (carrying ? 0.3 : 0.52)), 'YXZ');
        }
        batch(hand);
        return hand;
      });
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
    blaster = group(mi.body, 0.52, 0.86, 0.27);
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
  } else if (flying) {
    // Rim-only iridescence keeps the player and the next hoop visible through the bubble.
    const film = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 n;
        void main(){ n=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 n;
        void main(){
          vec3 a=normalize(n);
          float rim=pow(1.-abs(a.z),2.);
          vec3 c=.74+.25*cos(a.y*6.+a.x*2.+rim*4.+vec3(.2,2.,4.));
          float glint=smoothstep(.979,.997,dot(a,normalize(vec3(-.48,.68,.52))));
          gl_FragColor=vec4(mix(c,vec3(1.),glint),.035+.89*rim+.8*glint);
        }`,
    });
    bubble = group(scene);
    mesh(bubble, new T.SphereGeometry(1.33, 36, 22), film, 0, 0, 0);
    for (const [x, y, z, rx, ry] of [
      [-0.78, 0.93, 0.55, 0.235, 0.071],
      [-1.03, 0.59, 0.63, 0.084, 0.093],
      [0.87, -0.86, 0.52, 0.34, 0.044],
    ]) {
      oval(bubble, snow, x, y, z, rx, ry, 0.035).rotation.z = 0.73;
    }
    const hoop = new T.TorusGeometry(3.43, 0.178, 8, 56);
    const inlay = new T.TorusGeometry(3.39, 0.039, 5, 56);
    level.gates.forEach((a, i) => {
      const g = group(scene, a.x, a.y, a.z);
      mesh(g, hoop, gold, 0, 0, 0);
      mesh(g, inlay, lamp, 0, 0, 0.18);
      for (let j = 0; j < 12; j++) {
        const spot = group(g, Math.sin((j * tau) / 12) * 3.44, Math.cos((j * tau) / 12) * 3.44, 0.14);
        spot.rotation.z = (-j * tau) / 12;
        oval(spot, green, -0.25, 0, 0, 0.34, 0.13, 0.106).rotation.z = -0.42;
        for (let k = 0; k < 5; k++)
          oval(
            spot,
            j % 3 ? ivory : pink,
            0.145 * Math.cos((k * tau) / 5),
            0.145 * Math.sin((k * tau) / 5),
            0.075,
            0.136,
            0.14,
            0.123
          );
        oval(spot, ruby, 0, 0, 0.14, 0.12);
      }
      for (const s of [-1, 1]) {
        box(g, ruby, s * 0.34, -3.96, 0.14, 0.28, 1.38, 0.096).rotation.z = s * 0.33;
        oval(g, ruby, s * 0.34, -3.42, 0.3, 0.43, 0.28, 0.18).rotation.z = s * 0.27;
      }
      if (i === level.total - 1) {
        // A trailing lace veil at the finish.
        for (let j = -4; j <= 4; j++)
          oval(g, ivory, j * 0.25, 1.2, 0.03, 0.19, 1.7 - Math.abs(j) * 0.2, 0.13).rotation.z = j * 0.071;
        oval(g, pink, 0, 2.74, 0.22, 0.71, 0.3, 0.23);
      }
      batch(g);
      gates.push(g);
    });
  } else {
    const bark = mat(0xb56339),
      oak = mat(0xe69d55),
      lime = mat(0xb9db51);
    level.rafts.forEach((a, i) => {
      const g = group(scene, a.x, a.y, a.z),
        radius = a.radius;
      if (a.moving) {
        drum(g, green, 0, -0.19, 0, radius, 0.36);
        ring(g, lime, 0, -0.035, 0, radius - 0.05, 0.076).rotation.x = Math.PI / 2;
        drum(g, leaf, 0, -0.04, 0, radius - 0.12, 0.08);
        for (let j = 0; j < 10; j++) {
          const vein = group(g);
          vein.rotation.y = (j * tau) / 10;
          oval(vein, lime, 0, 0.006, 1, 0.038, 0.02, 1.12);
          oval(vein, green, 0, -0.13, 2.08, 0.64, 0.21, 0.33);
        }
        const lily = group(g, Math.sign(a.x) * 1.84, 0.04, 0);
        lily.scale.setScalar(1.34);
        for (let j = 0; j < 8; j++) {
          const petal = group(lily);
          petal.rotation.y = (j * tau) / 8;
          oval(petal, j % 2 ? ivory : pink, 0, 0.16, 0.28, 0.17, 0.13, 0.37).rotation.x = -0.36;
        }
        oval(lily, honey, 0, 0.27, 0, 0.19);
      } else {
        drum(g, wood, 0, -0.31, 0, radius, 0.44);
        for (let j = -5; j <= 5; j++) {
          const x = (j * radius) / 5.65,
            length = Math.sqrt(radius * radius - x * x) * 2;
          box(g, j % 2 ? oak : honey, x, -0.132, 0, radius / 5.86, 0.254, length);
          for (const s of [-1, 1]) drum(g, bark, x, 0, s * (length / 2 - 0.23), 0.061, 0.012);
        }
        for (const y of [-0.16, -0.37]) ring(g, ivory, 0, y, 0, radius, 0.067).rotation.x = Math.PI / 2;
        if (a.flag) {
          const pole = group(g, -1.95, 0, -2.32);
          drum(pole, wood, 0, 1.54, 0, 0.083, 3.08);
          oval(pole, gold, 0, 3.14, 0, 0.146);
          box(pole, ruby, 0.6, 2.66, 0, 1.21, 0.72, 0.07);
          oval(pole, snow, 0.6, 2.65, 0.04, 0.16, 0.16, 0.02);
          glow(pole, 0, 3.15, 0, 2);
        }
      }
      batch(g);
      rafts.push(g);
    });
    tower = group(scene);
    oval(tower, mountain, 0, 0, 0, 8, 3, 6);
    for (let i = 0; i < 6; i++) drum(tower, i % 2 ? ruby : ivory, 0, 3.3 + i * 1.92, 0, 2.4 - i * 0.19, 1.95);
    drum(tower, teal, 0, 14.15, 0, 2.16, 0.41);
    drum(tower, lamp, 0, 15.2, 0, 1.51, 1.8);
    for (let i = 0; i < 8; i++)
      drum(tower, teal, 1.5 * Math.sin((i * tau) / 8), 15.23, 1.5 * Math.cos((i * tau) / 8), 0.085, 1.82);
    mesh(tower, cone, ruby, 0, 17.14, 0, 2.15, 2.55, 2.15);
    glow(tower, 0, 15.31, 1.5, 13);
    batch(tower);
    beacon = oval(tower, lit(0xffffa7), 0, 15.2, 1.4, 0.72);
    beacon.material.fog = false;
  }
  function update(r, t, posing) {
    const p = r.player;
    const z = posing ? level.start.z : p.z;
    sky.position.z = hills.position.z = bank.position.z = z;
    footprint.visible = !!tower && !posing && !p.grounded;
    footprint.position.set(p.x, p.floor + 0.08, p.z);
    if (tower) {
      // Compress the far distance so the beacon remains on the horizon beyond the fog.
      const end = level.rafts.at(-1).z - 9;
      tower.position.z = Math.max(end, z - 72);
      tower.scale.setScalar(clamp(72 / (z - end), 0.58, 1));
      beacon.scale.setScalar(1.05 + 0.6 * Math.sin(t * 4));
      const target = nextRaft(r);
      focusRing.position.set(target.x, target.y + 0.05, target.z);
      focusRing.scale.setScalar(target.radius - 0.11);
      focusRing.visible = !posing;
    }
    if (water) water.offset.set(t * 0.014, t * 0.032);
    if (flying) banks.at(-1).position.z = z;
    banks.forEach((g) => (g.visible = Math.abs(g.position.z - z) < 100));
    feathers.forEach((o, i) => {
      const a = level.pads[i];
      o.visible = !r.feathers.includes(a) && Math.abs(a.z - z) < 64;
      o.position.y = a.y + Math.sin(t * 3 + i) * 0.14;
      o.rotation.y = Math.sin(t * 3) * 0.89;
    });
    if (bubble) {
      bubble.position.copy(mi.root.position);
      bubble.position.y += 0.86;
      gates.forEach((g, i) => {
        g.visible = (posing ? i === 0 : i >= r.gate) && z - g.position.z < 90;
        g.scale.setScalar(i === r.gate || posing ? 1 : 0.86);
      });
      focusRing.visible = !posing;
      if (focusRing.visible) {
        focusRing.position.copy(gates[r.gate].position);
        focusRing.scale.setScalar(3.1 + Math.sin(t * 5) * 0.064);
      }
    }
    rafts.forEach((g, i) => {
      g.position.x = r.rafts[i].x;
      g.visible = Math.abs(g.position.z - z) < 68;
    });
    if (blaster) {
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
      blaster.position.z = 0.27 - r.fire * 0.42;
      blaster.rotation.y = posing ? 0.34 : 0;
      blaster.scale.setScalar(posing ? 1.18 : 1.37);
    }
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
