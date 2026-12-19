// Fixed shells, entrance curtains and mirror cues have independent visibility.
function buildFittings(T, salon, kit) {
  const {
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
  } = kit;
  const tau = Math.PI * 2;
  const velvet = texture(128, 512, (g, w, h) => {
    const dye = g.createLinearGradient(0, 0, w, 0);
    const [dark, base, sheen] = [
      ['#084652', '#127d86', '#46b3ae'],
      ['#174638', '#238566', '#71c990'],
      ['#461c53', '#92326b', '#e67396'],
      ['#262654', '#444584', '#8682d4'],
    ][salon.index];
    [dark, base, sheen, base, dark].forEach((c, i) => dye.addColorStop(i / 4, c));
    g.fillStyle = dye;
    g.fillRect(0, 0, w, h);
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#220d3899');
    shade.addColorStop(0.15, '#220d3800');
    shade.addColorStop(0.81, '#fff3c512');
    shade.addColorStop(1, '#220d3855');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = '#ffdb8d';
    g.lineWidth = 3;
    for (const y of [14, 470, 486]) g.fillRect(0, y, w, 4);
    for (const y of [22, 425]) {
      g.beginPath();
      g.moveTo(0, y);
      g.quadraticCurveTo(w / 2, y + 34, w, y);
      g.stroke();
      g.beginPath();
      g.moveTo(64, y + 15);
      g.lineTo(76, y + 24);
      g.lineTo(64, y + 36);
      g.lineTo(52, y + 24);
      g.fill();
    }
  });
  const cloth = mat(0xffffff, 0.87, { map: velvet, side: T.DoubleSide });

  // One continuous U around the booth, beginning at the left jamb. The other
  // path bridges the opening. The last two columns encode the outward normal.
  const sides = [],
    front = [];
  for (let i = 0; i < 4; i++) {
    const cx = i < 2 ? -1.24 : 1.24;
    const cz = i === 0 || i === 3 ? 1.12 : -1.12;
    for (let j = 0; j <= 6; j++) {
      const t = (-(i + j / 6) * tau) / 4;
      const nx = Math.sin(t),
        nz = Math.cos(t);
      sides.push([cx + nx * 0.38, cz + nz * 0.38, nx, nz]);
    }
    if (i === 3) break;
    const count = i === 1 ? 42 : 36;
    for (let j = 1; j < count; j++) {
      if (i === 1) sides.push([cx + (2.48 * j) / count, -1.5, 0, -1]);
      else sides.push([Math.sign(cx) * 1.62, cz * (1 - (2 * j) / count), Math.sign(cx), 0]);
    }
  }
  for (let j = 0; j <= 42; j++) front.push([-1.24 + (2.48 * j) / 42, 1.5, 0, 1]);

  function curtain(parent, b, path, swag = false) {
    const geometry = new T.PlaneGeometry(1, 1, path.length - 1, 3);
    const { position, uv } = geometry.attributes;
    path.forEach(([x, z, nx, nz], i) => {
      const fold = i / 6;
      const fullness = 0.5 - 0.5 * Math.cos(tau * fold);
      const hem = height(b.x + b.door * x, b.z + b.door * z) - b.y - 0.055;
      const bottom = swag ? 3.21 - 0.27 * Math.sin((Math.PI * i) / 21) ** 2 : hem;
      for (let j = 0; j <= 3; j++) {
        const v = j / 3;
        const pleat = (swag ? 0.024 : 0.013) + fullness * (0.036 + v * 0.029);
        const k = i + j * path.length;
        position.setXYZ(k, x + nx * pleat, 3.53 + (bottom - 3.53) * v, z + nz * pleat);
        uv.setXY(k, fold, 1 - v);
      }
    });
    geometry.computeVertexNormals();
    return mesh(parent, geometry, cloth, 0, 0, 0);
  }

  // A rounded brass canopy and a padded inset, shared by all the booths.
  const shape = new T.Shape();
  shape.moveTo(-1.24, -1.6);
  for (let i = 0; i < 4; i++) {
    const t = ((i - 1) * tau) / 4;
    shape.absarc(i < 2 ? 1.24 : -1.24, i === 0 || i === 3 ? -1.14 : 1.14, 0.46, t, t + tau / 4);
  }
  const cap = new T.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false, curveSegments: 5 });
  cap.rotateX(-Math.PI / 2);
  const boothCurtains = salon.booths.map((b) => {
    const g = prop(b);
    g.rotation.y = b.door === -1 ? Math.PI : 0;
    curtain(g, b, sides);
    curtain(g, b, front, true);
    mesh(g, cap, gold, 0, 3.45, 0);
    mesh(g, cap, wood, 0, 3.56, 0, 0.96, 0.65, 0.96);
    for (const s of [-1, 1]) {
      const x = s * 1.3;
      const y = height(b.x + b.door * x, b.z + b.door * 1.48) - b.y - 0.07;
      drum(g, gold, x, (y + 3.46) / 2, 1.48, 0.055, 3.46 - y);
      oval(g, gold, x, 3.65, 1.48, 0.1, 0.17, 0.1);
      oval(g, ivory, x, 2.99, 1.55, 0.082, 0.19, 0.067);
      oval(g, gold, s * 0.33, 3.38, 1.57, 0.29, 0.115, 0.08).rotation.z = s * 0.34;
    }
    flower(g, 0, 3.42, 1.58, 0.26, pink);
    batch(g);
    const door = curtain(g, b, front);
    door.visible = false;
    return door;
  });

  // A two-sided painted reflection. The sky and glints don't need a second camera.
  const reflection = texture(384, 576, (g, w, h) => {
    g.scale(1.5, 1.5);
    w /= 1.5;
    h /= 1.5;
    const sky = g.createLinearGradient(0, 0, 0, h);
    ['#305393', '#5bcce8', '#e7fff0', '#8ee8ea', '#496ba8'].forEach((c, i) => sky.addColorStop(i / 4, c));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff73';
    for (const [x, y] of [
      [14, 146],
      [215, 107],
      [128, 180],
    ]) {
      g.beginPath();
      g.moveTo(x - 69, y);
      g.bezierCurveTo(x - 49, y - 25, x - 40, y - 15, x - 25, y - 19);
      g.bezierCurveTo(x - 13, y - 61, x + 24, y - 45, x + 28, y - 22);
      g.quadraticCurveTo(x + 54, y - 27, x + 69, y);
      g.fill();
    }
    // Pines on the silvered lower edge, with the rim casting a soft inner shadow.
    for (let j = 0; j < 2; j++) {
      g.fillStyle = j ? '#4d79a866' : '#4595b838';
      for (let x = 0; x < w; x += 16) {
        const y = 228 + j * 41 - 0.003 * (x - 128) ** 2 + 23 * Math.cos(x * 3);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 41, h);
        g.lineTo(x - 41, h);
        g.fill();
      }
    }
    g.save();
    g.scale(1, 1.5);
    const edge = g.createRadialGradient(128, 128, 86, 128, 128, 128);
    edge.addColorStop(0, '#13305900');
    edge.addColorStop(1, '#133059a8');
    g.fillStyle = edge;
    g.fillRect(0, 0, w, w);
    g.restore();
    g.save();
    g.transform(1, 0, -0.68, 1, 0, 0);
    g.fillStyle = '#fffefa75';
    for (const [x, width] of [
      [114, 8],
      [130, 31],
      [286, 54],
      [351, 9],
    ])
      g.fillRect(x, 0, width, h);
    g.restore();
    for (const r of [112, 121]) {
      g.lineWidth = r === 121 ? 5 : 1.4;
      g.strokeStyle = r === 121 ? '#ffce79' : '#fff9d8';
      g.beginPath();
      g.ellipse(128, 192, r, r * 1.5, 0, 0, tau);
      g.stroke();
    }
    g.fillStyle = '#fffef3';
    for (const [x, y, r] of [
      [83, 82, 20],
      [109, 61, 8],
      [187, 277, 19],
      [158, 303, 7],
    ]) {
      g.beginPath();
      g.moveTo(x, y - r);
      for (const s of [-1, 1]) {
        g.quadraticCurveTo(x, y + s * r * 0.14, x + s * r * 0.67, y);
        g.quadraticCurveTo(x, y - s * r * 0.14, x, y - s * r);
      }
      g.fill();
    }
  });
  const silver = new T.MeshBasicMaterial({ map: reflection, side: T.DoubleSide });
  const glass = new T.CircleGeometry(1.17, 48);
  const frame = new T.TorusGeometry(1.225, 0.111, 8, 48);
  const gleam = new T.TorusGeometry(1.342, 0.084, 6, 48);
  const goldLight = new T.MeshBasicMaterial({ color: 0xffdd52 });
  const mirrorHighlights = salon.mirrors.map((b) => {
    const g = prop(b);
    g.rotation.y = b.x ? (-Math.sign(b.x) * Math.PI) / 2 : 0;
    const floor = (x) => height(b.x + (b.x ? 0 : x), b.z + Math.sign(b.x) * x) - b.y;
    const y = 2.13 + Math.max(0, floor(-1), floor(1)) * 0.42;
    mesh(g, glass, silver, 0, y, 0, 1, 1.5, 1);
    mesh(g, frame, wood, 0, y, 0, 1, 1.5, 1);
    for (const s of [-1, 1]) {
      const x = s * 1.378;
      const foot = floor(x);
      drum(g, wood, x, foot - 0.077, 0, 0.15, 0.37).scale.z = 0.37;
      oval(g, gold, x, foot + 0.11, 0, 0.15, 0.09, 0.364);
      drum(g, gold, x, (foot + y) / 2, 0, 0.069, y - foot);
      oval(g, wood, x, y, 0, 0.125, 0.15, 0.18);
      oval(g, ivory, x, y, 0, 0.09, 0.1, 0.2);
      oval(g, green, s * 0.33, y + 1.91, 0, 0.28, 0.112, 0.105).rotation.z = s * 0.25;
      oval(g, pink, s * 0.21, y + 2.03, 0, 0.198, 0.127, 0.1).rotation.z = s * 0.4;
      for (const sign of [-1, 1]) {
        // Gilt leaves follow the frame on both faces.
        for (let j = 1; j <= 4; j++) {
          const a = 0.18 + j * 0.176;
          oval(
            g,
            j % 2 ? ivory : gold,
            s * 1.24 * Math.sin(a),
            y + sign * 1.86 * Math.cos(a),
            0,
            0.125,
            0.178,
            0.134
          ).rotation.z = s * sign * (0.45 - a);
        }
        oval(g, gold, 0, y + sign * 1.85, 0, 0.27, 0.18, 0.15);
      }
    }
    flower(g, 0, y + 1.98, 0, 0.223, rose);
    batch(g);
    const active = group(g, 0, y, 0);
    mesh(active, gleam, goldLight, 0, 0, 0, 1, 1.5, 1);
    for (const s of [-1, 1]) oval(active, goldLight, s * 0.17, 2.61, 0, 0.285, 0.092, 0.093).rotation.z = s * 0.73;
    glow(active, 0, 2.63, 0, 2.65);
    batch(active);
    active.visible = false;
    return active;
  });
  return { mirrorHighlights, boothCurtains };
}

// A small painted clue to the last stage, set into the two far wall panels.
function coastPainting(texture, panel, night) {
  return texture(384, 768, (g, w, h) => {
    g.drawImage(panel, 0, 0, w, h);
    const shape = (path, color) => {
      g.fillStyle = color;
      g.fill(new Path2D(path));
    };
    const medallion = new Path2D('M40 642V395 C40 173 344 173 344 395 V642 Q192 734 40 642Z');
    g.strokeStyle = '#673336';
    g.lineWidth = 22;
    g.stroke(medallion);
    g.strokeStyle = '#ffcf77';
    g.lineWidth = 14;
    g.stroke(medallion);
    g.clip(medallion);
    const sky = g.createLinearGradient(0, 250, 0, 542);
    sky.addColorStop(0, '#172550');
    sky.addColorStop(0.52, night ? '#494595' : '#6763a4');
    sky.addColorStop(1, night ? '#5dcee1' : '#ffba7d');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = 188 + 154 * Math.sin(i * 7.81),
        y = 355 + 116 * Math.cos(i * 3.1);
      g.fillStyle = '#fff5c3';
      g.fillRect(x - 1, y - 2, 2, 4);
      if (i % 4 === 0) g.fillRect(x - 4, y - 1, 8, 2);
    }
    shape('M310 267 Q206 355 98 396 Q207 331 273 252Z', '#ed8c9870');
    shape('M303 246 Q221 341 102 391 Q207 329 280 250Z', '#ffde9fcc');
    shape('M98 364 Q101 388 122 389 Q101 393 98 416 Q94 393 72 389 Q94 387 98 364', '#fff6ce');
    shape('M0 540L84 483L124 510L190 461L264 523L370 435V564H0Z', '#625986');
    shape('M0 550L65 531L147 496L258 544L380 465V554H0Z', '#374369');
    shape('M0 542 H384 V768 H0Z', '#248698');
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      const y = 561 + 37 * j;
      g.moveTo(0, y);
      for (let x = 0; x < 384; x += 64) g.quadraticCurveTo(x + 32, y + 21, x + 64, y);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fillStyle = ['#206783', '#154d74', '#18325a', '#132949'][j];
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#baf7da';
      g.stroke();
    }
    shape('M0 584L37 542L141 552L166 535L201 502L306 509L384 536V608L266 580L162 599Z', '#192d4a');
    shape('M216 522L225 404H265L281 524Z', '#fff2c2');
    shape('M249 404H265L281 524H253Z', '#c6a9a0');
    shape('M219 467L221 444L271 430L274 453Z M217 500L219 478L275 465L278 486Z', '#bf3854');
    shape('M222 407V366L245 339L269 366V407H283V417H209V407Z M237 523V503Q245 488 253 503V523Z', '#352649');
    shape('M229 375H261V399H229Z', '#fff6b8');
    shape('M244 385L0 413V464L244 398Z', '#fff9bd6b');
    const light = g.createRadialGradient(246, 388, 3, 246, 388, 67);
    light.addColorStop(0, '#fff78f');
    light.addColorStop(1, '#fff4c100');
    g.fillStyle = light;
    g.fillRect(174, 316, 144, 144);
    shape('M84 594H147L133 607H98Z', '#ee796d');
    shape('M89 588L116 551V588Z M122 588V562L140 588Z', '#fff0d6');
  });
}
