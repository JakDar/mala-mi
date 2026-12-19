// Coordinates are in metres. Heading 0 faces the far end of the hall (-Z).
const designs = [
  { name: 'Różana', color: 0xffe3dc, trim: 0xe83965, width: 0.66, perk: 'Szybszy bieg', speed: 1.28 },
  { name: 'Śnieżynka', color: 0xf3ffff, trim: 0x49badb, width: 0.6, perk: 'Cichy bieg', quiet: true },
  { name: 'Słoneczna', color: 0xfff2c1, trim: 0xf59a1c, width: 0.83, perk: 'Punkty ×2', bonus: 2 },
  {
    name: 'Lawendowa',
    color: 0xe7d6ff,
    trim: 0x9056da,
    width: 0.78,
    perk: 'Częstszy zryw',
    cooldown: 1.1,
  },
  {
    name: 'Perłowa',
    color: 0xfff9ef,
    trim: 0xd3a143,
    width: 0.9,
    perk: 'Raz ochroni przed Mamą',
    shield: true,
  },
  { name: 'Makowa', color: 0xffb3a5, trim: 0xd61228, width: 0.55, perk: 'Dłuższy zryw', dash: 0.48 },
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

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

const chapters = [
  {
    name: 'Sala balowa',
    w: 34,
    d: 39,
    seconds: 128,
    target: 60,
    heights: [
      [-21, 5],
      [-7, 0],
    ],
    wing: 3,
    rug: '#b42248',
    paper: '#ffd0ab',
    trim: 0xbb2245,
    fog: 0xffdcbe,
    tip: 'Wskocz w suknię i leć do dowolnego lustra.',
  },
  {
    name: 'Oranżeria',
    w: 38,
    d: 44,
    seconds: 153,
    target: 80,
    heights: [
      [-25, 6],
      [-8, 0],
      [12, 0],
      [25, 4],
    ],
    wing: 4,
    rug: '#126667',
    paper: '#a0e3c2',
    trim: 0x16877d,
    fog: 0xc2eadb,
    tip: 'Każda suknia ma swoje lustro. Złota strzałka wskaże drogę.',
    names: ['Piwonia', 'Konwalia', 'Mimoza', 'Irys', 'Magnolia', 'Fuksja'],
    colors: [0xffabc8, 0xafffe7, 0xffd15e, 0xb6abff, 0xffffda, 0xfa6da7],
  },
  {
    name: 'Teatr pod różą',
    w: 41,
    d: 48,
    seconds: 164,
    target: 90,
    heights: [
      [-29, 0],
      [-13, 6],
      [9, 6],
      [25, 0],
    ],
    wing: 5,
    rug: '#602a73',
    paper: '#c889ac',
    trim: 0x95163a,
    fog: 0xe49eac,
    tip: 'W świetle reflektora Mama Cię wypatrzy. Przekradnij się na palcach.',
    names: ['Primadonna', 'Tiulowa', 'Złocista', 'Aksamitna', 'Satynowa', 'Karminowa'],
    colors: [0xff6d8d, 0x8feaff, 0xffb538, 0xa97bdf, 0xf6d9cd, 0xde4052],
  },
  {
    name: 'Obserwatorium',
    w: 45,
    d: 52,
    seconds: 182,
    target: 105,
    heights: [
      [-31, 10],
      [-17, 5],
      [2, 5],
      [16, 0],
    ],
    wing: 5,
    rug: '#214779',
    paper: '#56699a',
    trim: 0x433988,
    fog: 0x6373ae,
    tip: 'Suknie czekają na podestach. Po złote piórka wybij się z gwiazdy.',
    names: ['Jutrzenka', 'Kometa', 'Słoneczny pył', 'Mgławica', 'Księżycowa', 'Zorza'],
    colors: [0xffa5aa, 0x6bbaff, 0xffdd85, 0xab8bff, 0xc0e2ff, 0x69ffd5],
  },
  ...adventures,
];
function elevation(profile, pos) {
  for (let i = 1; i < profile.length; i++) {
    const [a, y] = profile[i - 1],
      [b, h] = profile[i];
    if (pos <= b) return y + (h - y) * clamp((pos - a) / (b - a), 0, 1);
  }
  return profile.at(-1)[1];
}
function ground(level, x, z) {
  return elevation(level.heights, z) + level.wing * clamp((Math.abs(x) - 14) / 11, 0, 1);
}
function makeLevel(index) {
  const level = { ...chapters[index], index };
  if (level.mode) return adventureLevel(level);
  const { w, d } = level;
  const at = (x, z) => ({ x, z, y: ground(level, x, z) });
  const walls = [],
    arches = [],
    pads = [at(0, d - 22)];
  // Three passages through each of the two gallery walls.
  for (const s of [-1, 1]) {
    const x = s * 14;
    const middle = index ? s * (index === 2 ? -7 : 6) : 0;
    let start = -d;
    for (const end of [-d + 5, middle - 5, d - 15, d]) {
      walls.push({ ...at(x, (end + start) / 2), w: 0.6, h: (end - start) / 2, partition: true });
      if (end < d) arches.push(at(x, end + 5));
      start = end + 10;
    }
    const lane = s * (w - 9);
    const gateZ = (index % 2 ? -s : s) * Math.round(d * 0.35);
    pads.push(at(lane, gateZ + Math.sign(gateZ) * 7));
    walls.push({ ...at(lane, gateZ), w: 8, h: 0.52, hedge: true });
    walls.push({ ...at(s * 6, s * 9), w: 3, h: 0.48 });
    walls.push({ ...at(lane, -gateZ), w: 3, h: 0.48 });
    walls.push({ ...at(s * 6, -s * (d - 11)), w: 0.65, h: 2, low: true });
    walls.push({ ...at(s * 19, middle), w: 0.65, h: 2, low: true });
  }
  if (index) {
    walls.push({ ...at(0, index === 2 ? 0 : -6), w: 6, h: 0.5, hedge: true });
    for (const s of [-1, 1]) walls.push({ ...at(s * 6, s * (d - 18)), w: 3, h: 0.48 });
  }
  const slots = [
    at(0, d - 15),
    at(-w + 6, d - 9),
    at(w - 6, d - 10),
    at(-w + 6, -d + 9),
    at(0, -d + 6),
    at(w - 6, -d + 9),
  ];
  level.slots = slots;
  level.walls = walls;
  for (const b of walls) b.top = b.partition ? Infinity : b.y + (b.low ? 1 : b.hedge && index === 1 ? 4.1 : 3.45);
  level.arches = arches;
  level.start = at(0, d - 6);
  level.booths = [at(-9, 6), at(9, -10), at(-w + 6, 3), at(w - 6, -3), at(-11, -d + 14), at(11, d - 6)];
  level.friends = [at(-7, -d + 5), at(7, d - 10)];
  level.mirrors = [at(0, index ? 9 : 0), at(-w + 5, -6), at(w - 5, 6), at(10, -d + 9)];
  level.mirrors.forEach((m, i) => (m.name = ['Wielkie lustro', 'Lewe lustro', 'Prawe lustro', 'Górne lustro'][i]));
  level.pads = pads;
  level.route = [at(0, -14), at(-w + 7, 0), at(0, d - 7), at(w - 7, 0), at(0, -d + 9), at(-w + 8, -d + 8)];
  level.spots = index >= 2 ? [at(0, d - 17), at(0, -d + 12), at(-w + 8, -10), at(w - 8, 11)] : [];
  level.platforms = slots.filter(
    (_, i) => index === 3 || (index === 2 && i !== 0) || (index === 1 && (i === 1 || i === 5)) || i === 3
  );
  for (const a of level.platforms) {
    a.rise = 1.48;
    a.y += a.rise;
  }
  level.corners = walls
    .flatMap((b) => [-1, 1].flatMap((i) => [-1, 1].map((j) => at(b.x + i * (b.w + 0.7), b.z + j * (b.h + 0.7)))))
    .filter((c) => Math.abs(c.x) < w - 0.99 && Math.abs(c.z) < d - 0.99 && clear(level, c, c));
  const edges = (level.edges = level.corners.map((a) =>
    level.corners.map((b) => (clear(level, a, b) ? distance(a, b) : Infinity))
  ));
  // Static shortest paths around screens and through the archways.
  for (let k = 0; k < edges.length; k++)
    for (const row of edges) for (let j = 0; j < edges.length; j++) row[j] = Math.min(row[j], row[k] + edges[k][j]);
  return level;
}

const clear = (level, a, b) => !level.walls.some((w) => intersects(a, b, w, 0.48));
function waypoint(level, a, b) {
  if (clear(level, a, b)) return b;
  const ends = level.corners.map((c) => (clear(level, c, b) ? distance(c, b) : Infinity));
  let cost = Infinity,
    next = b;
  level.corners.forEach((c, i) => {
    if (!clear(level, a, c)) return;
    const start = distance(a, c);
    for (let j = 0; j < ends.length; j++) {
      const total = start + level.edges[i][j] + ends[j];
      if (total < cost) {
        cost = total;
        next = c;
      }
    }
  });
  return next;
}

// Use a small tolerance so a resolved Z contact isn't treated as a fresh X collision.
const overlaps = (p, b) => Math.abs(p.x - b.x) < b.w + 0.49 - 1e-7 && Math.abs(p.z - b.z) < b.h + 0.49 - 1e-7;
function move(level, p, dx, dz) {
  for (const axis of ['x', 'z']) {
    p[axis] += axis === 'x' ? dx : dz;
    for (const b of level.walls) {
      if (p.y >= b.top - 0.04) continue;
      if (overlaps(p, b)) {
        const extent = axis === 'x' ? b.w : b.h;
        p[axis] = b[axis] + (Math.sign(p[axis] - b[axis]) || 1) * (extent + 0.49);
      }
    }
  }
  p.x = clamp(p.x, 1 - level.w, level.w - 1);
  p.z = clamp(p.z, 1 - level.d, level.d - 1);
}
function newRound(level = makeLevel(0), random = Math.random) {
  if (level.mode) return newAdventure(level, random);
  const order = [0, 1, 2, 3, 4, 5];
  const from = level.index ? 0 : 1;
  for (let i = 5; i > from; i--) {
    const j = from + Math.floor(random() * (i + 1 - from));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const dresses = designs.map((design, i) => {
    const slot = order[i],
      side = Math.sign(level.slots[slot].x);
    const possible = level.mirrors.filter((m) => Math.sign(m.x) !== side && distance(m, level.slots[slot]) > 23);
    return {
      ...design,
      ...level.slots[slot],
      name: level.names?.[i] || design.name,
      color: level.colors?.[i] || design.color,
      mirror: level.index ? possible[Math.floor(random() * possible.length)] : null,
    };
  });
  return {
    level,
    dresses,
    player: { ...level.start, yaw: 0, speed: 0, vy: 0, grounded: true, floor: level.start.y },
    mama: { ...level.route[4], yaw: Math.PI },
    left: level.seconds,
    elapsed: 0,
    score: 0,
    hearts: 3,
    hits: 0,
    worn: null,
    photos: [],
    combo: 0,
    chain: 0,
    shield: false,
    dash: 0,
    cooldown: 0,
    safe: 0,
    jumpBuffer: 0,
    coyote: 0.1,
    spring: 0,
    feathers: [],
    spots: level.spots.map((p) => ({ ...p })),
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
    pathTime: 0,
  };
}
function targets(r) {
  if (r.worn) return r.worn.mirror ? [r.worn.mirror] : r.level.mirrors;
  return r.dresses.filter((d) => !r.photos.includes(d));
}
function badges(r) {
  return [r.hits === 0, r.feathers.length === r.level.pads.length, r.elapsed <= r.level.target];
}

function updateMama(r, dt, emit) {
  const { mama: m, player: p, level } = r,
    d = distance(m, p),
    route = level.route;
  const lit = !r.sneak && r.spots.some((a) => distance(p, a) < 3.1);
  const seen =
    !level.walls.some((b) => !b.low && intersects(m, p, b)) &&
    (d < 2.5 || (d < (r.sneak ? 6 : 19) && Math.abs(angle(bearing(m, p) - m.yaw)) < 0.94));
  const heard = !r.sneak && Math.abs(p.speed) > 2 && d < (r.dash ? 16 : r.worn?.quiet ? 2 : 8);
  if (!r.distraction && !r.safe && !r.hidden && (seen || heard || lit)) {
    if (!r.chase) {
      emit('alarm', lit ? 'Mama widzi Cię w świetle!' : 'Mi! Chodź na naleśniki!');
      r.pathTime = 0;
    }
    r.chase = lit ? 5 : 3.6;
    r.last = { x: p.x, z: p.z };
  } else if (r.chase) {
    r.chase = Math.max(0, r.chase - dt * (r.hidden ? 4 : 1));
    if (!r.chase) {
      r.score += 100;
      emit('escape', 'Zgubiłaś Mamę! +100');
      r.patrol = (r.patrol + 1) % route.length;
    }
  }
  const goal = r.distraction ? r.decoy : r.chase ? r.last : route[r.patrol];
  if (!r.chase && !r.distraction && distance(m, goal) < 0.5) r.patrol = (r.patrol + 1) % route.length;
  r.pathTime -= dt;
  if (r.pathTime <= 0 || distance(m, r.dest) < 0.25) {
    r.dest = waypoint(level, m, goal);
    r.pathTime = 0.14;
  }
  const dir = bearing(m, r.dest);
  const speed = r.chase
    ? 10.3 + level.index * 0.72 + r.photos.length * 0.42 + Math.min(4, d * 0.16)
    : 5.3 + level.index * 0.7;
  const step = Math.min(distance(m, r.dest), dt * speed);
  m.speed = step / dt;
  if (step > 0.0001) {
    m.yaw += angle(dir - m.yaw) * Math.min(1, dt * 11);
    move(level, m, Math.sin(dir) * step, -Math.cos(dir) * step);
    m.y = ground(level, m.x, m.z);
  } else m.yaw += dt * 1.6;
  // A jump over Mama should work just as well when running uphill.
  const vaulting = !p.grounded && p.y - ground(level, p.x, p.z) > 1.35;
  if (
    !vaulting &&
    distance(m, p) < 1.45 &&
    Math.abs(p.y - m.y) < 1.85 &&
    !r.safe &&
    !r.hidden &&
    !r.distraction &&
    !r.dash
  ) {
    if (r.shield) {
      r.shield = false;
      emit('escape', 'Perły Cię wyratowały!');
    } else {
      r.hearts--;
      r.hits++;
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

function run(r, input, dt, emit) {
  const { player: p, level } = r;
  p.yaw = angle(p.yaw + input.turn * dt * (input.sneak ? 2.75 : 3.85) + input.drag);
  input.drag = 0;
  if (input.dash && !r.cooldown) {
    r.dash = r.worn?.dash || 0.245;
    r.cooldown = r.worn?.cooldown || 2.05;
    emit('dash');
  }
  if (input.jump) r.jumpBuffer = 0.15;
  input.jump = input.dash = false;
  r.sneak = input.sneak && !r.dash && p.grounded;
  if (p.grounded) r.coyote = 0.095;
  if (r.jumpBuffer && r.coyote) {
    p.vy =
      12.9 +
      Math.max(0, ground(level, p.x + Math.sin(p.yaw), p.z - Math.cos(p.yaw)) - p.floor) * Math.max(0, p.speed) * 0.58;
    p.grounded = r.sneak = false;
    r.jumpBuffer = r.coyote = 0;
    emit('jump');
  }
  const speed = r.dash ? 31 : input.forward * (r.sneak ? 4.6 : 13.6 * (r.worn?.speed || 1));
  p.speed += (speed - p.speed) * (1 - Math.exp(-dt * (r.dash ? 70 : 34)));
  move(level, p, Math.sin(p.yaw) * p.speed * dt, -Math.cos(p.yaw) * p.speed * dt);
  // Drop from a ledge, land on upholstery or vault straight over it.
  for (const a of level.platforms) {
    const d = distance(p, a);
    if (d < 2.32 && p.y < a.y - 0.04) {
      const dir = bearing(a, p);
      p.x = a.x + Math.sin(dir) * 2.32;
      p.z = a.z - Math.cos(dir) * 2.32;
    }
  }
  let floor = ground(level, p.x, p.z);
  for (const a of level.platforms) if (distance(p, a) <= 2.32 + 0.001 && p.y >= a.y - 0.04) floor = a.y;
  for (const b of level.walls) if (p.y >= b.top - 0.04 && overlaps(p, b)) floor = Math.max(floor, b.top);
  p.floor = floor;
  p.vy -= 32 * dt;
  p.y += p.vy * dt;
  p.grounded = p.y <= floor || (p.grounded && p.y - floor < 0.24);
  if (p.grounded) {
    p.vy = 0;
    p.y = floor;
  }
  for (const pad of level.pads) {
    const d = distance(p, pad);
    if (!r.spring && d < 1.6 && p.grounded && !r.sneak) {
      p.grounded = false;
      p.vy = 21;
      r.spring = 1.6;
      r.coyote = 0;
      emit('spring');
    }
    if (!r.feathers.includes(pad) && d < 3.6 && p.y > pad.y + 3.4) {
      r.feathers.push(pad);
      r.left += 5;
      r.score += 350;
      emit('feather', 'Złote piórko! ' + r.feathers.length + '/3 · +5 s');
    }
  }
}

function tick(r, input, dt, emit) {
  if (r.result) return;
  if (r.level.mode) return tickAdventure(r, input, dt, emit);
  if (r.pose > 0) {
    r.pose = Math.max(0, r.pose - dt);
    if (!r.pose) {
      r.worn = null;
      r.shield = false;
      if (r.photos.length === r.dresses.length) {
        r.result = 'won';
        r.score += Math.ceil(r.left) * 10 + badges(r).filter(Boolean).length * 500;
      }
    }
    return;
  }
  const { player: p, level } = r;
  for (const key of [
    'left',
    'dash',
    'cooldown',
    'safe',
    'chain',
    'distraction',
    'birds',
    'spring',
    'coyote',
    'jumpBuffer',
  ])
    r[key] = Math.max(0, r[key] - dt);
  if (!r.left) {
    r.result = 'time';
    return;
  }
  r.elapsed += dt;
  r.spots.forEach((a, i) => {
    const t = r.elapsed * (0.85 + 0.08 * i) + i;
    a.x = level.spots[i].x + Math.sin(t) * (i < 2 ? 9 : 5);
    a.z = level.spots[i].z + Math.cos(t * 1.4) * 5;
    a.y = ground(level, a.x, a.z);
  });
  run(r, input, dt, emit);
  r.hidden = r.sneak && level.booths.some((b) => distance(b, p) < 1.9);
  if (!r.secret && r.sneak && distance(p, level.friends[0]) < 3) {
    r.secret = true;
    r.birds = 10;
    r.score += 500;
    emit('secret', 'Raniuszki nie uciekły! +500');
  }
  level.friends.forEach((f, i) => {
    r.help[i] = Math.max(0, r.help[i] - dt);
    if (!r.help[i] && distance(f, p) < 2.1 && Math.abs(p.y - f.y) < 2.2) {
      r.help[i] = 22;
      r.chase = 0;
      r.distraction = 7;
      r.decoy = f;
      r.pathTime = 0;
      if (!r.birds) emit('help', i ? 'Włóczykij przygrywa Mamie!' : 'Migotka zagaduje Mamę!');
    }
  });
  if (!r.worn) {
    const dress = r.dresses.find((d) => !r.photos.includes(d) && distance(p, d) < 1.86 && Math.abs(p.y - d.y) < 1.85);
    if (dress) {
      r.worn = dress;
      r.shield = !!dress.shield;
      r.cooldown = 0;
      emit('wear', dress.name + ' · ' + dress.perk);
    }
  } else if (targets(r).some((b) => distance(p, b) < 2.45 && Math.abs(p.y - b.y) < 2.35)) {
    r.combo = r.chain ? Math.min(r.combo + 1, 5) : 1;
    r.chain = level.index ? 23 : 16;
    const points = 250 * r.combo * (r.worn.bonus || 1);
    r.score += points;
    r.photos.push(r.worn);
    r.pose = 0.72;
    p.speed = 0;
    r.dash = 0;
    r.last = { x: p.x, z: p.z };
    if (!r.distraction) r.chase = 7 + level.index;
    r.pathTime = 0;
    emit('photo', '+' + points + '  ×' + r.combo);
    return;
  }
  updateMama(r, dt, emit);
}
