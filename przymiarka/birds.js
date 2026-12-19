// Merge each rigid part once. A perched bird needs one draw for the body and one for the head.
function buildBirds(T, scene, salon) {
  const plumage = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const sphere = new T.SphereGeometry(1, 12, 8);
  const small = new T.SphereGeometry(1, 8, 6);
  const dark = 0x162338,
    ink = 0x111324,
    white = 0xfffcf1,
    feet = 0xe9a33e;
  function part(parent, build) {
    const positions = [],
      colors = [],
      indices = [];
    const v = new T.Vector3(),
      color = new T.Color();
    function add(geo, tint, transform) {
      const first = positions.length / 3;
      const p = geo.attributes.position;
      color.set(tint);
      for (let i = 0; i < p.count; i++) {
        transform(v.fromBufferAttribute(p, i));
        positions.push(v.x, v.y, v.z);
        colors.push(color.r, color.g, color.b);
      }
      for (const i of geo.index.array) indices.push(first + i);
    }
    function oval(tint, x, y, z, w, h, d, pitch = 0, roll = 0) {
      const rotation = new T.Euler(pitch, 0, roll);
      add(w < 0.1 ? small : sphere, tint, (v) => {
        v.set(v.x * w, v.y * h, v.z * d).applyEuler(rotation);
        v.set(v.x + x, v.y + y, v.z + z);
      });
    }
    function curve(tint, radius, ...points) {
      const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
      add(new T.TubeGeometry(path, points.length * 2, radius, 5), tint, () => {});
    }
    // Successive cross sections from tail to tip, shaped in profile.
    function loft(tint, sections) {
      const g = new T.PlaneGeometry(1, 1, 14, sections.length - 1);
      const p = g.attributes.position;
      sections.forEach(([z, y, w, h, x = 0], j) => {
        for (let i = 0; i <= 14; i++) {
          const a = (i * Math.PI) / 7;
          p.setXYZ(j * 15 + i, x + Math.sin(a) * w, y + Math.cos(a) * h, z);
        }
      });
      add(g, tint, () => {});
    }
    build(oval, curve, loft);
    const geo = new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, plumage);
    parent.add(mesh);
    return mesh;
  }
  const branch = part(scene, (oval, curve) => {
    curve(0x653a2c, 0.115, [-3.1, -0.28, -1.6], [-1.6, -0.05, -0.16], [0, 0, 0], [1.55, 0.09, 0.04], [3, 0.32, -0.28]);
    for (const s of [-1, 1]) {
      curve(0x855140, 0.047, [s * 1.63, 0.02, 0], [s * 2, 0.4, 0], [s * 2.52, 0.68, -0.08]);
      curve(0x855140, 0.026, [s * 1.95, 0.38, 0], [s * 2.35, 0.59, 0], [s * 2.81, 0.87, 0]);
      for (let i = 0; i < 5; i++) {
        const x = s * (1.9 + i * 0.22),
          y = 0.4 + i * 0.12;
        curve(0x5d7129, 0.014, [x, y, 0], [x - 0.025 * s, y - 0.12, 0.04], [x, y - 0.31, 0.06]);
        oval(i % 2 ? 0x358070 : 0x75b66b, x, y - 0.21 * (i % 2), 0, 0.22, 0.076, 0.11, 0, s * (i % 2 ? -0.68 : 0.97));
        oval(0xc7354e, x, y - 0.32, 0.06, 0.077, 0.086, 0.077);
      }
    }
  });
  const heron = part(branch, (oval, curve, loft) => {
    loft(white, [
      [-1.08, 1.05, 0, 0],
      [-0.66, 1.13, 0.34, 0.33],
      [-0.14, 1.09, 0.51, 0.51],
      [0.08, 1.09, 0.52, 0.57],
      [0.32, 1.15, 0.5, 0.61],
      [0.5, 1.185, 0.454, 0.6],
      [0.62, 1.26, 0.39, 0.59],
      [0.82, 1.35, 0.27, 0.39],
      [0.93, 1.42, 0, 0],
    ]);
    loft(dark, [
      [-1.24, 0.94, 0, 0],
      [-0.94, 1.13, 0.29, 0.12],
      [-0.51, 1.4, 0.46, 0.24],
      [0, 1.52, 0.42, 0.19],
      [0.48, 1.5, 0, 0],
    ]);
    for (const s of [-1, 1]) {
      loft(0x8194ad, [
        [-1.15, 0.87, 0, 0, 0.24 * s],
        [-0.73, 0.98, 0.14, 0.21, 0.33 * s],
        [-0.3, 1.14, 0.2, 0.39, 0.36 * s],
        [0.07, 1.15, 0.17, 0.4, 0.4 * s],
        [0.33, 1.19, 0.08, 0.28, 0.4 * s],
        [0.45, 1.26, 0, 0, 0.37 * s],
      ]);
      for (let j = 0; j < 4; j++) {
        const y = 0.83 + j * 0.127,
          x = s * (0.45 + j * 0.019);
        loft([0x455b7a, 0x597293, 0x7994b0, 0x9aafbf][j], [
          [-1.22 + j * 0.12, y - 0.04, 0, 0, x * 0.64],
          [-0.68 + j * 0.095, y, 0.053, 0.085, x],
          [-0.32 + j * 0.071, y + 0.04, 0.057, 0.095, x * 1.12],
          [0.19, y + 0.105, 0, 0, x * 0.88],
        ]);
      }
      const x = s * 0.175;
      curve(feet, 0.043, [x, 0.79, 0.06], [x, 0.44, -0.145], [x, 0.16, 0.045]);
      oval(feet, x, 0.44, -0.145, 0.052, 0.059, 0.055);
      for (const spread of [-0.08, 0.06])
        curve(feet, 0.024, [x, 0.16, 0.045], [x + spread, 0.1, 0.132], [x + spread, 0.018, 0.155]);
      curve(feet, 0.024, [x, 0.16, 0.045], [x, 0.12, -0.07], [x, 0.035, -0.128]);
    }
  });
  heron.rotation.y = -1.12;
  const head = part(heron, (oval, curve, loft) => {
    loft(white, [
      [-0.5, 0.01, 0, 0],
      [-0.28, -0.04, 0.34, 0.32],
      [0.07, -0.04, 0.405, 0.395],
      [0.36, -0.055, 0.31, 0.23],
      [0.55, 0.01, 0, 0],
    ]);
    loft(0x132339, [
      [-0.495, 0.07, 0, 0],
      [-0.463, 0.104, 0.191, 0.11],
      [-0.354, 0.165, 0.313, 0.18],
      [-0.199, 0.204, 0.378, 0.202],
      [0, 0.22, 0.407, 0.208],
      [0.154, 0.218, 0.38, 0.182],
      [0.24, 0.207, 0.34, 0.157],
      [0.47, 0.15, 0.13, 0.057],
      [0.5, 0.13, 0, 0],
    ]);
    for (const s of [-1, 1]) {
      curve(
        white,
        0.019,
        [0.075 * s, 0.27, -0.32],
        [0.11 * s, 0.241, -0.62],
        [0.14 * s, 0.122, -0.94],
        [0.17 * s, -0.022, -1.22],
        [0.19 * s, -0.184, -1.57]
      );
      oval(0xa6b778, 0.237 * s, 0.045, 0.346, 0.065, 0.052, 0.143);
      oval(dark, 0.314 * s, 0.044, 0.247, 0.075, 0.103, 0.103);
      oval(0xf34925, 0.338 * s, 0.044, 0.257, 0.069, 0.089, 0.089);
      oval(ink, 0.373 * s, 0.045, 0.276, 0.042, 0.055, 0.055);
      oval(white, 0.407 * s, 0.079, 0.297, 0.017, 0.02, 0.02);
      oval(white, 0.291 * s, 0.146, 0.24, 0.086, 0.028, 0.195, -0.11);
    }
    loft(0x344256, [
      [0.28, 0.05, 0.18, 0.12],
      [0.54, 0.063, 0.133, 0.085],
      [0.89, 0.044, 0.065, 0.044],
      [1.29, -0.014, 0, 0],
    ]);
    loft(ink, [
      [0.36, -0.012, 0.15, 0.066],
      [0.62, -0.016, 0.1, 0.048],
      [1.29, -0.014, 0, 0],
    ]);
  });
  head.position.set(0, 1.74, 0.56);

  // White-headed long-tailed tits, with rose shoulders and barred tails.
  const body = part(scene, (oval, curve, loft) => {
    oval(0xffdfd0, 0, -0.015, -0.03, 0.22, 0.214, 0.29, -0.27);
    oval(white, 0, 0.084, 0.111, 0.218, 0.221, 0.224);
    loft(ink, [
      [-0.99, -0.237, 0.06, 0.008],
      [-0.65, -0.157, 0.081, 0.027],
      [-0.133, -0.04, 0.076, 0.033],
    ]);
    for (const s of [-1, 1]) {
      oval(ink, s * 0.122, 0.112, 0.293, 0.034, 0.036, 0.034);
      oval(white, s * 0.129, 0.125, 0.318, 0.01, 0.011, 0.01);
      oval(0xffad99, s * 0.147, 0.06, 0.258, 0.047, 0.026, 0.043);
      curve(white, 0.012, [s * 0.053, -0.226, -0.967], [s * 0.071, -0.142, -0.63], [s * 0.066, -0.053, -0.26]);
      curve(0x664241, 0.014, [s * 0.07, -0.175, 0], [s * 0.07, -0.246, -0.05], [s * 0.07, -0.257, 0.05]);
    }
    loft(ink, [
      [0.296, 0.064, 0.037, 0.04],
      [0.344, 0.067, 0.039, 0.03],
      [0.413, 0.054, 0, 0],
    ]);
  });
  [-1, 1].forEach((s) => {
    const wing = part(body, (oval) => {
      oval(dark, s * 0.161, 0, -0.092, 0.235, 0.05, 0.147);
      oval(0xefaa94, s * 0.105, 0.037, -0.037, 0.14, 0.037, 0.097);
      oval(white, s * 0.224, 0.038, -0.121, 0.103, 0.015, 0.034, 0, s * 0.025);
    });
    wing.position.set(s * 0.175, 0.012, -0.04);
  });
  const flock = [body];
  for (let i = 1; i < 6; i++) {
    const bird = body.clone();
    scene.add(bird);
    flock.push(bird);
  }
  return (time, r) => {
    const friend = salon.friends[0];
    branch.position.set(friend.x + 3.55, (friend.y || 0) + 1.98, friend.z - 3.5);
    const watching = clamp((10 - distance(r.player, branch.position)) / 6, 0, 1);
    const look = angle(-bearing(r.player, branch.position) - heron.rotation.y);
    head.rotation.y = watching * clamp(look, -0.66, 0.84) + (1 - watching) * 0.35 * Math.sin(time * 0.82);
    head.rotation.z = 0.1 * Math.sin(time * 1.6);
    head.rotation.x = 0.03 + watching * (0.16 + 0.07 * Math.cos(time * 3));
    flock.forEach((g, i) => {
      const a = (i * Math.PI) / 3 + time * 2.7;
      const flying = r.birds > 0;
      g.visible = flying || i < 2;
      if (!g.visible) return;
      if (flying) {
        const side = (i % 2 ? 1 : -1) * (1.55 + 0.36 * Math.sin(a)),
          back = (i % 3) * 1.12 - 1.6;
        const { x, y, z, yaw } = r.player;
        g.position.set(
          x + side * Math.cos(yaw) - back * Math.sin(yaw),
          (y || 0) + 1.78 + 0.45 * Math.sin(2 * a + time),
          z + side * Math.sin(yaw) + back * Math.cos(yaw)
        );
        g.rotation.set(0.08 * Math.cos(a), Math.PI - yaw + 0.35 * Math.cos(a), 0.15 * Math.sin(a), 'YXZ');
      } else {
        const hop = Math.max(0, Math.sin(time * 4 + i * 2)) ** 5;
        const yaw = -bearing(r.player, friend),
          side = i ? 0.91 : -0.91;
        g.position.set(
          friend.x + side * Math.cos(yaw) + 0.078 * Math.sin(yaw),
          friend.y + 3.03 + 0.145 * hop,
          friend.z - side * Math.sin(yaw) + 0.078 * Math.cos(yaw)
        );
        g.rotation.set(0, yaw + 1.05 * Math.sin(time * 1.5 + i), 0.14 * Math.sin(a), 'YXZ');
      }
      g.children.forEach((w, j) => {
        const s = j ? 1 : -1;
        if (flying) {
          const glide = Math.sin(time * 6 + i) < -0.6;
          w.rotation.set(0, 0, s * (glide ? 0.22 : 1.04 * Math.sin(time * 31 + i)), 'YXZ');
        } else w.rotation.set(0, 1.11 * s, -0.43 * s, 'YXZ');
      });
    });
  };
}
