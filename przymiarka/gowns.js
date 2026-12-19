// A shared satin matcap keeps white cloth neutral under the coloured stage lights.
function buildGowns(T, dresses, room, { texture, mesh, oval, drum, group, batch }) {
  const tau = 2 * Math.PI;
  const satin = texture(128, 128, (g, w, h) => {
    const sheen = g.createRadialGradient(39, 26, 4, 48, 34, 101);
    ['#ffffff', '#f8f8ff', '#dcdff0', '#acadc6', '#767c9c'].forEach((c, i) => sheen.addColorStop(i / 4, c));
    g.fillStyle = sheen;
    g.fillRect(0, 0, w, h);
    const rim = g.createRadialGradient(64, 64, 52, 64, 64, 64);
    rim.addColorStop(0, '#fffaed00');
    rim.addColorStop(1, '#fffbf6ba');
    g.fillStyle = rim;
    g.fillRect(0, 0, w, h);
  });
  satin.wrapS = satin.wrapT = T.ClampToEdgeWrapping;
  const cloth = (color, map = null) => new T.MeshMatcapMaterial({ color, map, matcap: satin, side: T.DoubleSide });
  const silk = cloth(0xffffff),
    piping = cloth(0xced3e6);
  const pearl = cloth(0xffefcf);
  const stitches = ['#b58990', '#68938a', '#b58c5e', '#8382aa', '#b28a5e'];
  const boho = room === 4;
  const flax = boho && cloth(0xe4c499);
  const sage = boho && cloth(0x73936e);

  // Each room has a stitched motif. The repeat follows the shape of the hem.
  function lace(d, repeats) {
    const map = texture(128, 256, (g, w, h) => {
      const shade = g.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, '#d6d7e5');
      shade.addColorStop(0.3, '#fff');
      shade.addColorStop(0.59, ['ruffles', 'rose', 'petals'].includes(d.cut) ? '#d7d9e8' : '#fcfcff');
      shade.addColorStop(0.82, '#fff');
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      const thread = stitches[room];
      g.strokeStyle = thread;
      g.lineWidth = 2;
      for (const y of [204, 212, 228]) {
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(22, y + 23, 106, y + 23, 128, y);
        g.stroke();
      }
      g.fillStyle = thread;
      g.fillRect(0, 250, w, 2);
      for (let i = 0; i < 8; i++) {
        const x = 8 + i * 16;
        g.beginPath();
        g.arc(x, 219 + 16 * (1 - ((x - 64) / 64) ** 2), 3, 0, tau);
        g.fill();
      }
      g.save();
      g.translate(64, 191);
      if (boho) {
        // Knotted diamonds and paired olive branches on the woven overskirt.
        g.lineWidth = 3;
        for (const y of [-62, -38, -14]) {
          g.beginPath();
          g.moveTo(-64, y - 36);
          g.lineTo(0, y);
          g.lineTo(64, y - 36);
          g.stroke();
        }
        g.fillStyle = '#748861';
        for (const s of [-1, 1]) {
          for (let j = 0; j < 4; j++) {
            g.beginPath();
            g.ellipse(s * (9 + 13 * j), 5 - j * 7, 4, 10, s * (j % 2 ? 1.4 : 0.24), 0, tau);
            g.fill();
          }
        }
      } else if (room === 1) {
        for (const sign of [-1, 1]) {
          g.beginPath();
          g.moveTo(0, 20);
          g.quadraticCurveTo(5 * sign, -4, 37 * sign, -24);
          g.stroke();
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.ellipse(sign * (12 + 10 * i), -1 - 10 * i, 5, 12, sign * (i % 2 ? 1.4 : 0.26), 0, tau);
            g.fill();
          }
        }
      } else {
        const petals = [5, 0, 4, 8][room];
        for (let i = 0; i < petals; i++) {
          g.rotate(tau / petals);
          g.beginPath();
          if (room === 0) g.ellipse(0, -12, 7, 10, 0, 0, tau);
          else {
            g.moveTo(-5, -6);
            g.lineTo(0, room === 3 && i % 2 ? -32 : -24);
            g.lineTo(5, -6);
            g.closePath();
          }
          if (room === 3) g.fill();
          else g.stroke();
        }
      }
      g.restore();
      if (d.cut === 'sunburst' || d.cut === 'pearls') {
        for (let i = 0; i < 12; i++) {
          g.beginPath();
          g.arc((i * w) / 12, 88 + 50 * Math.sin((i * Math.PI) / 12), 3.2, 0, tau);
          g.fill();
        }
      }
    });
    map.repeat.x = repeats;
    map.wrapT = T.ClampToEdgeWrapping;
    return map;
  }

  function gown(d) {
    const g = new T.Group();
    const { cut, width: radius } = d;
    const folds = { rose: 12, ruffles: 16, sunburst: 20, petals: 8, pearls: 8, trumpet: 12 }[cut];
    const embroidered = cloth(d.color, lace(d, cut === 'trumpet' ? 8 : 12));

    // Radius/height pairs run from hem to waist. Only the draped layers lift and flare.
    function skirt(profile, material, scallop, lift = 0, train = 0) {
      const geometry = new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        96
      );
      const { position, uv } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const a = uv.getX(i) * tau;
        const t = 1 - uv.getY(i);
        const back = ((1 - Math.cos(a)) / 2) ** 4;
        const fold = Math.cos(folds * a + lift * t);
        const hem = 0.5 + 0.5 * Math.cos((folds / 2) * a + lift);
        const scale = 1 + t * (cut === 'sunburst' ? 0.09 : 0.055) * fold;
        position.setXYZ(
          i,
          position.getX(i) * scale,
          position.getY(i) + t * (scallop * hem - train * 0.26 * back),
          position.getZ(i) * scale - train * back * t
        );
      }
      geometry.computeVertexNormals();
      mesh(g, geometry, material, 0, 0, 0);
      return position;
    }
    const hem = cut === 'ruffles' ? 0.235 : 0.14;
    const train = cut === 'trumpet' ? 0.38 : cut === 'rose' ? 0.19 : 0;
    const profile = {
      rose: [
        [0.95, 0.27],
        [0.69, 0.52],
        [0.48, 0.663],
      ],
      ruffles: [
        [0.87, 0.34],
        [0.69, 0.49],
        [0.58, 0.61],
      ],
      sunburst: [
        [0.94, 0.31],
        [0.77, 0.49],
        [0.49, 0.65],
      ],
      petals: [
        [0.83, 0.28],
        [0.62, 0.48],
        [0.44, 0.64],
      ],
      pearls: [
        [1.01, 0.23],
        [0.96, 0.41],
        [0.8, 0.54],
        [0.58, 0.65],
      ],
      trumpet: [
        [0.85, 0.21],
        [0.49, 0.36],
        [0.43, 0.55],
        [0.42, 0.66],
      ],
    }[cut];
    const base = skirt(
      [[radius, hem], ...profile.map(([x, y]) => [x * radius, y]), [0.205, 0.74]],
      embroidered,
      0.048,
      0,
      train
    );
    if (cut === 'ruffles' || cut === 'petals') {
      const petals = cut === 'petals';
      for (const [j, y] of [0.35, 0.5].entries()) {
        const r = radius * (j ? 0.77 : 0.96);
        skirt(
          [
            [r, y],
            [r * 0.91, y + 0.076],
            [0.205, 0.75],
          ],
          j ? silk : embroidered,
          petals ? 0.15 : 0.04,
          petals ? j * Math.PI : 0
        );
      }
    }
    if (cut === 'rose') {
      const drape = skirt(
        [
          [radius * 0.94, 0.32],
          [radius * 0.83, 0.5],
          [0.209, 0.75],
        ],
        silk,
        0.17
      );
      for (let j = 0; j < 6; j++) {
        const k = j * 16 * 3;
        const bud = group(g, drape.getX(k), drape.getY(k), drape.getZ(k));
        bud.rotation.order = 'YXZ';
        bud.rotation.y = (tau * j) / 6;
        bud.rotation.x = -0.5;
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5;
          oval(bud, silk, Math.sin(a) * 0.051, Math.cos(a) * 0.051, 0.01, 0.044, 0.058, 0.033).rotation.z = -a;
        }
        oval(bud, pearl, 0, 0, 0.044, 0.037);
      }
    }
    if (cut === 'trumpet')
      skirt(
        [
          [0.374, 0.245],
          [0.274, 0.34],
          [0.226, 0.5],
        ],
        silk,
        0.093
      );
    if (cut === 'pearls') {
      // Interpolate on the pleats themselves so the pearl strand never disappears inside.
      const point = new T.Vector3(),
        next = new T.Vector3();
      for (let i = 0; i < 96; i++) {
        const k = i * (profile.length + 2) + 2;
        const t = ((i % 12) / 6 - 1) ** 2;
        point.fromBufferAttribute(base, k).lerp(next.fromBufferAttribute(base, k + 1), t);
        oval(g, pearl, point.x * 1.019, point.y, point.z * 1.019, i % 12 === 0 ? 0.042 : 0.03);
      }
    }
    const bodice = new T.CylinderGeometry(0.18, 0.207, 0.24, 24);
    mesh(g, bodice, silk, 0, 0.843, 0);
    drum(g, boho ? flax : piping, 0, 0.762, 0, 0.212, 0.066);
    if (boho) {
      // Tassels follow the actual cut of the hem, including its train.
      for (let j = 0; j < 24; j++) {
        const k = j * 4 * (profile.length + 2);
        const tassel = group(g, base.getX(k), base.getY(k), base.getZ(k));
        tassel.rotation.y = (j * tau) / 24;
        oval(tassel, flax, 0, 0, 0, 0.023);
        oval(tassel, silk, 0, -0.035, 0.006, 0.019, 0.045, 0.018);
        if (j % 2 === 0) {
          const sprig = group(g);
          sprig.rotation.y = (j * tau) / 24;
          oval(sprig, sage, -0.022, 0.758, 0.22, 0.053, 0.021, 0.015).rotation.z = -0.45;
          oval(sprig, silk, 0.024, 0.764, 0.222, 0.033);
        }
      }
    }
    for (let i = 0; i < 3; i++) oval(g, pearl, 0, 0.821 + i * 0.045, 0.206 - i * 0.005, 0.013);
    for (const s of [-1, 1]) {
      oval(g, silk, s * 0.17, 0.868, 0, 0.091, 0.09, 0.098);
      oval(g, silk, s * 0.133, 0.76, -0.239, 0.158, 0.095, 0.072).rotation.z = s * 0.27;
      const tail = oval(g, silk, s * 0.12, 0.61, -0.22 - radius * 0.25, 0.061, 0.202 + radius * 0.136, 0.036);
      tail.rotation.set(Math.atan(radius * 1.35), 0, s * 0.31);
    }
    oval(g, pearl, 0, 0.761, -0.29, 0.062);
    oval(g, pearl, 0, 0.761, 0.221, 0.046);
    batch(g);
    return g;
  }
  return { wardrobe: dresses.map(gown), silk };
}
