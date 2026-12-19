function buildSalon(T, scene, round) {
  const { level: salon, dresses } = round;
  const { w: W, d: D, index } = salon;
  const height = (x, z) => ground(salon, x, z);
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
    wood = mat(index === 3 ? 0x2d2447 : 0x74353a);
  const rose = mat(salon.trim),
    pink = mat(0xff9b9d),
    teal = mat(0x17777b),
    green = mat(0x3e875d);
  const light = new T.MeshBasicMaterial({ color: 0xfffbdc });
  const { buildMi, buildMamma, buildMoomin, buildSnufkin } = createCharacters(T, texture, mat, ivory);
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
  const flatColor = new T.MeshStandardMaterial({ roughness: 0.65 });
  let orrery;
  const petal = new T.SphereGeometry(1, 6, 4);
  // Match the exact ramp breakpoints used by the movement simulation.
  function surface(material, x, z, w, d, y, across = false) {
    const cuts = (center, length, breaks) => [
      center - length / 2,
      ...breaks.filter((v) => Math.abs(center - v) < length / 2),
      center + length / 2,
    ];
    const xs = cuts(x, w, [-25, -14, 14, 25]),
      zs = cuts(
        z,
        d,
        salon.heights.map((p) => p[0])
      );
    const plane = new T.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1);
    const { position, uv } = plane.attributes;
    zs.forEach((v, j) =>
      xs.forEach((u, i) => {
        const k = j * xs.length + i,
          a = (u - x) / w + 0.5,
          b = 0.5 - (v - z) / d;
        position.setXYZ(k, u, height(u, v) + y, v);
        uv.setXY(k, across ? b : a, across ? 1 - a : b);
      })
    );
    plane.computeVertexNormals();
    mesh(fixed, plane, material, 0, 0, 0);
  }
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

  function feather(a, y) {
    const token = group(scene, a.x, y, a.z);
    const quill = group(token);
    quill.rotation.z = -0.42;
    drum(quill, light, 0, 0, 0, 0.048, 1.9);
    for (let j = 0; j < 6; j++)
      for (const s of [-1, 1])
        oval(quill, gold, s * 0.14, j * 0.21 - 0.34, 0, 0.14, 0.36, 0.076).rotation.z = -s * 0.65;
    glow(token, 0, 0, 0, 3);
    batch(token);
    return token;
  }
  if (salon.mode)
    return buildOutdoors(T, scene, salon, {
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
    });
  const ceiling = 13 + salon.wing + Math.max(...salon.heights.map((a) => a[1]));

  function flower(p, x, y, z, r, m) {
    const f = group(p, x, y, z);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      mesh(f, petal, m, r * 0.63 * Math.sin(a), r * 0.63 * Math.cos(a), 0, r * 0.56, r * 0.56, r * 0.43);
    }
    mesh(f, petal, gold, 0, 0, r * 0.32, r * 0.39, r * 0.39, r * 0.39);
  }
  let paper;
  if (index === 1) {
    buildGreenhouse(T, fixed, salon, { mat, texture, group, mesh, oval, box, surface, height, gold, teal, green });
  } else {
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
    floor.repeat.set(W / 5, D / 5);
    surface(mat([0xffffff, 0xd7ffef, 0xe7a1ad, 0x899acb][index], 0.5, { map: floor }), 0, 0, W * 2, D * 2, 0);
    const wallPaper = texture(128, 256, (g) => {
      g.fillStyle = salon.paper;
      g.fillRect(0, 0, 128, 256);
      g.fillStyle = '#fff7de38';
      g.fillRect(22, 0, 84, 256);
      for (let y = 32; y < 256; y += 64) {
        g.fillStyle = '#fff5cb85';
        g.beginPath();
        g.moveTo(64, y - 13);
        g.lineTo(71, y);
        g.lineTo(64, y + 13);
        g.lineTo(57, y);
        g.fill();
      }
    });
    wallPaper.repeat.set(36, 6);
    paper = mat(0xffffff, 1, { map: wallPaper });
    const carpet = texture(512, 1024, (g, w, h) => {
      g.fillStyle = salon.rug;
      g.fillRect(0, 0, w, h);
      const border = g.createLinearGradient(0, 0, w, 0);
      for (const [t, color] of [
        [0, '#2c103395'],
        [0.14, '#5e15242d'],
        [0.5, '#ffb8a715'],
        [0.86, '#5e15242d'],
        [1, '#2c103395'],
      ])
        border.addColorStop(t, color);
      g.fillStyle = border;
      g.fillRect(0, 0, w, h);
      for (const x of [70, 442]) {
        g.strokeStyle = '#ffdb997e';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, 0);
        for (let y = 0; y < h; y += 64) {
          const sign = y % 128 ? -1 : 1;
          g.bezierCurveTo(x + sign * 12, y + 21, x + sign * 12, y + 43, x, y + 64);
          g.moveTo(x, y + 64);
          g.quadraticCurveTo(x - sign * 22, y + 54, x - sign * 14, y + 39);
          g.quadraticCurveTo(x - sign * 3, y + 42, x, y + 64);
        }
        g.stroke();
      }
      for (const x of [18, 42, 470, 494]) {
        g.fillStyle = '#ffcb73';
        g.fillRect(x, 0, 3, h);
      }
      for (let y = 0; y < h; y += 64)
        for (const x of [32, 480, 88, 424, 256]) {
          g.save();
          g.translate(x, y + 32);
          g.rotate(Math.PI / 4);
          g.fillStyle = x === 32 || x === 480 ? '#ffd68a' : '#ffffff30';
          g.fillRect(-6, -6, 12, 12);
          g.restore();
        }
    });
    carpet.repeat.y = D / 4;
    const redRug = mat(0xffffff, 1, { map: carpet });
    surface(redRug, 0, 0, 5.6, D * 2, 0.024);
    for (const z of [-D + 10, D - 10]) surface(redRug, 0, z, W * 2, 4.6, 0.035, true);
    for (const side of [-1, 1]) surface(redRug, side * (W - 7), 0, 4.25, D * 2, 0.022);
    const sky = texture(256, 512, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, ['#8de1ff', '#45bfe4', '#bb718e', '#121437'][index]);
      grad.addColorStop(0.6, ['#fffed4', '#fff5a9', '#ffc998', '#4a609f'][index]);
      grad.addColorStop(1, index === 3 ? '#8dc6c2' : '#9bce92');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 512);
      if (index === 3)
        for (let j = 0; j < 90; j++) {
          g.fillStyle = '#fffbcc';
          g.beginPath();
          g.arc(Math.random() * 256, Math.random() * 370, j % 6 ? 1 : 2.4, 0, tau);
          g.fill();
        }
      for (let i = 0; i < 28; i++) {
        const x = Math.random() * 256;
        g.fillStyle = index === 3 ? '#253962' : i % 2 ? '#589d95' : '#83b99b';
        g.beginPath();
        g.moveTo(x, 320 + Math.random() * 180);
        g.lineTo(x + 44, 512);
        g.lineTo(x - 44, 512);
        g.fill();
      }
    });
    const glass = new T.MeshBasicMaterial({ map: sky });
    function windowBay(wall, x) {
      const pos = wall.localToWorld(new T.Vector3(x, 0, 0));
      const bay = group(wall, x, height(pos.x, pos.z), 0);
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
    let ceilingMat = index === 2 ? wood : ivory;
    if (index === 3) {
      const roof = texture(512, 512, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w * 0.68);
        grad.addColorStop(0, '#55498a');
        grad.addColorStop(1, '#121b45');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 115; i++) {
          const x = Math.random() * w,
            y = Math.random() * h;
          g.fillStyle = i % 4 ? '#fffbd9' : '#96dcff';
          g.beginPath();
          g.arc(x, y, i % 6 ? 1 : 2.5, 0, tau);
          g.fill();
          if (!(i % 6)) {
            g.fillRect(x - 6, y - 0.5, 12, 1);
            g.fillRect(x - 0.5, y - 6, 1, 12);
          }
        }
      });
      roof.repeat.set(4, 4);
      ceilingMat = new T.MeshBasicMaterial({ map: roof });
    }
    box(fixed, ceilingMat, 0, ceiling, 0, W * 2, 0.2, D * 2);
    for (let i = 0; i < 4; i++) {
      const wall = group(scene);
      wall.rotation.y = (i * Math.PI) / 2;
      wall.translateZ(i % 2 ? -W : -D);
      const length = i % 2 ? 2 * D : 2 * W,
        n = Math.floor(length / 6.5);
      box(wall, paper, 0, ceiling / 2, -0.15, length, ceiling, 0.3);
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) / 2) * 6.5;
        const pos = wall.localToWorld(new T.Vector3(x, 0, 0));
        const y = height(pos.x, pos.z);
        windowBay(wall, x);
        box(wall, wood, x, y - 1, 0, 6.51, 5.72, 0.12);
        for (const dy of [1.73, 8.35, 9.5]) box(wall, gold, x, y + dy, 0.1, 6.5, 0.15, 0.21);
        for (const dx of [-2, 0, 2]) box(wall, gold, x + dx, y + 0.88, 0.09, 0.045, 1.56, 0.04);
      }
      batch(wall);
    }
    for (const a of salon.arches) {
      const arch = group(fixed, a.x, a.y, a.z);
      arch.rotation.y = Math.PI / 2;
      for (const s of [-1, 1]) {
        const foot = height(a.x, a.z - s * 5) - a.y;
        drum(arch, ivory, s * 5, (foot + 6.9) / 2, 0, 0.62, 7.9 - foot);
        for (const y of [foot + 0.34, foot + 0.64, 6.8, 7.3]) drum(arch, gold, s * 5, y, 0, 0.73, 0.19);
        drum(arch, wood, s * 5, foot - 0.11, 0, 0.74, 0.72);
      }
      for (let i = 0; i <= 16; i++) {
        const t = (i * Math.PI) / 16,
          x = 5 * Math.cos(t),
          y = 7 + 4 * Math.sin(t);
        box(arch, i % 2 ? gold : ivory, x, y, 0, 1.13, 1.13, 1.4).rotation.z = t;
        for (const s of [-1, 1]) oval(arch, light, x, y, s * 0.74, 0.145);
      }
      for (const s of [-1, 1]) flower(arch, 0, 11, s * 0.88, 1, pink);
    }
    for (const z of [-D + 11, 0, D - 11]) {
      const c = group(fixed, 0, height(0, z) + 9.8, z);
      const length = ceiling - c.position.y;
      drum(c, gold, 0, length / 2, 0, 0.075, length);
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
    for (const s of [-1, 1])
      for (const z of [-21, -8, 8, 21]) {
        const vase = group(fixed, s * (W - 1.1), height(s * W, z), z);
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
    // High landmarks give each wing a distinct silhouette above the route.
    for (const s of [-1, 1])
      for (const z of [-D + 10, 0, D - 10]) {
        const x = s * (W - 3),
          decor = group(fixed, x, height(x, z), z);
        if (index === 3) {
          oval(decor, light, 0, 7, 0, 1.6);
          for (let j = 0; j < 3; j++)
            ring(decor, gold, 0, 7, 0, 2.3 + j * 0.58, 0.07).rotation.set(1.05, j * 0.47, 0.65);
          glow(decor, 0, 7, 0, 10);
        } else {
          for (let j = 0; j < 5; j++) {
            const h = 4.8 + 1.6 * Math.cos(j * 2.3);
            oval(decor, j % 2 ? pink : rose, 0, h, (j - 2) * 0.9, 0.78, 1.15, 0.78);
            drum(decor, gold, 0, h / 2, (j - 2) * 0.9, 0.023, h);
          }
        }
      }
    if (index === 3) for (let z = -D; z < D; z += 7) box(fixed, gold, 0, ceiling - 0.4, z, 2 * W, 0.42, 0.18);
    if (index === 2)
      for (const z of [-D + 1, D - 1]) {
        for (let j = -5; j <= 5; j++) oval(fixed, rose, j * 2.5, height(0, z) + 10, z, 2.9, 1.9, 0.9);
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++) {
            const x = s * (8 + i);
            oval(fixed, rose, x, height(x, z) + 6, z, 1.42, 7, 1).rotation.z = -s * 0.12;
            oval(fixed, gold, x, height(x, z) + 4, z, 1.5, 0.38, 1.05);
          }
      }
    if (index === 3) {
      orrery = group(scene, 0, height(0, -D + 9) + 8, -D + 9);
      oval(orrery, light, 0, 0, 0, 2.1);
      glow(orrery, 0, 0, 0, 13);
      for (let i = 0; i < 4; i++) {
        const orbit = group(orrery);
        orbit.rotation.set(1.02 + i * 0.22, i * 0.67, 0.58 * i);
        const radius = 3.45 + i * 1.56;
        ring(orbit, gold, 0, 0, 0, radius, 0.062);
        oval(orbit, [teal, pink, rose, gold][i], radius, 0, 0, 0.62 + i * 0.14);
        ring(orbit, ivory, radius, 0, 0, 1.1 + i * 0.17, 0.08).rotation.x = 0.94;
        for (let j = 0; j < 20; j++)
          oval(orbit, light, radius * Math.sin((j * tau) / 20), radius * Math.cos((j * tau) / 20), 0, 0.1);
      }
      batch(orrery);
    }
  }
  // Paint soft contact shadows and afternoon light onto one transparent floor layer.
  const lighting = texture(1280, 1536, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.scale(w / (2 * W), h / (2 * D));
    g.shadowBlur = 14;
    g.shadowColor = '#fff6a4';
    for (let i = 0; i < Math.floor((2 * D) / 6.5); i++) {
      g.save();
      g.translate(-W, -D + 3 + i * 6.5);
      g.transform(1, 0.34, 0, 1, 0, 0);
      g.fillStyle = index === 3 ? '#98efff44' : '#ffefa665';
      for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) g.fillRect(2 + j * 3.1, -1.7 + k * 1.83, 2.85, 1.64);
      g.restore();
    }
    g.shadowBlur = 0;
    if (index === 1) {
      // Soft window bars and dappled canopy shadows are painted once, not rendered per light.
      g.save();
      g.transform(1, 0.24, 0, 1, 0, 0);
      g.fillStyle = '#13545c21';
      for (let i = -40; i < 44; i += 8) g.fillRect(i, -55, 0.32, 110);
      for (let j = -54; j < 55; j += 7) g.fillRect(-34, j, 68, 0.22);
      g.restore();
      for (const s of [-1, 1])
        for (const x of [13.7, 21.5]) {
          g.save();
          g.translate(s * x + 3, s * 8 + 1);
          g.fillStyle = '#15544220';
          for (let j = 0; j < 32; j++) {
            g.beginPath();
            g.ellipse(3.2 * Math.sin(j * 2.4), 2.6 * Math.cos(j * 0.8), 1.2, 1.5, j, 0, tau);
            g.fill();
          }
          g.restore();
        }
    }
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
  surface(new T.MeshBasicMaterial({ map: lighting, transparent: true, depthWrite: false }), 0, 0, W * 2, D * 2, 0.047);

  // Batch repeated static details by geometry and material.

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
  function prop(info) {
    const g = group(scene, info.x, info.y, info.z);
    props.push(g);
    return g;
  }
  const panelArt =
    index !== 1 &&
    texture(192, 384, (g, w, h) => {
      g.fillStyle = '#' + salon.trim.toString(16).padStart(6, '0');
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffcb6e';
      g.lineWidth = 3;
      g.strokeRect(7, 7, w - 14, h - 14);
      g.lineWidth = 1;
      g.strokeRect(12, 12, w - 24, h - 24);
      g.translate(w / 2, h * 0.66);
      g.fillStyle = '#ffe2a3';
      g.strokeStyle = '#ffdb82';
      g.lineWidth = 2;
      for (let j = 0; j < (index === 3 ? 8 : 6); j++) {
        g.beginPath();
        g.moveTo(0, -68);
        g.quadraticCurveTo(32, -9, 0, 0);
        g.quadraticCurveTo(-32, -9, 0, -68);
        g.stroke();
        g.rotate(tau / (index === 3 ? 8 : 6));
      }
      g.beginPath();
      g.arc(0, 0, 11, 0, tau);
      g.fill();
    });
  const panels = panelArt && mat(0xffffff, 0.8, { map: panelArt });
  const seascape = panelArt && new T.MeshBasicMaterial({ map: coastPainting(texture, panelArt.image, index === 3) });
  const garden =
    index === 1
      ? buildGarden(T, scene, salon, {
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
        })
      : null;
  // Group static details by wing. Long partitions and their end caps always render together.
  const sections = [group(scene), group(scene), group(scene)];
  props.push(...sections);
  for (const b of salon.walls) {
    if (b.fountain || b.bed || (index === 1 && b.hedge)) continue;
    const g = group(sections[b.partition ? (b.x < 0 ? 0 : 2) : 1], b.x, b.y, b.z);
    const drop = b.y - b.bottom;
    box(g, wood, 0, (0.12 - drop) / 2, 0, b.w * 2, drop + 0.12, b.h * 2);
    if (drop > 0.26) box(g, gold, 0, 0.082, 0, b.w * 2 + 0.02, 0.05, b.h * 2 + 0.02);
    if (b.partition) {
      box(g, paper, 0, 4.5, 0, 1.1, 9, b.h * 2);
      for (const y of [8.55, 9]) box(g, gold, 0, y, 0, 1.22, 0.19, b.h * 2);
      for (let z = -b.h + 1.4; z <= b.h - 1.23; z += 3.4) {
        const dy = height(b.x, b.z + z) - b.y;
        for (const s of [-1, 1]) {
          box(g, wood, s * 0.61, dy + 3.3, z, 0.21, 5.95, 2.48);
          const painting = b.z < -D + 5 && b.x * s < 0;
          box(g, painting ? seascape : panels, s * 0.68, dy + 3.3, z, 0.16, 5.6, 2.17);
          oval(g, light, s * 0.88, dy + 4.4, z, 0.26, 0.45, 0.26);
          oval(g, gold, s * 0.87, dy + 3.85, z, 0.29, 0.12, 0.29);
        }
      }
    } else if (b.hedge) {
      box(g, wood, 0, 1.3, 0, b.w * 2, 3.8, 1);
      box(g, gold, 0, 3.22, 0, b.w * 2, 0.2, 1.08);
      for (let i = -b.w + 1; i <= b.w; i += 2) {
        box(g, rose, i, 1.65, 0, 1.85, 2.77, 1.08);
        for (const s of [-1, 1]) flower(g, i, 2, s * 0.79, 0.42, pink);
      }
    } else if (b.low) {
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
  }
  sections.forEach(batch);
  const { mirrorHighlights, boothCurtains } = buildFittings(T, salon, {
    mat,
    texture,
    group,
    mesh,
    oval,
    drum,
    flower,
    glow,
    prop,
    batch,
    height,
    gold,
    ivory,
    wood,
    pink,
    rose,
    green,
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
    if (index) {
      g.fillStyle = ['', '#39846a', '#bb393f', '#5350a0'][index];
      for (let j = 0; j < 16; j++) {
        g.save();
        g.translate(j * 32 + 16, 184 + (j % 2) * 10);
        if (index === 1) {
          for (const s of [-1, 1]) {
            g.beginPath();
            g.ellipse(s * 4, -2, 3.8, 9, s * 0.6, 0, tau);
            g.fill();
          }
        } else if (index === 2) {
          g.rotate(Math.PI / 4);
          g.fillRect(-6, -6, 12, 12);
        } else {
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k * tau) / 8,
              r = k % 2 ? 3 : 12;
            g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          g.fill();
        }
        g.restore();
      }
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
  const stands = dresses.map((d) => {
    const g = prop(d);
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
  for (const a of salon.platforms) {
    const base = group(scene, a.x, a.y, a.z);
    for (const [m, y, r, h] of [
      [wood, -1.3, 2, 2.58],
      [rose, -0.78, 2.03, 1.36],
      [gold, -0.115, 2.12, 0.17],
      [ivory, -0.025, 2.08, 0.05],
    ])
      drum(base, m, 0, y, 0, r, h);
    for (let j = 0; j < 12; j++) {
      const post = group(base);
      post.rotation.y = (j * tau) / 12;
      for (const sign of [-1, 1])
        box(post, light, sign * 0.15, -0.65, 2.05, 0.43, 0.102, 0.056).rotation.z = -sign * 0.65;
    }
    batch(base);
  }
  const feathers = salon.pads.map((a) => {
    const pad = group(scene, a.x, a.y + 0.07, a.z);
    const dx = height(a.x + 0.5, a.z) - height(a.x - 0.5, a.z),
      dz = height(a.x, a.z + 0.5) - height(a.x, a.z - 0.5);
    pad.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-dx, 1, -dz).normalize());
    drum(pad, teal, 0, 0, 0, 1.58, 0.13);
    for (const r of [1.48, 1.26]) ring(pad, gold, 0, 0.09, 0, r, 0.051).rotation.x = Math.PI / 2;
    for (let j = 0; j < 5; j++) {
      const point = group(pad);
      point.rotation.y = (j * tau) / 5;
      oval(point, light, 0, 0.111, 0.56, 0.27, 0.055, 0.62);
    }
    batch(pad);
    return feather(a, a.y + 5.25);
  });
  const coneMat = new T.MeshBasicMaterial({ color: 0xff9a70, opacity: 0.16, transparent: true, depthWrite: false });
  const cone = new T.ConeGeometry(3.12, 10, 24, 1, true);
  const lights = salon.spots.map(() => {
    const g = group(scene);
    mesh(g, cone, coneMat, 0, 5, 0);
    ring(g, light, 0, 0.08, 0, 3.1, 0.07).rotation.x = Math.PI / 2;
    return g;
  });
  const mi = buildMi(),
    mama = buildMamma();
  scene.add(mi.root, mama.g);
  mama.g.scale.setScalar(1.39);
  const wardrobe = dresses.map((d) => {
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
  const friendModels = [buildMoomin(true), buildSnufkin()];
  const [friend, bard] = friendModels;
  friend.g.scale.setScalar(1.94);
  bard.g.scale.setScalar(1.42);
  salon.friends.forEach((f, i) => {
    const g = prop(f);
    drum(g, teal, 0, 0.37, 0, 1, 0.74);
    drum(g, gold, 0, 0.74, 0, 1.04, 0.08);
    put(g, friendModels[i].g, 0, i ? 0.78 : 1.75, 0);
  });
  return {
    orrery,
    garden,
    boothCurtains,
    lights,
    feathers,
    mi,
    mama,
    wardrobe,
    miShadow,
    mamaShadow,
    friendModels,
    props,
    stands,
    mirrorHighlights,
    veil,
    sleeves,
  };
}
