function buildSalon(T, scene) {
  const tau = Math.PI * 2;
  const mat = (color, roughness = 0.65, options = {}) => new T.MeshStandardMaterial({ color, roughness, ...options });
  const texture = (w, h, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const gold = mat(0xffbf55, 0.3, { metalness: 0.34 }),
    ivory = mat(0xfff0cc),
    wood = mat(0x74353a);
  const rose = mat(0xcd3659),
    pink = mat(0xff9b9d),
    teal = mat(0x17777b),
    green = mat(0x3e875d);
  const light = new T.MeshBasicMaterial({ color: 0xfffbdc });
  const { buildMi, buildMamma, buildMoomin, buildSnufkin, ball } = createCharacters(T, texture, mat, ivory);
  function put(parent, obj, x, y, z) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  const group = (parent, x = 0, y = 0, z = 0) => put(parent, new T.Group(), x, y, z);
  const cube = new T.BoxGeometry(),
    globe = new T.SphereGeometry(1, 8, 6),
    disc = new T.CylinderGeometry(1, 1, 1, 28);
  function mesh(parent, g, m, x, y, z, w = 1, h = 1, d = 1) {
    const obj = put(parent, new T.Mesh(g, m), x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  const box = (p, m, ...a) => mesh(p, cube, m, ...a);
  const oval = (p, m, x, y, z, w, h = w, d = w) => mesh(p, globe, m, x, y, z, w, h, d);
  const drum = (p, m, x, y, z, w, h) => mesh(p, disc, m, x, y, z, w, h, w);
  const ring = (p, m, x, y, z, r, t) => mesh(p, new T.TorusGeometry(r, t, 6, 48), m, x, y, z);
  const flat = (p, m, x, y, z, w, d) => {
    const a = mesh(p, new T.PlaneGeometry(w, d), m, x, y, z);
    a.rotation.x = -Math.PI / 2;
    return a;
  };
  const fixed = group(scene);
  const soft = texture(128, 128, (g) => {
    const f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, '#fff');
    f.addColorStop(0.4, '#ffffff90');
    f.addColorStop(1, '#ffffff00');
    g.fillStyle = f;
    g.fillRect(0, 0, 128, 128);
  });
  const shade = new T.MeshBasicMaterial({
    map: soft,
    color: 0x401020,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  function shadow(p, size) {
    return flat(p, shade, 0, 0.055, 0, size, size);
  }
  const glowMat = new T.SpriteMaterial({
    map: soft,
    transparent: true,
    color: 0xffce73,
    blending: T.AdditiveBlending,
    opacity: 0.27,
    depthWrite: false,
  });
  function glow(p, x, y, z, size) {
    put(p, new T.Sprite(glowMat), x, y, z).scale.setScalar(size);
  }

  // Wooden parquet, flocked wallpaper and a woven runner.
  const floor = texture(1024, 1024, (g) => {
    g.fillStyle = '#774036';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        g.save();
        g.translate(i * 128 + 64, j * 128 + 64);
        if ((i + j) % 2) g.rotate(Math.PI / 2);
        for (let k = -64; k < 64; k += 32) {
          g.fillStyle = ['#ce8554', '#db925e', '#be7149', '#e39b69', '#cb8156'][Math.floor(Math.random() * 5)];
          g.fillRect(-63, k + 1, 127, 31);
          for (let l = 0; l < 24; l++) {
            g.fillStyle = Math.random() < 0.5 ? '#ffdc961f' : '#752e1a18';
            g.fillRect(-63 + Math.random() * 65, k + Math.random() * 31, 60 * Math.random(), 1);
          }
        }
        g.restore();
      }
  });
  floor.repeat.set(4, 4.8);
  flat(fixed, mat(0xffffff, 0.5, { map: floor }), 0, 0, 0, 41, 49);
  const wallPaper = texture(128, 256, (g) => {
    g.fillStyle = '#f9c5aa';
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#ffe0bf';
    g.fillRect(22, 0, 84, 256);
    for (let y = 32; y < 256; y += 64) {
      g.fillStyle = '#df8e79';
      g.beginPath();
      g.moveTo(64, y - 13);
      g.lineTo(71, y);
      g.lineTo(64, y + 13);
      g.lineTo(57, y);
      g.fill();
    }
  });
  wallPaper.repeat.set(22, 3);
  const paper = mat(0xffffff, 1, { map: wallPaper });
  const carpet = texture(512, 1024, (g, w, h) => {
    g.fillStyle = '#b42248';
    g.fillRect(0, 0, w, h);
    for (const x of [18, 42, 470, 494]) {
      g.fillStyle = '#ffcb73';
      g.fillRect(x, 0, 3, h);
    }
    for (let y = 0; y < h; y += 64)
      for (const x of [32, 480, 88, 424, 256]) {
        g.save();
        g.translate(x, y + 32);
        g.rotate(Math.PI / 4);
        g.fillStyle = x === 32 || x === 480 ? '#ffd68a' : '#d43f55';
        g.fillRect(-6, -6, 12, 12);
        g.restore();
      }
  });
  carpet.repeat.y = 6;
  const redRug = mat(0xffffff, 1, { map: carpet });
  flat(fixed, redRug, 0, 0.02, 0, 5.4, 48);
  flat(fixed, redRug, 0, 0.025, 0, 4.6, 40).rotation.z = Math.PI / 2;
  // Paint soft contact shadows and afternoon light onto one transparent floor layer.
  const lighting = texture(1280, 1536, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.scale(32, 32);
    g.shadowBlur = 14;
    g.shadowColor = '#fff6a4';
    for (let i = 0; i < 7; i++) {
      g.save();
      g.translate(-20, (i - 3) * 6.5);
      g.transform(1, 0.34, 0, 1, 0, 0);
      g.fillStyle = '#ffefa645';
      for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) g.fillRect(2 + j * 3.1, -1.7 + k * 1.83, 2.85, 1.64);
      g.restore();
    }
    g.shadowBlur = 0;
    for (const b of [...salon.walls, ...salon.booths, ...salon.friends, ...salon.mirrors]) {
      g.save();
      g.translate(b.x, b.z);
      g.scale((b.w || 1.3) + 1, (b.h || 1.3) + 1);
      const f = g.createRadialGradient(0, 0, 0.2, 0, 0, 1);
      f.addColorStop(0, '#2d06198a');
      f.addColorStop(1, '#2d061900');
      g.fillStyle = f;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
  });
  flat(fixed, new T.MeshBasicMaterial({ map: lighting, transparent: true, depthWrite: false }), 0, 0.034, 0, 40, 48);
  box(fixed, ivory, 0, 10, 0, 41, 0.25, 49);
  const sky = texture(256, 512, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#8de1ff');
    grad.addColorStop(0.6, '#fffed4');
    grad.addColorStop(1, '#9bce92');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 28; i++) {
      const x = Math.random() * 256;
      g.fillStyle = i % 2 ? '#589d95' : '#83b99b';
      g.beginPath();
      g.moveTo(x, 320 + Math.random() * 180);
      g.lineTo(x + 44, 512);
      g.lineTo(x - 44, 512);
      g.fill();
    }
  });
  const glass = new T.MeshBasicMaterial({ map: sky });
  function windowBay(wall, x) {
    const bay = group(wall, x, 0, 0);
    box(bay, ivory, 0, 4.9, 0.13, 3.8, 5.65, 0.21);
    box(bay, glass, 0, 4.9, 0.26, 3.5, 5.35, 0.04);
    box(bay, ivory, 0, 4.9, 0.35, 0.1, 5.4, 0.15);
    for (const y of [2.05, 4, 5.9, 7.7]) box(bay, ivory, 0, y, 0.35, 3.7, 0.1, 0.15);
    for (const s of [-1, 1]) {
      oval(bay, rose, 1.9 * s, 5.95, 0.5, 0.5, 2.1, 0.38).rotation.z = -s * 0.18;
      oval(bay, rose, s * 2.08, 2.97, 0.5, 0.36, 1.65, 0.35).rotation.z = s * 0.07;
      oval(bay, gold, s * 2.2, 4.2, 0.53, 0.26, 0.16, 0.29);
      oval(bay, rose, s * 0.91, 7.65, 0.67, 1.34, 0.53, 0.37).rotation.z = s * 0.18;
    }
    oval(bay, gold, 0, 7.9, 0.85, 0.25);
    for (const s of [-1, 1]) {
      box(bay, wood, s * 3.1, 4, 0, 0.22, 8, 0.35);
      oval(bay, gold, s * 3.1, 3.35, 0.4, 0.21, 0.33);
      oval(bay, light, s * 3.1, 3.96, 0.5, 0.29, 0.45);
    }
  }
  for (let i = 0; i < 4; i++) {
    const wall = group(fixed);
    wall.rotation.y = (i * Math.PI) / 2;
    wall.translateZ(i % 2 ? -20 : -24);
    const length = i % 2 ? 48 : 40;
    box(wall, paper, 0, 5, -0.15, length, 10, 0.3);
    box(wall, wood, 0, 0.92, 0, length, 1.84, 0.12);
    for (const y of [0.15, 1.7, 8.35, 9.5]) box(wall, gold, 0, y, 0.1, length, 0.13, 0.21);
    for (let x = -length / 2 + 1; x < length / 2; x += 2) box(wall, gold, x, 0.9, 0.09, 0.04, 1.52, 0.04);
    const n = i % 2 ? 7 : 6;
    for (let j = 0; j < n; j++) windowBay(wall, (j - (n - 1) / 2) * 6.5);
  }
  for (const z of [-15, 0, 15]) {
    const c = group(fixed, 0, 7, z);
    drum(c, gold, 0, 1.3, 0, 0.07, 3.5);
    ring(c, gold, 0, 0, 0, 1.55, 0.09).rotation.x = Math.PI / 2;
    oval(c, gold, 0, 0, 0, 0.5, 0.83);
    for (let j = 0; j < 10; j++) {
      const a = group(c);
      a.rotation.y = (j * tau) / 10;
      box(a, gold, 0, 0, 0.78, 0.06, 0.07, 1.54);
      oval(a, light, 0, 0.32, 1.55, 0.2, 0.34);
      oval(a, gold, 0, -0.27, 1.55, 0.085, 0.29);
    }
    glow(c, 0, 0.2, 0, 5);
  }
  const petal = new T.SphereGeometry(1, 6, 4);
  function flower(p, x, y, z, r, m) {
    const f = group(p, x, y, z);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      mesh(f, petal, m, r * 0.63 * Math.sin(a), r * 0.63 * Math.cos(a), 0, r * 0.56, r * 0.56, r * 0.43);
    }
    mesh(f, petal, gold, 0, 0, r * 0.32, r * 0.39, r * 0.39, r * 0.39);
  }
  for (const s of [-1, 1])
    for (const z of [-21, -8, 8, 21]) {
      const vase = group(fixed, s * 18.7, 0, z);
      drum(vase, wood, 0, 0.09, 0, 0.68, 0.18);
      oval(vase, teal, 0, 0.82, 0, 0.56, 0.92);
      drum(vase, gold, 0, 1.53, 0, 0.48, 0.12);
      for (let j = 0; j < 6; j++) {
        const a = group(vase);
        a.rotation.y = (j * tau) / 6;
        oval(a, green, 0, 2, 0.48, 0.24, 0.77, 0.13).rotation.x = 0.74;
        flower(a, 0, 2.54 + 0.35 * Math.sin(j * 2), 0.5, 0.28, j % 2 ? pink : rose);
      }
    }
  // Batch repeated static details by geometry and material.
  const flatColor = new T.MeshStandardMaterial({ roughness: 0.65 });
  function batch(parent) {
    const sets = new Map();
    parent.updateWorldMatrix(true, true);
    const inverse = parent.matrixWorld.clone().invert();
    parent.traverse((o) => {
      if (!o.isMesh || o.material.transparent) return;
      const tint = o.material.isMeshStandardMaterial && !o.material.map && o.material.side === T.FrontSide;
      const key = o.geometry.id + ':' + (tint ? 'color' : o.material.id);
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(o);
    });
    for (const [key, list] of sets) {
      if (list.length < 2) continue;
      const tint = key.endsWith(':color');
      const instances = new T.InstancedMesh(list[0].geometry, tint ? flatColor : list[0].material, list.length);
      list.forEach((o, j) => {
        if (tint) instances.setColorAt(j, o.material.color);
        instances.setMatrixAt(j, new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
        o.removeFromParent();
      });
      parent.add(instances);
    }
  }
  batch(fixed);
  const props = [];
  function prop(info, w, h) {
    const g = group(scene, info.x, 0, info.z);
    props.push({ g, box: { x: info.x, z: info.z, w, h } });
    return g;
  }
  for (const b of salon.walls) {
    const g = prop(b, b.w, b.h);
    box(g, wood, 0, 0.06, 0, b.w * 2, 0.12, b.h * 2);
    if (b.low) {
      box(g, wood, 0, 0.33, 0, 1.22, 0.47, 3.86);
      box(g, gold, 0, 0.58, 0, 1.31, 0.1, 4);
      box(g, rose, 0, 0.78, 0, 1.32, 0.37, 4);
      for (const s of [-1, 1]) oval(g, pink, 0, 1, s * 1.83, 0.72, 0.26, 0.26);
    } else {
      for (let i = -1; i <= 1; i++) {
        const a = group(g, i * 1.93, 0, 0);
        a.rotation.y = i === 0 ? -0.3 : 0.3;
        box(a, wood, 0, 1.68, 0, 2, 3.24, 0.14);
        box(a, gold, 0, 1.8, 0, 1.92, 2.87, 0.17);
        box(a, rose, 0, 1.8, 0, 1.82, 2.75, 0.18);
        for (const s of [-1, 1]) {
          drum(a, gold, s * 0.97, 1.7, 0, 0.055, 3.4);
          oval(a, gold, s * 0.97, 3.4, 0, 0.1);
          flower(a, 0, 1.8, s * 0.12, 0.34, pink);
        }
      }
    }
    batch(g);
  }
  const curtains = new T.CylinderGeometry(1.54, 1.64, 3.6, 64, 1, true, 1, tau - 2);
  const verts = curtains.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const k = 1 + 0.06 * Math.sin(((i % 65) * Math.PI) / 2);
    verts.setXYZ(i, verts.getX(i) * k, verts.getY(i), verts.getZ(i) * k);
  }
  curtains.computeVertexNormals();
  teal.side = T.DoubleSide;
  for (const b of salon.booths) {
    const g = prop(b, 1.6, 1.6);
    g.rotation.y = b.x > 0 ? -Math.PI / 2 : Math.PI / 2;
    mesh(g, curtains, teal, 0, 1.86, 0);
    drum(g, gold, 0, 3.66, 0, 1.7, 0.18);
    drum(g, teal, 0, 0.04, 0, 1.86, 0.04);
    for (let j = 0; j < 14; j++)
      oval(g, gold, 1.55 * Math.cos((j * tau) / 14), 3.49, 1.55 * Math.sin((j * tau) / 14), 0.16, 0.25);
    batch(g);
  }
  const glassTex = texture(256, 512, (g) => {
    const f = g.createLinearGradient(0, 0, 256, 512);
    ['#48cdec', '#bdffff', '#96dcff', '#ffffff', '#68bddf', '#c0f6ff'].forEach((v, i) => f.addColorStop(i / 5, v));
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 512);
  });
  const silver = new T.MeshBasicMaterial({ map: glassTex });
  const mirrors = salon.mirrors.map((b) => {
    const g = b.x ? prop(b, 0.36, 1.45) : prop(b, 1.45, 0.36);
    g.rotation.y = b.x ? (-Math.sign(b.x) * Math.PI) / 2 : 0;
    oval(g, silver, 0, 2.13, 0, 1.22, 1.86, 0.14);
    ring(g, gold, 0, 2.13, 0, 1.23, 0.135).scale.y = 1.5;
    for (const s of [-1, 1]) {
      drum(g, gold, s * 1.34, 1.22, 0, 0.07, 2.44);
      oval(g, wood, s * 1.34, 0.12, 0, 0.19, 0.12, 0.6);
      flower(g, 0.43 * s, 3.96, 0, 0.22, pink);
    }
    flower(g, 0, 4.11, 0, 0.32, rose);
    const halo = ring(g, light, 0, 0.07, 0, 2.12, 0.045);
    halo.rotation.x = Math.PI / 2;
    batch(g);
    return halo;
  });
  // Scalloped lace is drawn into a single map for every skirt and the veil.
  const lace = texture(512, 256, (g, w, h) => {
    g.fillStyle = '#fffcf2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d09277';
    g.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const x = 16 + i * 32;
      g.beginPath();
      g.arc(x, 215, 16, 0, Math.PI);
      g.stroke();
      g.beginPath();
      g.arc(x, 218, 4, 0, tau);
      g.stroke();
      g.beginPath();
      g.arc(x, 240, 16, 0, Math.PI);
      g.stroke();
    }
    g.fillStyle = '#db9c86';
    g.fillRect(0, 210, w, 2);
    g.fillStyle = '#fffef7';
    g.fillRect(0, 250, w, 6);
  });
  // A pleated surface of revolution with a scalloped hem, satin piping and overskirt.
  function gown(d) {
    const g = new T.Group(),
      satin = mat(d.color, 0.54, { map: lace, side: T.DoubleSide }),
      sash = mat(d.trim, 0.3);
    const flare = d.dash ? 0.62 : d.shield ? 1.04 : 0.89;
    const waist = d.dash ? 0.46 : d.bonus ? 0.8 : 0.64;
    const skirt = new T.LatheGeometry(
      [
        [d.width, 0.15],
        [d.width * 0.98, 0.22],
        [d.width * flare, 0.41],
        [d.width * waist, 0.6],
        [0.21, 0.74],
        [0.18, 0.86],
        [0.16, 0.96],
      ].map((a) => new T.Vector2(...a)),
      96
    );
    const pos = skirt.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getX(i), pos.getZ(i)),
        t = 1 - pos.getY(i);
      const k = 1 + 0.085 * t * Math.cos(a * 16);
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) + 0.026 * t * Math.cos(a * 8), pos.getZ(i) * k);
    }
    skirt.computeVertexNormals();
    mesh(g, skirt, satin, 0, 0, 0);
    drum(g, sash, 0, 0.755, 0, 0.216, 0.102);

    g.userData.satin = satin;
    for (const s of [-1, 1]) {
      oval(g, satin, s * 0.175, 0.86, 0, 0.087, 0.09, 0.105);
      oval(g, sash, s * 0.116, 0.76, -0.22, 0.128, 0.077, 0.055).rotation.z = s * 0.31;
      oval(g, sash, s * 0.117, 0.56, -0.39, 0.043, 0.272, 0.035).rotation.set(0.68, 0, s * 0.29);
    }
    oval(g, gold, 0, 0.76, -0.265, 0.046);
    if (d.cooldown || d.quiet) {
      for (const y of [0.29, 0.46]) {
        const radius = d.width * (y < 0.4 ? 0.98 : 0.87);
        const tier = new T.CylinderGeometry(radius * 0.81, radius * 1.04, 0.14, 48, 1, true);
        mesh(g, tier, satin, 0, y + 0.07, 0);
        ring(g, d.quiet ? ivory : sash, 0, y, 0, radius * 1.04, 0.012).rotation.x = Math.PI / 2;
      }
    }
    for (let j = 0; j < 8; j++) {
      const a = group(g);
      a.rotation.y = (j * tau) / 8;
      if (d.shield || d.bonus) {
        for (let k = -2; k <= 2; k++) {
          const theta = (k * Math.PI) / 20;
          const height = 0.44 + 0.022 * k * k;
          const radius = d.width * (flare + ((waist - flare) * (height - 0.41)) / 0.19 + 0.04);
          oval(a, d.shield ? ivory : gold, Math.sin(theta) * radius, height, Math.cos(theta) * radius, 0.045);
        }
      } else if (!d.cooldown && !d.quiet) {
        flower(a, 0, 0.39, d.width * (flare + 0.04), d.dash ? 0.069 : 0.05, sash);
      }
    }
    batch(g);
    return g;
  }
  const stands = salon.dresses.map((d) => {
    const g = prop(d, 1, 1);
    drum(g, gold, 0, 0.105, 0, 1.29, 0.21);
    drum(g, ivory, 0, 0.22, 0, 1.23, 0.08);
    drum(g, wood, 0, 0.64, 0, 0.054, 0.78);
    oval(g, wood, 0, 2.57, 0, 0.17, 0.22);
    oval(g, gold, 0, 2.8, 0, 0.09);
    batch(g);
    const dress = gown(d);
    put(g, dress, 0, 0.38, 0);
    dress.scale.setScalar(2.22);
    ring(g, light, 0, 0.07, 0, 1.56, 0.036).rotation.x = Math.PI / 2;
    glow(g, 0, 2, 0, 4);
    return { g, dress };
  });
  const mi = buildMi(),
    mama = buildMamma();
  scene.add(mi.root, mama.g);
  mama.g.scale.setScalar(1.39);
  const wardrobe = salon.dresses.map((d) => {
    const dress = gown(d);
    mi.body.add(dress);
    return dress;
  });
  const wreath = group(mi.head);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    const rosebud = group(wreath, 0.249 * Math.sin(a), 0.324, 0.23 * Math.cos(a) - 0.038);
    rosebud.rotation.y = a;
    flower(rosebud, 0, 0, 0, 0.065, i % 3 === 0 ? rose : ivory);
  }
  batch(wreath);
  const tulle = texture(256, 256, (g, w, h) => {
    g.fillStyle = '#fff9ef35';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff9efb0';
    for (let x = 0; x < w; x += 16)
      for (let y = 0; y < 218; y += 18) {
        g.beginPath();
        g.arc(x + ((y / 18) % 2) * 8, y, 1.8, 0, tau);
        g.fill();
      }
    g.lineWidth = 3;
    g.strokeStyle = '#fffbea';
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(16 + i * 32, 236, 16, 0, Math.PI);
      g.stroke();
      g.beginPath();
      g.arc(16 + i * 32, 236, 6, 0, tau);
      g.stroke();
    }
    g.fillRect(0, 219, w, 3);
    g.fillRect(0, 225, w, 2);
  });
  const fabric = new T.PlaneGeometry(1, 1, 24, 10);
  const cloth = fabric.attributes.position;
  for (let i = 0; i < cloth.count; i++) {
    const u = cloth.getX(i),
      v = 0.5 - cloth.getY(i);
    const fall = Math.sin((v * Math.PI) / 2);
    cloth.setXYZ(
      i,
      u * (0.35 + 0.66 * fall),
      -0.73 * v + 0.055 * Math.cos(u * 6) * v,
      -0.13 - 0.4 * fall + 0.065 * Math.cos(21 * u) * v - 0.17 * Math.sin(Math.PI * v)
    );
  }
  const veil = mesh(
    mi.head,
    fabric,
    new T.MeshBasicMaterial({
      map: tulle,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
    }),
    0,
    0.338,
    -0.036
  );
  const sleeves = mi.armL.sleeve.material;
  const miShadow = shadow(scene, 2.6),
    mamaShadow = shadow(scene, 2.9);
  // A ribbon and swept locks are visible even from the chase camera.
  for (const s of [-1, 1]) oval(mi.bun, rose, s * 0.098, 0.055, -0.075, 0.095, 0.051, 0.041).rotation.z = s * 0.31;
  const friendModels = [buildMoomin(), buildSnufkin()];
  const [friend, bard] = friendModels;
  // Adapt the tower window cameo for the salon.
  for (let i = -2; i <= 2; i++) {
    const bang = ball(0.09, gold, i * 0.049, 0.287, 0.187, 0.63, 1.35, 0.67);
    bang.rotation.z = 0.38 + i * 0.12;
    friend.head.add(bang);
  }
  friend.head.add(ball(0.055, pink, 0.23, 0.17, 0.2), ball(0.055, pink, -0.23, 0.17, 0.2));
  friend.g.scale.setScalar(1.94);
  bard.g.scale.setScalar(1.42);
  salon.friends.forEach((f, i) => {
    const g = prop(f, 1, 1);
    drum(g, teal, 0, 0.37, 0, 1, 0.74);
    drum(g, gold, 0, 0.74, 0, 1.04, 0.08);
    put(g, friendModels[i].g, 0, i ? 0.78 : 1.75, 0);
  });
  return { mi, mama, wardrobe, miShadow, mamaShadow, friendModels, props, stands, mirrors, veil, sleeves };
}
