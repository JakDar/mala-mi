// Floor coordinates are in metres. Heading 0 faces the far end of the salon (-Z).
const salon = {
  width: 40,
  depth: 48,
  seconds: 105,
  dresses: [
    { x: 0, z: 10, name: 'Różana', color: 0xffe3dc, trim: 0xe83965, width: 0.66, perk: 'Szybszy bieg', speed: 1.28 },
    { x: -14, z: 16, name: 'Śnieżynka', color: 0xf3ffff, trim: 0x49badb, width: 0.6, perk: 'Cichy bieg', quiet: true },
    { x: 14, z: 12, name: 'Słoneczna', color: 0xfff2c1, trim: 0xf59a1c, width: 0.83, perk: 'Punkty ×2', bonus: 2 },
    {
      x: -13,
      z: -13,
      name: 'Lawendowa',
      color: 0xe7d6ff,
      trim: 0x9056da,
      width: 0.78,
      perk: 'Częstszy zryw',
      cooldown: 1.1,
    },
    {
      x: 0,
      z: -19,
      name: 'Perłowa',
      color: 0xfff9ef,
      trim: 0xd3a143,
      width: 0.9,
      perk: 'Raz ochroni przed Mamą',
      shield: true,
    },
    { x: 14, z: -14, name: 'Makowa', color: 0xffb3a5, trim: 0xd61228, width: 0.55, perk: 'Dłuższy zryw', dash: 0.48 },
  ],
  mirrors: [
    { x: 0, z: 0 },
    { x: -16, z: 2 },
    { x: 16, z: -2 },
  ],
  booths: [
    { x: -9, z: 9 },
    { x: 9, z: 5 },
    { x: -9, z: -6 },
    { x: 9, z: -10 },
  ],
  friends: [
    { x: -6, z: -19 },
    { x: 8, z: 17 },
  ],
  // Half extents of the standing screens and upholstered benches.
  walls: [
    { x: -7, z: 4, w: 3, h: 0.48 },
    { x: 7, z: 10, w: 3, h: 0.48 },
    { x: -7, z: -11, w: 3, h: 0.48 },
    { x: 7, z: -5, w: 3, h: 0.48 },
    { x: -4, z: 14, w: 0.65, h: 2, low: true },
    { x: 4, z: -15, w: 0.65, h: 2, low: true },
    { x: 12, z: 0, w: 0.65, h: 2, low: true },
    { x: -12, z: -2, w: 0.65, h: 2, low: true },
  ],
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

function move(p, dx, dz) {
  const edgeX = salon.width / 2 - 1,
    edgeZ = salon.depth / 2 - 1;
  for (const axis of ['x', 'z']) {
    p[axis] += axis === 'x' ? dx : dz;
    for (const b of salon.walls) {
      if (Math.abs(p.x - b.x) < b.w + 0.49 && Math.abs(p.z - b.z) < b.h + 0.49) {
        const extent = axis === 'x' ? b.w : b.h;
        p[axis] = b[axis] + Math.sign(p[axis] - b[axis]) * (extent + 0.49);
      }
    }
  }
  p.x = clamp(p.x, -edgeX, edgeX);
  p.z = clamp(p.z, -edgeZ, edgeZ);
}

// Segment vs. rectangular obstacle, with optional clearance for a moving character.
function intersects(a, b, box, pad = 0) {
  let lo = 0,
    hi = 1;
  for (const axis of ['x', 'z']) {
    const d = b[axis] - a[axis],
      c = box[axis] - a[axis],
      half = (axis === 'x' ? box.w : box.h) + pad;
    if (Math.abs(d) < 1e-6) {
      if (Math.abs(c) > half) return false;
    } else {
      const t1 = (c - half) / d,
        t2 = (c + half) / d;
      lo = Math.max(lo, Math.min(t1, t2));
      hi = Math.min(hi, Math.max(t1, t2));
    }
  }
  return lo <= hi;
}
const clear = (a, b) => !salon.walls.some((w) => intersects(a, b, w, 0.48));
const corners = salon.walls.flatMap((b) =>
  [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => ({
      x: b.x + i * (b.w + 0.65),
      z: b.z + j * (b.h + 0.65),
    }))
  )
);
const edges = corners.map((a) => corners.map((b) => (clear(a, b) ? distance(a, b) : Infinity)));
// Static shortest paths around screens. Only the two endpoints change during pursuit.
for (let k = 0; k < corners.length; k++)
  for (const row of edges) for (let j = 0; j < corners.length; j++) row[j] = Math.min(row[j], row[k] + edges[k][j]);
function waypoint(a, b) {
  if (clear(a, b)) return b;
  const ends = corners.map((c) => (clear(c, b) ? distance(c, b) : Infinity));
  let cost = Infinity,
    next = b;
  corners.forEach((c, i) => {
    if (!clear(a, c)) return;
    const start = distance(a, c);
    for (let j = 0; j < ends.length; j++) {
      const total = start + edges[i][j] + ends[j];
      if (total < cost) {
        cost = total;
        next = c;
      }
    }
  });
  return next;
}

function newRound() {
  return {
    player: { x: 0, z: 18, yaw: 0, speed: 0 },
    mama: { x: 11, z: -18, yaw: Math.PI },
    left: salon.seconds,
    score: 0,
    hearts: 3,
    worn: null,
    photos: [],
    combo: 0,
    chain: 0,
    shield: false,
    dash: 0,
    cooldown: 0,
    safe: 0,
    sneak: false,
    hidden: false,
    chase: 0,
    patrol: 0,
    distraction: 0,
    help: [0, 0],
    pose: 0,
    birds: 0,
    secret: false,
    result: null,
  };
}
function targets(r) {
  return r.worn ? salon.mirrors : salon.dresses.filter((d) => !r.photos.includes(d));
}
const route = [
  { x: 0, z: -5 },
  { x: -15, z: 12 },
  { x: 0, z: 19 },
  { x: 16, z: 6 },
  { x: 0, z: -13 },
  { x: -16, z: -18 },
];
function updateMama(r, dt, emit) {
  const m = r.mama,
    p = r.player,
    d = distance(m, p);
  const seen =
    !salon.walls.some((b) => !b.low && intersects(m, p, b)) &&
    (d < 2.5 || (d < (r.sneak ? 6 : 15) && Math.abs(angle(bearing(m, p) - m.yaw)) < 0.88));
  const heard = !r.sneak && Math.abs(p.speed) > 2 && d < (r.dash ? 13 : r.worn?.quiet ? 2 : 6);
  if (!r.distraction && !r.safe && !r.hidden && (seen || heard)) {
    if (!r.chase) emit('alarm', 'Mi! Chodź na naleśniki!');
    r.chase = 3;
    r.last = { x: p.x, z: p.z };
  } else if (r.chase) {
    r.chase = Math.max(0, r.chase - dt * (r.hidden ? 3 : 1));
    if (!r.chase) {
      r.score += 100;
      emit('escape', 'Zgubiłaś Mamę! +100');
      r.patrol = (r.patrol + 1) % route.length;
    }
  }
  const goal = r.distraction ? r.decoy : r.chase ? r.last : route[r.patrol];
  if (!r.chase && !r.distraction && distance(m, goal) < 0.5) r.patrol = (r.patrol + 1) % route.length;
  const dest = waypoint(m, goal),
    dir = bearing(m, dest);
  const step = Math.min(distance(m, dest), dt * (r.chase ? 6.6 + r.photos.length * 0.42 : 3.35));
  m.speed = step / dt;
  if (step > 0.0001) {
    m.yaw += angle(dir - m.yaw) * Math.min(1, dt * 10);
    move(m, Math.sin(dir) * step, -Math.cos(dir) * step);
  } else m.yaw += dt * 1.6;
  if (d < 1.38 && !r.safe && !r.hidden && !r.distraction && !r.dash) {
    if (r.shield) {
      r.shield = false;
      emit('escape', 'Perły Cię wyratowały!');
    } else {
      r.hearts--;
      r.chain = 0;
      emit('hit', 'Dostałaś naleśnika! −1 ♥');
      if (!r.hearts) r.result = 'caught';
    }
    r.safe = 4;
    r.chase = 0;
    r.cooldown = 0;
    r.patrol = (r.patrol + 1) % route.length;
  }
}

function tick(r, input, dt, emit) {
  if (r.result) return;
  if (r.pose > 0) {
    r.pose = Math.max(0, r.pose - dt);
    if (!r.pose) {
      r.worn = null;
      r.shield = false;
      if (r.photos.length === salon.dresses.length) r.result = 'won';
    }
    return;
  }
  const p = r.player;
  for (const key of ['left', 'dash', 'cooldown', 'safe', 'chain', 'distraction', 'birds'])
    r[key] = Math.max(0, r[key] - dt);
  if (!r.left) {
    r.result = 'time';
    return;
  }
  p.yaw = angle(p.yaw + input.turn * dt * 2.65 + input.drag);
  input.drag = 0;
  if (input.dash && !r.cooldown) {
    r.dash = r.worn?.dash || 0.27;
    r.cooldown = r.worn?.cooldown || 3.2;
    emit('dash');
  }
  input.dash = false;
  r.sneak = input.sneak && !r.dash;
  const speed = r.dash ? 22 : input.forward * (r.sneak ? 3.4 : 9 * (r.worn?.speed || 1));
  p.speed += (speed - p.speed) * (1 - Math.exp(-dt * (r.dash ? 28 : 13)));
  move(p, Math.sin(p.yaw) * p.speed * dt, -Math.cos(p.yaw) * p.speed * dt);
  r.hidden = r.sneak && salon.booths.some((b) => distance(b, p) < 1.9);
  if (!r.secret && r.sneak && distance(p, salon.friends[0]) < 3) {
    r.secret = true;
    r.birds = 10;
    r.score += 500;
    emit('secret', 'Raniuszki nie uciekły! +500');
  }
  salon.friends.forEach((f, i) => {
    r.help[i] = Math.max(0, r.help[i] - dt);
    if (!r.help[i] && distance(f, p) < 2.1) {
      r.help[i] = 22;
      r.chase = 0;
      r.distraction = 7;
      r.decoy = f;
      if (!r.birds) emit('help', i ? 'Włóczykij przygrywa Mamie!' : 'Migotka zagaduje Mamę!');
    }
  });
  if (!r.worn) {
    const dress = targets(r).find((d) => distance(p, d) < 1.65);
    if (dress) {
      r.worn = dress;
      r.shield = !!dress.shield;
      r.cooldown = 0;
      emit('wear', dress.name + ' · ' + dress.perk);
    }
  } else if (salon.mirrors.some((b) => distance(p, b) < 2.25)) {
    r.combo = r.chain ? Math.min(r.combo + 1, 5) : 1;
    r.chain = 13;
    const points = 250 * r.combo * (r.worn.bonus || 1);
    r.score += points;
    r.photos.push(r.worn);
    r.pose = 1.15;
    p.speed = 0;
    r.dash = 0;
    r.last = { x: p.x, z: p.z };
    if (!r.distraction) r.chase = 3;
    emit('photo', '+' + points + '  ×' + r.combo);
    return;
  }
  updateMama(r, dt, emit);
}
