// Character rigs shared by Mi Tower and Ślubna przymiarka.
function createCharacters(THREE, canvasTex, std, trimMat) {
const TAU = Math.PI * 2, V2 = THREE.Vector2;
const rand = (a, b) => a + Math.random() * (b - a);
const UMB_TEX = canvasTex(256, 16, (g, w) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff4f9a'; g.fillRect(i * w / 8, 0, w / 8, 16); } });
const cHole = std(0x0b0d1c, 1);
const cSilver = std(0xd0d6e0, 0.25, { metalness: 0.8 });
const cSkin = std(0xf3dcc0, 0.7), cWhite = std(0xfbfaf6, 0.6), cBlack = std(0x111111, 0.3);
const cGreen = std(0x3f7d4a, 0.8), cHat = std(0x5d7a3e, 0.85), cBoot = std(0x5a3a22, 0.7), cFeather = std(0xd9483a, 0.6);
const cap = (r, l, mat, x1, y1, z1, x2, y2, z2) => {
  const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), d = b.clone().sub(a);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 8), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
};
const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
const cocoa = new THREE.MeshBasicMaterial({ color: 0x362231 });
const cream = new THREE.MeshBasicMaterial({ color: 0xfff9e9 });
const peach = std(0xff9a86),
  honey = std(0xffbf39),
  umber = std(0x653123);
const line = (material, r, ...points) =>
  new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 8, r, 5),
    material
  );
const bead = (mat, x, y, z, w, h = w, d = w) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
};
// Static parts share a vertex-coloured mesh per joint. Leave textured cloth and moving eyes separate.
const solid = std(0xffffff, 0.78, { vertexColors: true });
const paint = new THREE.MeshBasicMaterial({ vertexColors: true });
const contour = new THREE.MeshBasicMaterial({ color: 0x552c36, side: THREE.BackSide });
function inkEdge(parent, object, width) {
  const edge = new THREE.Mesh(object.geometry, contour);
  edge.position.copy(object.position);
  edge.rotation.copy(object.rotation);
  edge.scale.copy(object.scale).multiplyScalar(width);
  parent.add(edge);
}
function joinDetails(parent) {
  for (const material of [solid, paint]) {
    const parts = parent.children.filter(
      (o) =>
        o.isMesh &&
        o.material.side === THREE.FrontSide &&
        !o.material.map &&
        !o.material.vertexColors &&
        Boolean(o.material.isMeshBasicMaterial) === (material === paint)
    );
    if (parts.length < 2) continue;
    const points = [],
      normals = [],
      colors = [],
      index = [];
    const v = new THREE.Vector3(),
      normal = new THREE.Matrix3();
    for (const obj of parts) {
      obj.updateMatrix();
      normal.getNormalMatrix(obj.matrix);
      const { position, normal: n } = obj.geometry.attributes;
      const offset = points.length / 3,
        tint = obj.material.color;
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(obj.matrix).toArray(points, points.length);
        v.fromBufferAttribute(n, i).applyNormalMatrix(normal).toArray(normals, normals.length);
        colors.push(tint.r, tint.g, tint.b);
      }
      if (obj.geometry.index) for (const i of obj.geometry.index.array) index.push(offset + i);
      else for (let i = 0; i < position.count; i++) index.push(offset + i);
      obj.removeFromParent();
    }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(index);
    for (const [name, values] of [
      ['position', points],
      ['normal', normals],
      ['color', colors],
    ])
      geo.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
    parent.add(new THREE.Mesh(geo, material));
  }
}
function expressionEyes(head, x, y, z, size, lashes = false) {
  const lids = new THREE.Group(),
    pupils = new THREE.Group();
  head.add(lids);
  lids.add(pupils);
  lids.position.set(0, y, z);
  lids.rotation.x = lashes ? -0.46 : -0.16;
  for (const s of [-1, 1]) {
    const center = s * x;
    lids.add(
      bead(cocoa, center, 0, 0, size * 0.8, size, size * 0.46),
      bead(cream, center, 0, size * 0.06, size * 0.72, size * 0.91, size * 0.47)
    );
    pupils.add(
      bead(cocoa, center - s * 0.07 * size, 0, size * 0.43, size * 0.4, size * 0.59, size * 0.21),
      bead(cream, center - 0.17 * size, 0.27 * size, size * 0.63, size * 0.125)
    );
    if (lashes)
      for (let j = 0; j < 2; j++)
        lids.add(
          line(
            cocoa,
            size * 0.052,
            [center + s * 0.52 * size, (0.34 + j * 0.25) * size, 0],
            [center + s * (1.17 - 0.22 * j) * size, (0.65 + j * 0.37) * size, 0]
          )
        );
  }
  joinDetails(lids);
  joinDetails(pupils);
  return (time, look = 0, happy = false) => {
    const phase = time % 3.78;
    const blink = phase < 0.19 ? Math.sin((phase * Math.PI) / 0.19) ** 2 : 0;
    lids.scale.y = (happy ? 0.78 : 1) * (1 - 0.94 * blink);
    pupils.position.x = size * 0.22 * look;
    pupils.position.y = size * (happy ? 0.1 : -0.035);
  };
}
function softProfile(material, profile, segments = 22) {
  return new THREE.Mesh(
    new THREE.LatheGeometry(
      profile.map(([r, y]) => new V2(r, y)),
      segments
    ),
    material
  );
}
// A single continuous surface from the back of the head to the rounded muzzle.
function roundHead(head, blond = false) {
  const profile = [
    [-0.395, 0.11, 0.004, 0.005],
    [-0.34, 0.1, 0.197, 0.213],
    [-0.24, 0.106, 0.315, 0.334],
    [-0.09, 0.1, 0.392, 0.412],
    [0.075, 0.098, 0.404, 0.425],
    [0.205, 0.07, 0.372, 0.398],
    [0.3, 0.022, 0.337, 0.343],
    [0.39, -0.029, 0.314, 0.295],
    [0.5, -0.06, 0.312, 0.264],
    [0.625, -0.059, 0.275, 0.246],
    [0.735, -0.054, 0.199, 0.197],
    [0.805, -0.048, 0.104, 0.113],
    [0.83, -0.044, 0, 0],
  ];
  const geo = new THREE.PlaneGeometry(1, 1, 24, profile.length - 1);
  const pos = geo.attributes.position;
  profile.forEach(([z, y, w, h], j) => {
    for (let i = 0; i <= 24; i++) {
      const a = (i * Math.PI) / 12;
      pos.setXYZ(25 * j + i, -w * Math.sin(a), y - h * Math.cos(a), z);
    }
  });
  // The seam runs along the underside.
  geo.computeVertexNormals();
  const snout = new THREE.Mesh(geo, cWhite);
  head.add(snout);
  inkEdge(head, snout, 1.017);
  for (const s of [-1, 1]) {
    const ear = softProfile(
      cWhite,
      [
        [0.045, 0],
        [0.104, 0.086],
        [0.105, 0.157],
        [0.075, 0.237],
        [0.025, 0.313],
        [0.004, 0.324],
      ],
      14
    );
    ear.position.set(0.194 * s, 0.345, -0.062);
    ear.rotation.z = -s * 0.32;
    ear.scale.z = 0.72;
    head.add(ear);
    const inside = bead(peach, 0.254 * s, 0.524, 0.004, 0.05, 0.099, 0.022);
    inside.rotation.z = -s * 0.32;
    head.add(inside);
    const cheek = bead(peach, s * 0.274, 0.079, 0.367, 0.064, 0.043, 0.027);
    cheek.rotation.y = s * 0.75;
    head.add(cheek);
    if (!blond) head.add(line(cocoa, 0.009, [s * 0.096, 0.395, 0.279], [s * 0.146, 0.421, 0.232], [s * 0.208, 0.404, 0.205]));
  }
  const blink = expressionEyes(head, 0.144, 0.261, 0.339, 0.099, true);
  if (blond) {
    for (let j = -3; j <= 3; j++) {
      const lock = bead(j % 2 ? honey : cClasp, j * 0.058, 0.469 - 0.005 * j * j, 0.249 - 0.008 * j * j, 0.065, 0.148, 0.077);
      lock.rotation.set(-0.42, 0, 0.33 + 0.03 * j);
      head.add(lock);
      head.add(
        line(
          cream,
          0.005,
          [lock.position.x - 0.045, lock.position.y + 0.087, lock.position.z + 0.024],
          [lock.position.x - 0.018, lock.position.y + 0.036, lock.position.z + 0.06],
          [lock.position.x + 0.013, lock.position.y - 0.029, lock.position.z + 0.077]
        )
      );
    }
    const flower = std(0xf55c8a);
    for (let i = 0; i < 5; i++)
      head.add(
        bead(
          flower,
          0.234 + 0.07 * Math.sin((i * TAU) / 5),
          0.448 + 0.07 * Math.cos((i * TAU) / 5),
          0.25,
          0.049,
          0.051,
          0.035
        )
      );
    head.add(bead(honey, 0.234, 0.448, 0.281, 0.046));
  }
  joinDetails(head);
  return blink;
}
function buildSnufkin() {
  const g = new THREE.Group(),
    up = new THREE.Group();
  g.add(up);
  for (const s of [-1, 1]) {
    const knee = s < 0 ? 0.203 : 0.139;
    const boot = bead(cBoot, s * 0.119, 0.114, 0.538, 0.085, 0.127, 0.081);
    boot.rotation.set(0.51, 0, -s * 0.2);
    g.add(
      cap(0.058, 0, cGreen, s * 0.083, 0.116, 0.05, s * 0.101, knee, 0.258),
      cap(0.055, 0, cGreen, s * 0.101, knee, 0.258, s * 0.112, 0.092, 0.465),
      bead(cBoot, s * 0.112, 0.079, 0.464, 0.071, 0.072, 0.091),
      boot
    );
  }
  const coat = softProfile(cGreen, [
    [0, 0.047],
    [0.204, 0.047],
    [0.216, 0.084],
    [0.211, 0.148],
    [0.174, 0.34],
    [0.157, 0.454],
    [0.161, 0.59],
    [0.176, 0.68],
    [0.155, 0.73],
    [0.08, 0.78],
    [0, 0.78],
  ]);
  coat.scale.z = 0.82;
  up.add(coat);
  const head = new THREE.Group();
  head.position.y = 0.944;
  up.add(head);
  head.add(ball(0.241, cSkin, 0, 0, 0, 1, 0.99, 0.97), bead(cSkin, 0, -0.013, 0.231, 0.05, 0.044, 0.08));
  head.add(ball(0.24, umber, 0, 0.012, -0.029, 1.09, 0.96, 0.98));
  const blink = expressionEyes(head, 0.085, 0.029, 0.212, 0.048);
  for (const s of [-1, 1]) {
    head.add(bead(peach, s * 0.147, -0.028, 0.182, 0.046, 0.026, 0.024));
    for (let j = 0; j < 3; j++) {
      const lock = bead(umber, s * (0.184 + 0.021 * j), 0.063 - j * 0.046, 0.122 - 0.038 * j, 0.054, 0.107, 0.06);
      lock.rotation.z = s * 0.45;
      head.add(lock);
    }
  }
  const brim = softProfile(
    cHat,
    [
      [0, 0],
      [0.25, -0.012],
      [0.391, -0.026],
      [0.435, -0.012],
      [0.437, 0.012],
      [0.368, 0.024],
      [0, 0.021],
    ],
    32
  );
  brim.position.y = 0.137;
  const edge = brim.geometry.attributes.position;
  for (let i = 0; i < edge.count; i++) edge.setY(i, edge.getY(i) + 0.51 * edge.getX(i) ** 2 + 0.049 * edge.getX(i));
  brim.geometry.computeVertexNormals();
  const hat = softProfile(cHat, [
    [0.252, 0.143],
    [0.225, 0.222],
    [0.196, 0.29],
    [0.143, 0.439],
    [0.102, 0.555],
    [0.06, 0.64],
    [0.006, 0.69],
  ]);
  const tip = hat.geometry.attributes.position;
  for (let i = 0; i < tip.count; i++) {
    const t = tip.getY(i) - 0.143;
    tip.setXYZ(i, tip.getX(i) - 0.85 * t * t, tip.getY(i) - 0.34 * t * t, tip.getZ(i) - 0.15 * t);
  }
  hat.geometry.computeVertexNormals();
  inkEdge(head, brim, 1.028);
  inkEdge(head, hat, 1.024);
  head.add(
    brim,
    hat,
    softProfile(cGreen, [
      [0.254, 0.166],
      [0.225, 0.245],
    ])
  );
  const feather = bead(cFeather, 0.245, 0.385, -0.028, 0.068, 0.181, 0.027);
  feather.rotation.z = -0.49;
  head.add(feather);
  head.add(line(honey, 0.009, [0.153, 0.209, 0.017], [0.219, 0.377, 0.006], [0.305, 0.499, -0.009]));
  const scarf = ball(0.177, honey, 0, 0.739, 0, 1, 0.36, 0.91);
  up.add(scarf);
  const knot = bead(honey, -0.113, 0.586, 0.133, 0.045, 0.147, 0.033);
  knot.rotation.z = -0.29;
  up.add(knot, bead(honey, -0.084, 0.714, 0.141, 0.064, 0.053, 0.045));
  for (const [y, z] of [[0.58, 0.133], [0.44, 0.13], [0.3, 0.149]]) up.add(bead(cClasp, 0, y, z, 0.018));
  const harm = new THREE.Mesh(new THREE.BoxGeometry(0.251, 0.062, 0.064), cSilver);
  harm.position.set(0, -0.093, 0.24);
  head.add(harm);
  for (let j = -4; j <= 4; j++) head.add(bead(cocoa, 0.022 * j, -0.092, 0.271, 0.0065, 0.012, 0.005));
  for (const s of [-1, 1]) {
    up.add(
      cap(0.052, 0, cGreen, s * 0.148, 0.669, 0, s * 0.199, 0.57, 0.095),
      cap(0.049, 0, cGreen, s * 0.199, 0.57, 0.095, s * 0.13, 0.809, 0.22)
    );
    head.add(bead(cSkin, 0.127 * s, -0.111, 0.247, 0.05, 0.044, 0.042));
  }
  joinDetails(head);
  joinDetails(up);
  joinDetails(g);
  return { g, head, up, blink };
}
// The face follows the same curved surface as the head, including when Mi gets rounder.
function buildFace(M, outline) {
  const head = M.head = new THREE.Group();
  head.position.y = 1.223;
  const height = .343, depth = .366;
  const widthAt = y => .398 - .037 * y - .018 * y * y;
  function surface(x, y) {
    const v = y / height, u = x / widthAt(v);
    return depth * Math.sqrt(Math.max(0, 1 - u*u - v*v));
  }

  // Warm skin and soft cheeks, shaded at the vertices instead of a painted face.
  const shape = new THREE.SphereGeometry(1, 44, 26, -Math.PI / 2);
  const position = shape.attributes.position;
  const tint = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  const peach = new THREE.Color(0xffdfb8), shade = new THREE.Color(0xe98e68);
  const blush = new THREE.Color(0xff786b), color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), z = position.getZ(i), x = position.getX(i) * widthAt(y);
    position.setXYZ(i, x, height * y, depth * z);
    const cheek = Math.exp(-(((Math.abs(x)-.236)/.092)**2 + ((y+.255)/.189)**2));
    const shadow = .45 * (1 - z) + .46 * y*y;
    color.copy(peach).lerp(shade, Math.min(1, shadow)).lerp(blush, .84 * cheek * Math.max(0, z));
    tint.setXYZ(i, color.r, color.g, color.b);
  }
  shape.setAttribute('color', tint);
  M.skinMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const skull = M.skull = new THREE.Mesh(shape, M.skinMat);
  head.add(skull);
  outline(skull, 1.022);
  const earMat = new THREE.MeshBasicMaterial({ color: 0xffc28f });
  for (const s of [-1, 1]) {
    const ear = ball(.061, earMat, s*.393, -.04, 0, .8, 1, .62);
    head.add(ear);
    outline(ear, 1.08);
  }

  // Taper the nose towards a gently upturned tip. Keep the contour on its underside.
  const nose = new THREE.LatheGeometry([
    new V2(.061, 0), new V2(.043, .055), new V2(.024, .093), new V2(.011, .107), new V2(0, .111)
  ], 20);
  const p = nose.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i), under = p.getZ(i);
    p.setXYZ(i, p.getX(i) * .84, -.062 + .34*t - under*.57, .339 + t);
    color.copy(peach).lerp(shade, .03 + 1.4*t + Math.max(0, under)*7);
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  nose.setAttribute('color', colors);
  skull.add(new THREE.Mesh(nose, M.skinMat));

  // Each feature is a strip on the skull. All strips share one dynamic mesh.
  const segments = 16;
  const indices = [], palette = [];
  const ink = 0x41232b;
  function strip(rgb, lift, layers = 1) {
    const first = palette.length / 3;
    color.set(rgb);
    for (let i = 0; i <= segments; i++) {
      for (let j = 0; j <= layers; j++) {
        const k = palette.length / 3, n = k + layers + 1;
        palette.push(color.r, color.g, color.b);
        if (i < segments && j < layers) indices.push(k, n, k+1, k+1, n, n+1);
      }
    }
    return (i, x, bottom, top) => {
      for (let j = 0; j <= layers; j++) {
        const y = bottom + (top - bottom) * j / layers;
        vertices.setXYZ(first + i * (layers+1) + j, x, y, surface(x,y) + lift);
      }
    };
  }
  const eyes = [-1, 1].map(side => ({
    side, cx: side * .139,
    rim: strip(0x67332b, .004, 5), white: strip(0xfffbee, .008, 5),
    pupil: strip(0x371f25, .011, 4), glint: strip(0xffffff, .014),
    upper: strip(ink, .017), brow: strip(0x753527, .005)
  }));
  const mouth = strip(0x602332, .005, 4), tongue = strip(0xff8279, .008, 2), smile = strip(ink, .011);
  const noseLine = strip(0xb36249, .006);
  const columns = Array.from({length: segments + 1}, (_, i) => -Math.cos(Math.PI * i / segments));
  const features = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array(palette.length), 3);
  vertices.setUsage(THREE.DynamicDrawUsage);
  features.setIndex(indices);
  features.setAttribute('color', new THREE.Float32BufferAttribute(palette, 3));
  features.setAttribute('position', vertices);
  features.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,0,.3), .34);
  skull.add(new THREE.Mesh(features, new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.DoubleSide })));
  for (let i = 0; i <= segments; i++) {
    const t = columns[i], y = -.09 + .022*t*t + .003*t;
    noseLine(i, .039*t, y-.0035*(1-t*t), y+.0035*(1-t*t));
  }

  const poses = {
    smile:   { eyes: .93, lid: .005, brow: 0,     tilt: .006, wide: .095, open: 0,    curve: .033, wink: 0 },
    sly:     { eyes: .8,  lid: .02,  brow: -.008, tilt: .016, wide: .102, open: 0,    curve: .031, wink: 0, smirk: 1 },
    cheeky:  { eyes: .76, lid: .038, brow: -.012, tilt: .021, wide: .1,   open: 0,    curve: .028, wink: 0 },
    grin:    { eyes: .91, lid: .017, brow: .003,  tilt: .01,  wide: .111, open: .079, curve: .021, wink: 0 },
    wink:    { eyes: .92, lid: .006, brow: .006,  tilt: .012, wide: .108, open: .045, curve: .028, wink: 1 },
    laugh:   { eyes: 0,   lid: 0,    brow: .006,  tilt: 0,    wide: .111, open: .089, curve: .023, wink: 0 },
    curious: { eyes: 1,   lid: 0,    brow: .019,  tilt: .012, wide: .063, open: 0,    curve: .018, wink: 0 },
    oh:      { eyes: 1.1, lid: 0,    brow: .024,  tilt: -.003,wide: .03,  open: .062, curve: -.022,wink: 0 }
  };
  const state = { ...poses.smile, smirk: 0 };
  let glance = 0, blinkIn = 2.85, lastBlink = 0, lastPose;
  const radius = .084;
  function eyeAxis(eye, t) {
    return -.006 + t*eye.tilt + eye.arch*(1-t*t);
  }
  // Clip a round pupil and its catchlight to both moving eyelids.
  function irisColumn(eye, draw, i, offset, y, half) {
    const t = offset / radius, axis = eyeAxis(eye, t);
    const gap = eye.height * Math.sqrt(Math.max(0, 1-t*t));
    const bottom = Math.min(axis + gap, Math.max(y - half, axis - gap));
    draw(i, eye.cx + offset, bottom, Math.max(bottom, Math.min(y + half, axis + gap)));
  }
  // A pose without a time step is a still for the album. Never capture a blink.
  M.expression = (name, dt, look = 0) => {
    const pose = poses[name], still = dt === undefined;
    let blink = 0;
    if (still) {
      lastPose = null;
    } else {
      blinkIn -= dt;
      if (blinkIn < 0) blinkIn = rand(2.6, 4.7);
      if (blinkIn < .18) blink = Math.sin(Math.PI * blinkIn / .18) ** 2;
      if (lastPose === pose && lastBlink === blink && glance === look) return;
      const ease = 1 - Math.exp(-16 * dt);
      let settled = true;
      for (const key in state) {
        const target = pose[key] ?? 0;
        const diff = target - state[key];
        if (Math.abs(diff) < .0001) state[key] = target;
        else {
          state[key] += diff * ease;
          settled = false;
        }
      }
      glance = Math.abs(look - glance) < .001 ? look : glance + (look - glance) * ease;
      lastPose = settled ? pose : null;
      lastBlink = blink;
    }
    const f = still ? pose : state;
    const smirk = f.smirk || 0;
    for (const eye of eyes) {
      const s = eye.side, cx = eye.cx;
      const aperture = (f.eyes - s*.09*smirk) * (1 - blink) * (s < 0 ? 1 - f.wink : 1);
      eye.height = aperture * .065;
      eye.tilt = s * f.tilt;
      eye.arch = .025*(1-aperture) - f.lid*aperture;
      const gaze = (still ? look : glance)*.031 - s*(.005 - smirk*.004);
      const py = -.003 - .47 * f.lid;
      for (let i = 0; i <= segments; i++) {
        const t = columns[i], arc = Math.sqrt(1-t*t);
        const x = cx + radius*t;
        const axis = eyeAxis(eye, t), gap = eye.height * arc;
        const top = axis + gap, bottom = axis - gap;
        eye.rim(i, cx+(radius+.005)*t, bottom-.005*arc, top+.005*arc);
        eye.white(i, x, bottom, top);
        eye.upper(i, x, top-.007*arc, top+.008*arc);
        const lift = smirk * (s < 0 ? .022 + .009*arc : -.014);
        const y = .091 + f.brow + .023*(1-t*t) + (t+.65)*eye.tilt + lift;
        eye.brow(i, x, y-.008*arc, y+.008*arc);
        irisColumn(eye, eye.pupil, i, gaze+.039*t, py, .047*arc);
        irisColumn(eye, eye.glint, i, gaze-.013+.012*t, py+.018, .012*arc);
      }
    }
    const round = Math.max(0, f.curve / poses.oh.curve);
    for (let i = 0; i <= segments; i++) {
      const t = columns[i], arch = 1-t*t;
      const x = f.wide*t + .012*smirk;
      const profile = arch + round*(Math.sqrt(arch)-arch);
      const top = -.12 - f.curve*profile + f.tilt*t + .012*smirk*t*t*t;
      const bottom = top - f.open*profile;
      mouth(i, x, bottom, top);
      tongue(i, x, bottom + f.open*arch*.09, bottom + f.open*arch*(.09 + arch*.42*(1-round)));
      smile(i, x, top-.006*Math.sqrt(arch), top+.006*Math.sqrt(arch));
    }
    vertices.needsUpdate = true;
  };
  M.expression('smile');
  return head;
}

function buildMi() {
  const M = {};
  const root = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group();
  spin.position.y = 0.8; body.position.y = -0.8; root.add(spin); spin.add(body);
  const skin = std(0xffce98, 0.65);
  const dressMat = std(0xf52218, 0.65), dark = std(0x1c1a22, 0.35);
  const cast = o => { o.traverse(c => { if (c.isMesh) c.castShadow = true; }); return o; };

  const legGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.3, 8); legGeo.translate(0, -0.15, 0);
  const shoeGeo = new THREE.SphereGeometry(0.104, 12, 8);
  const mkLeg = x => { const g = new THREE.Group(); g.position.set(x, 0.33, 0); const s = new THREE.Mesh(shoeGeo, dark); s.scale.set(1, 0.7, 1.45); s.position.set(0, -0.29, 0.015); g.add(new THREE.Mesh(legGeo, dark), s); body.add(g); return g; };
  M.legL = mkLeg(-0.1); M.legR = mkLeg(0.1);

  const prof = [new V2(0, 0.34), new V2(0.43, 0.34), new V2(0.445, 0.37), new V2(0.37, 0.5), new V2(0.26, 0.74), new V2(0.17, 0.91), new V2(0.12, 0.97), new V2(0, 0.985)];
  M.dress = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), dressMat); body.add(M.dress);
  // round full tummy, only shown after Mama Muminka has fed her
  M.belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 16), dressMat); M.belly.position.set(0, 0.56, 0.05); M.belly.visible = false; body.add(M.belly);

  // Rounded sleeve ends meet at the elbow, even with a hand tucked against the waist.
  const upper = new THREE.CapsuleGeometry(.064, .18, 4, 12).translate(0, -.09, 0);
  const cuff = new THREE.LatheGeometry([
    new V2(.049, -.142), new V2(.069, -.137), new V2(.07, -.122),
    new V2(.061, -.115), new V2(.064, 0)
  ], 12);
  function mkArm(side) {
    const arm = new THREE.Mesh(upper, dressMat);
    arm.position.set(side*.15, .86, 0);
    arm.rotation.z = side*.5;
    const elbow = arm.elbow = new THREE.Mesh(cuff, dressMat);
    elbow.position.y = -.18;
    const wrist = arm.wrist = new THREE.Group();
    wrist.position.y = -.123;
    wrist.add(bead(skin, 0, -.044, 0, .061, .07, .045));
    wrist.add(bead(skin, -.053*side, -.049, .019, .026, .046, .026));
    for (let i = -1; i <= 1; i++) {
      const finger = bead(skin, i*.035, -.088, .003, .023, .054-.009*i*i, .031);
      finger.rotation.z = .12*i;
      wrist.add(finger);
    }
    joinDetails(wrist);
    elbow.add(wrist);
    arm.add(elbow);
    body.add(arm);
    return arm;
  }
  M.armL = mkArm(-1); M.armR = mkArm(1);
  M.setSleeves = material => {
    M.armL.material = M.armR.material = M.armL.elbow.material = M.armR.elbow.material = material;
  };

  const edgeMat = new THREE.MeshBasicMaterial({ color:0x50202a, side:THREE.BackSide });
  function outline(obj, scale=1.026) {
    const edge = new THREE.Mesh(obj.geometry,edgeMat);
    edge.scale.setScalar(scale);obj.add(edge);
  }
  outline(M.dress,1.04);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(.426,.018,6,36),dark);
  hem.rotation.x=Math.PI/2;hem.position.y=.35;M.dress.add(hem);
  for(const side of [-1,1]){
    const collar=ball(.096,dark,.082*side,.855,0,1.25,.84,2.1);
    collar.rotation.z=side*.28;M.dress.add(collar);
  }
  const head = buildFace(M, outline);
  body.add(head);

  // Swept copper strands with inked roots and hand-drawn highlights.
  function hairTexture(bun) {
    return canvasTex(512,256,(g,w,h)=>{
      g.scale(.5,.5);w*=2;h*=2;
      const wash=g.createLinearGradient(0,0,0,h);
      const palette=bun?['#a82c16','#ff9b23','#f86310','#9e1d0c']:['#b8300b','#ff9220','#f86810','#c63109'];
      palette.forEach((c,i)=>wash.addColorStop([0,.31,.62,1][i],c));
      g.fillStyle=wash;g.fillRect(0,0,w,h);
      for(let j=-2;j<25;j++){
        const x=j*46.55+12*Math.sin(4*j), sweep=(bun?59:31)+18*Math.cos(2*j);
        for(const [width,color,offset] of [[j%4?4:10,'#791f12ba',0],[j%3?6:15,'#ffcf5180',14]]){
          g.strokeStyle=color;g.lineWidth=width;g.beginPath();
          g.moveTo(x+offset,-2);
          g.bezierCurveTo(x+sweep+offset,164,x+sweep+offset,399,x+offset,h+2);g.stroke();
        }
        g.fillStyle='#ffdc7499';g.beginPath();
        g.ellipse(x+sweep*.7,155+Math.sin(j*.5)*35,6,14+10*Math.sin(j*3),-.1,0,TAU);g.fill();
      }
      g.fillStyle='#6b1f13';g.fillRect(0,h-6,w,6);
    });
  }
  const capGeo=new THREE.PlaneGeometry(1,1,44,14);
  const coords=capGeo.attributes.position,uv=capGeo.attributes.uv;
  for(let i=0;i<coords.count;i++){
    const a=(uv.getX(i)-.5)*TAU, t=1-uv.getY(i);
    const arc=1.51-.53*Math.cos(a)+.065*Math.cos(2*a)+.013*Math.cos(11*a);
    const v=t*arc;
    const r=Math.sin(v)*(1+.008*Math.cos(9*a));
    coords.setXYZ(i,.42*r*Math.sin(a),.365*Math.cos(v),.405*r*Math.cos(a)-.024);
  }
  capGeo.computeVertexNormals();
  const capHair=new THREE.Mesh(capGeo,std(0xffffff,.82,{map:hairTexture(false),emissive:0x410a00}));head.add(capHair);outline(capHair,1.021);
  const bunG=M.bun=new THREE.Group();bunG.position.set(0,.321,-.048);head.add(bunG);
  const bunGeo=new THREE.LatheGeometry([[.04,0],[.077,.052],[.163,.095],[.209,.162],[.21,.231],[.185,.31],[.141,.379],[.09,.434],[.05,.462],[.016,.47],[0,.47]].map(v=>new V2(...v)),32);
  const locks=bunGeo.attributes.position;
  for(let i=0;i<locks.count;i++){
    const y=locks.getY(i);
    locks.setXYZ(i,locks.getX(i)-.48*y*y,y,locks.getZ(i)-.17*y);
  }
  bunGeo.computeVertexNormals();
  const bun=new THREE.Mesh(bunGeo,std(0xffffff,.8,{map:hairTexture(true)}));
  bunG.add(bun);outline(bun,1.03);
  const band=new THREE.Mesh(new THREE.TorusGeometry(.09,.029,6,20),dressMat);
  band.rotation.x=Math.PI/2;band.position.y=.056;bunG.add(band);

  // umbrella (power-up)
  const umb = M.umb = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 6, 0, TAU, 0, 1.05), std(0xffffff, 0.6, { map: UMB_TEX, side: THREE.DoubleSide }));
  canopy.position.y = 0.55;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), dark); handle.position.y = 0;
  umb.add(canopy, handle); umb.position.set(0.22, 1.5, 0); umb.visible = false; body.add(umb);

  // fire light
  M.light = new THREE.PointLight(0xff7a2a, 0, 9, 2); M.light.position.y = 1; root.add(M.light);

  // ice cube (game over)
  M.ice = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.4), std(0xbfeaff, 0.05, { transparent: true, opacity: 0.5, emissive: 0x3a8ac0, emissiveIntensity: 0.4 }));
  M.ice.position.y = 1.05; M.ice.visible = false; root.add(M.ice);

  M.root = root; M.spin = spin; M.body = body;
  M.phase = 0; M.fat = 0; M.bunA = 0; M.bunV = 0; M.squash = 0; M.squashV = 0;
  cast(body);
  return M;
}
function buildMoomin(blond = false) {
  // leans out of a round window in the tower wall and waves
  const g = new THREE.Group(),
    up = new THREE.Group();
  g.add(up);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), blond ? std(0x398581) : cHole);
  hole.position.z = 0.02;
  g.add(hole);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 8, 28), trimMat);
  frame.position.z = 0.04;
  g.add(frame);
  const head = new THREE.Group();
  head.position.set(0, 0.05, 0.2);
  up.add(head);
  head.scale.setScalar(0.81);
  const blink = roundHead(head, blond);
  if (blond) {
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14;
      g.add(bead(honey, 0.64 * Math.sin(a), 0.64 * Math.cos(a), 0.105, 0.026));
    }
    joinDetails(g);
  }
  up.add(ball(0.317, cWhite, 0, -0.377, 0.075, 1, 0.95, 0.81));
  const arm = new THREE.Group();
  arm.position.set(0.245, -0.323, 0.18);
  up.add(arm);
  arm.add(cap(0.084, 0, cWhite, 0, 0, 0, 0.172, 0.42, 0.05));
  if (blond) {
    const bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.021, 7, 18), cClasp);
    bracelet.position.set(0.13, 0.324, 0.039);
    bracelet.rotation.set(Math.PI / 2, -0.26, 0);
    arm.add(bracelet);
  }
  arm.add(bead(cWhite, 0.17, 0.43, 0.05, 0.083, 0.1, 0.082));
  return { g, head, up, arm, blink };
}
const STRIPE_TEX = canvasTex(256, 16, (g, w) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#fbfaf6' : '#d8323c'; g.fillRect(i * w / 14, 0, w / 14 + 1, 16); } });
const cApron = std(0xffffff, 0.75, { map: STRIPE_TEX, side: THREE.DoubleSide }), cBag = std(0x1b1b22, 0.35), cClasp = std(0xe8c050, 0.3, { metalness: 0.8 });
const cPlate = std(0xf4f0e6, 0.3), cPancake = std(0xd9973e, 0.7), cJam = std(0xc0182a, 0.25, { emissive: 0x400008, emissiveIntensity: 0.4 });
function buildMamma() {
  // Mama Muminka: pear-shaped white Moomin, red-striped apron, black handbag, plate of pancakes held out for Mi
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  const prof = [
    [0.001, 0.2],
    [0.32, 0.22],
    [0.47, 0.36],
    [0.55, 0.62],
    [0.53, 0.9],
    [0.45, 1.15],
    [0.36, 1.36],
    [0.24, 1.52],
    [0.001, 1.58],
  ].map(([r, y]) => new V2(r, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), cWhite);
  body.add(torso);
  inkEdge(body, torso, 1.009);
  // apron: front slice of the same lathe, a hair larger, from the hem up to the chest
  body.add(
    new THREE.Mesh(
      new THREE.LatheGeometry(
        prof.slice(1, 6).map((v) => new V2(v.x * 1.03 + 0.012, v.y)),
        18,
        -1.05,
        2.1
      ),
      cApron
    )
  );
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.014, 6, 32), std(0xd8323c, 0.6));
  tie.rotation.x = Math.PI / 2;
  tie.position.y = 0.98;
  body.add(tie);
  for (const s of [-1, 1]) body.add(ball(0.07, cApron, s * 0.08, 0.98, -0.53, 1.2, 0.8, 0.6));
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.02);
  body.add(head);
  const blink = roundHead(head);
  const piping = std(0xd8323c);
  body.add(
    softProfile(
      piping,
      [
        [0.463, 1.112],
        [0.474, 1.155],
        [0.47, 1.168],
      ],
      28
    )
  );
  body.add(line(piping, 0.024, [-0.17, 0.82, 0.545], [0, 0.77, 0.564], [0.17, 0.82, 0.545]));
  for (const s of [-1, 1]) {
    const loop = bead(piping, s * 0.117, 0.982, -0.544, 0.142, 0.082, 0.054);
    loop.rotation.z = s * 0.37;
    body.add(loop);
    body.add(line(piping, 0.031, [0, 0.969, -0.565], [s * 0.078, 0.85, -0.587], [s * 0.129, 0.684, -0.568]));
  }
  joinDetails(body);
  const mkLeg = (s) => {
    const l = new THREE.Group();
    l.position.set(s * 0.21, 0.32, 0);
    l.add(cap(0.1, 0, cWhite, 0, 0, 0, 0, -0.18, 0), ball(0.12, cWhite, 0, -0.26, 0.06, 1, 0.55, 1.4));
    g.add(l);
    return l;
  };
  const mkArm = (s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.44, 1.2, 0.04);
    a.add(cap(0.075, 0, cWhite, 0, 0, 0, s * 0.06, -0.38, 0));
    body.add(a);
    return a;
  };
  const legL = mkLeg(-1),
    legR = mkLeg(1),
    armL = mkArm(-1),
    armR = mkArm(1);
  // the handbag never leaves her arm
  const bag = new THREE.Group();
  bag.position.set(-0.07, -0.5, 0.02);
  armL.add(bag);
  const box = softProfile(cBag, [
    [0, -0.262],
    [0.165, -0.262],
    [0.2, -0.228],
    [0.194, -0.148],
    [0.155, -0.028],
    [0.133, -0.012],
    [0, -0.012],
  ]);
  box.scale.z = 0.53;
  bag.add(box);
  bag.add(line(cClasp, 0.011, [-0.148, -0.038, 0.036], [0, -0.037, 0.086], [0.148, -0.038, 0.036]));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 16, Math.PI), cBag);
  handle.position.y = 0.01;
  bag.add(handle);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.02), cClasp);
  clasp.position.set(0, -0.02, 0.06);
  bag.add(clasp);
  clasp.position.z = 0.087;
  joinDetails(bag);
  // plate held out level in the other hand (counter-rotated every frame)
  const plate = new THREE.Group();
  plate.position.set(0.06, -0.46, 0);
  plate.rotation.order = 'ZYX';
  armR.add(plate);
  plate.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.03, 22), cPlate));
  const food = new THREE.Group();
  plate.add(food);
  for (let i = 0; i < 3; i++) {
    const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 18), cPancake);
    pc.position.set(rand(-0.015, 0.015), 0.04 + i * 0.042, rand(-0.015, 0.015));
    food.add(pc);
  }
  food.add(ball(0.117, cJam, 0, 0.151, 0, 1, 0.22, 1));
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3;
    food.add(bead(cJam, 0.056 * Math.cos(a), 0.186, 0.056 * Math.sin(a), 0.044));
    const crust = new THREE.Mesh(new THREE.TorusGeometry(0.164, 0.011, 5, 20), cBoot);
    crust.rotation.x = Math.PI / 2;
    crust.position.y = 0.054 + i * 0.042;
    food.add(crust);
  }
  joinDetails(food);
  g.add(cap(0.04, 0, cWhite, 0, 0.42, -0.5, 0, 0.3, -0.76), ball(0.07, cWhite, 0, 0.28, -0.8));
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return { g, body, head, legL, legR, armL, armR, plate, food, blink };
}
return { buildMi, buildMamma, buildSnufkin, buildMoomin, cBlack, ball, cap };
}

function hatifnatParts(THREE) {
  // slim sock/mushroom-stalk silhouette with a ragged hem
  const prof = [[0.24, 0], [0.225, 0.06], [0.2, 0.3], [0.185, 0.7], [0.178, 1.1]].map(([r, y]) => new THREE.Vector2(r, y));
  for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.001, 0.178 * Math.cos(a)), 1.1 + 0.3 * Math.sin(a))); }
  const g = new THREE.LatheGeometry(prof, 28);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i); if (y > 0.15) continue;
    const a = Math.atan2(pos.getX(i), pos.getZ(i)), k = 1 - y / 0.15;
    pos.setY(i, y + k * 0.018 * Math.sin(a * 9));
  }
  g.computeVertexNormals();
  const hatFingerGeo = new THREE.CapsuleGeometry(0.024, 0.24, 3, 6);
  hatFingerGeo.translate(0, 0.14, 0);
  const hatEyeGeo = new THREE.SphereGeometry(0.062, 14, 10);
  return { hatBodyGeo: g, hatFingerGeo, hatEyeGeo };
}
