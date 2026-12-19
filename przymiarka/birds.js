// A black-crowned night heron by the back window, and a flock of long-tailed tits.
function buildBirds(T, scene) {
  const mats = new Map(),
    sphere = new T.SphereGeometry(1, 16, 12);
  function shape(g, color, x, y, z, w, h, d) {
    if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.72 }));
    const o = new T.Mesh(sphere, mats.get(color));
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  }
  const dark = 0x171d2d,
    white = 0xfffaf0,
    feather = 0x8497ad,
    yellow = 0xf5ae43;
  function beak(g, z, r, len) {
    const bill = new T.Mesh(new T.ConeGeometry(r, len, 12), mats.get(dark));
    bill.rotation.x = Math.PI / 2;
    bill.position.z = z;
    g.add(bill);
  }
  const branch = new T.Group();
  scene.add(branch);
  branch.position.set(-4.3, 1.9, -22.85);
  shape(branch, 0x684032, 0, 0, 0, 3.8, 0.14, 0.19).rotation.y = 0.12;
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1;
    shape(branch, 0x569467, s * (2.5 + i * 0.14), 0.12, 0.03, 0.35, 0.12, 0.19).rotation.z = i * 0.8;
  }
  const heron = new T.Group();
  branch.add(heron);
  heron.rotation.y = -0.83;
  shape(heron, white, 0, 1.03, 0, 0.49, 0.59, 0.79);
  shape(heron, dark, 0, 1.36, -0.28, 0.45, 0.34, 0.72);
  for (const s of [-1, 1]) {
    shape(heron, feather, 0.32 * s, 1.03, -0.21, 0.23, 0.47, 0.77).rotation.x = -0.26;
    shape(heron, yellow, 0.18 * s, 0.39, 0.02, 0.048, 0.33, 0.045);
    shape(heron, yellow, 0.18 * s, 0.14, 0.1, 0.09, 0.04, 0.22);
  }
  const head = new T.Group();
  heron.add(head);
  head.position.set(0, 1.64, 0.52);
  shape(head, white, 0, -0.08, 0, 0.407, 0.4, 0.46);
  shape(head, dark, 0, 0.13, -0.04, 0.42, 0.25, 0.49);
  for (const s of [-1, 1]) {
    shape(head, white, 0.05 * s, 0.13, -0.81, 0.022, 0.021, 0.63).rotation.x = -0.23;
    shape(head, 0xe83922, 0.32 * s, 0.02, 0.26, 0.08, 0.08, 0.08);
    shape(head, dark, 0.344 * s, 0.027, 0.31, 0.043, 0.045, 0.045);
  }
  beak(head, 0.69, 0.113, 0.84);
  const flock = Array.from({ length: 6 }, (_, i) => {
    const g = new T.Group(),
      wings = [];
    scene.add(g);
    shape(g, white, 0, 0.08, 0.12, 0.205, 0.211, 0.21);
    shape(g, 0xffdbcd, 0, -0.04, -0.045, 0.21, 0.206, 0.28);
    shape(g, dark, 0, -0.08, -0.52, 0.083, 0.045, 0.45).rotation.x = -0.23;
    for (const s of [-1, 1]) {
      shape(g, dark, s * 0.115, 0.104, 0.284, 0.026, 0.026, 0.026);
      shape(g, white, s * 0.065, -0.075, -0.54, 0.014, 0.026, 0.41).rotation.x = -0.23;
      const wing = new T.Group();
      g.add(wing);
      wing.position.set(s * 0.16, 0, 0);
      shape(wing, dark, s * 0.14, 0, -0.09, 0.232, 0.053, 0.147);
      shape(wing, white, s * 0.13, 0.04, -0.076, 0.152, 0.023, 0.04);
      wings.push(wing);
    }
    beak(g, 0.355, 0.033, 0.08);
    g.scale.setScalar(1.04);
    return { g, wings };
  });
  return (time, r) => {
    head.rotation.y = 0.56 * Math.sin(time * 0.82);
    head.rotation.z = 0.12 * Math.sin(time * 1.6);
    flock.forEach(({ g, wings }, i) => {
      const a = (i * Math.PI) / 3 + time * 2.7;
      const flying = r.birds > 0;
      g.visible = flying || i < 2;
      if (flying) {
        const side = (i % 2 ? 1 : -1) * (1.55 + 0.36 * Math.sin(a)),
          back = (i % 3) * 1.12 - 1.6;
        const { x, z, yaw } = r.player;
        g.position.set(
          x + side * Math.cos(yaw) - back * Math.sin(yaw),
          1.7 + 0.45 * Math.sin(2 * a + time),
          z + side * Math.sin(yaw) + back * Math.cos(yaw)
        );
        g.rotation.y = Math.PI - yaw + 0.35 * Math.cos(a);
      } else {
        g.position.set(-7.23 + i * 2.42, 2.4 + 0.12 * Math.max(0, Math.sin(time * 5 + i)), -19.2);
        g.rotation.y = 1.2 * Math.sin(time * 1.5 + i);
      }
      wings.forEach((w, j) => (w.rotation.z = (j ? 1 : -1) * (flying ? Math.sin(time * 30) : -0.98)));
    });
  };
}
