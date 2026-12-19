// Coordinates are in metres. Heading 0 faces the far end of the hall (-Z).
const designs = [
  { name: 'Różana', cut: 'rose', width: 0.66, perk: 'Szybszy bieg', speed: 1.28 },
  { name: 'Śnieżynka', cut: 'ruffles', width: 0.6, perk: 'Cichy bieg', quiet: true },
  { name: 'Słoneczna', cut: 'sunburst', width: 0.83, perk: 'Punkty ×2', bonus: 2 },
  { name: 'Lawendowa', cut: 'petals', width: 0.78, perk: 'Częstszy zryw', cooldown: 1.1 },
  { name: 'Perłowa', cut: 'pearls', width: 0.9, perk: 'Raz ochroni przed Mamą', shield: true },
  { name: 'Makowa', cut: 'trumpet', width: 0.55, perk: 'Dłuższy zryw', dash: 0.48 },
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Segment vs. rectangular obstacle, with optional clearance for a moving character.
function entryFraction(a, b, box, pad = 0) {
  let lo = 0,
    hi = 1;
  for (const axis of ['x', 'z']) {
    const d = b[axis] - a[axis],
      c = box[axis] - a[axis],
      half = (axis === 'x' ? box.w : box.h) + pad;
    if (Math.abs(d) < 1e-6) {
      if (Math.abs(c) > half) return Infinity;
    } else {
      const t1 = (c - half) / d,
        t2 = (c + half) / d;
      lo = Math.max(lo, Math.min(t1, t2));
      hi = Math.min(hi, Math.max(t1, t2));
    }
  }
  return lo <= hi ? lo : Infinity;
}

const intersects = (a, b, box, pad = 0) => entryFraction(a, b, box, pad) !== Infinity;

// Shorten the boom before it enters a solid, never remove the thing in front of it.
function cameraDistance(level, player, back, round) {
  const dx = -Math.sin(player.yaw),
    dz = Math.cos(player.yaw);
  const end = { x: player.x + dx * back, z: player.z + dz * back };
  let fraction = 1;
  for (const b of round ? level.cameraBlocks : level.solids) {
    if (b.top < player.y + 1.23) continue;
    if (b.booth && b.booth === round?.booth) {
      // Move above the roof as Mi turns toward the door, before she steps outside.
      fraction = Math.min(fraction, Math.max(0, dz * b.door * 1.25));
      continue;
    }
    if (b.booth && (player.z - b.z) * b.door >= b.h && dz * b.door > 0) continue;
    fraction = Math.min(fraction, entryFraction(player, end, b, 0.2));
  }
  // Round skirts have no corners to catch the camera on a diagonal approach.
  if (round) {
    for (const d of round.dresses) {
      if (d === round.worn || round.photos.includes(d) || d.y + 2.85 < player.y + 1.23) continue;
      const x = d.x - player.x,
        z = d.z - player.z;
      const along = x * dx + z * dz;
      if (along <= 0) continue;
      const chord = (d.width * 2 + 0.2) ** 2 - (x * dz - z * dx) ** 2;
      if (chord > 0) fraction = Math.min(fraction, (along - Math.sqrt(chord)) / back);
    }
  }
  if (dx) fraction = Math.min(fraction, (Math.sign(dx) * (level.w - 0.46) - player.x) / (back * dx));
  if (dz) fraction = Math.min(fraction, (Math.sign(dz) * (level.d - 0.46) - player.z) / (back * dz));
  return Math.max(0.12, back * fraction);
}

function portraitYaw(level, p) {
  let best = 0,
    space = -1;
  for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    const reach = cameraDistance(level, { ...p, yaw }, 3.86);
    if (reach > space) {
      space = reach;
      best = yaw;
    }
    if (space >= 3.86) break;
  }
  return best;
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
    tip: 'Papryczek już ma garnitur. A Mi? Zrób zdjęcia w sześciu sukniach, żeby miała z czego wybrać.',
    guide: [
      'Podbiegnij do sukni, potem do dowolnego lustra. Uwaga, błysk przyciąga Mamę!',
      'Mama widzi Cię i słyszy kroki. Idź na palcach albo schowaj się w kabinie.',
      'Wskocz na podest po suknię. Gwiazda wybije Cię po piórko warte 5 sekund.',
    ],
  },
  {
    name: 'Oranżeria',
    w: 34,
    d: 42,
    seconds: 128,
    target: 63,
    heights: [
      [-26, 5],
      [-10, 0],
      [12, 0],
      [27, 3],
    ],
    wing: 0,
    trim: 0x16877d,
    fog: 0xc2eadb,
    tip: 'Ślub pod jabłonią! Która suknia pasuje do kwiatów? Zrób 6 zdjęć w dowolnym lustrze.',
    guide: [
      'Pod kwiatową bramą naciśnij {dash}. Wyskoczysz z drugiej w tym samym kolorze.',
      'Mama nie zna skrótu. Migotka i Włóczykij mogą ją zagadać.',
      'Żywopłot za wysoki? Wbiegnij na gwiazdę. Na palcach ominiesz wyskok.',
    ],
    names: ['Piwonia', 'Konwalia', 'Mimoza', 'Irys', 'Magnolia', 'Fuksja'],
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
    tip: 'Czas na próbę pierwszego tańca. Zrób sześć zdjęć w świetle rampy. Każda suknia ma swoje złote lustro.',
    guide: [
      'W cieniu Mama nadal Cię widzi i słyszy. Możesz schować się za parawanem.',
      'Wbiegniesz w światło? Mama ruszy za Tobą nawet z drugiego końca sali.',
      'Przytrzymaj {sneak} i przejdź przez światło na palcach. Reflektor Cię nie zdradzi.',
    ],
    names: ['Primadonna', 'Tiulowa', 'Owacja', 'Aksamitna', 'Satynowa', 'Aria'],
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
    tip: 'A jeśli wesele potrwa do rana? Sfotografuj sześć sukien w blasku gwiazd. Wszystkie są na podestach.',
    guide: [
      'Weź rozbieg i skocz tuż przed podestem. Samo podejście nie wystarczy.',
      'Po każdej przymiarce idź za strzałką do lustra ze złotą ramą.',
      'Mama nadal widzi Cię w cieniu. W świetle przytrzymaj {sneak}, żeby uniknąć alarmu.',
    ],
    names: ['Jutrzenka', 'Kometa', 'Słoneczny pył', 'Mgławica', 'Księżycowa', 'Zorza'],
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
const difficulties = {
  easy: {
    name: 'Na chillu', time: 1.3, mama: 0.82, range: 0.78, pursuit: 0.72,
    pack: 0.8, rocket: 0.86, flowers: 81, river: 0.72,
  },
  medium: {
    name: 'My life now', time: 1, mama: 1, range: 1, pursuit: 1,
    pack: 1, rocket: 1, flowers: 108, river: 1,
  },
  hard: {
    name: 'Jolka mode', time: 0.87, mama: 1.07, range: 1.15, pursuit: 1.2,
    pack: 1.12, rocket: 1.09, flowers: 126, river: 1.25,
  },
};

// Keep the scenery and its references intact when switching before a round.
function setDifficulty(level, key) {
  const base = chapters[level.index];
  const difficulty = difficulties[key];
  level.difficulty = difficulty;
  if (level.mode === 'flight') {
    level.required = difficulty.flowers;
    level.tip = base.tip.replace('{flowers}', level.required);
    // Both the limit and the star must follow the speed of the automatic flight.
    level.seconds = Math.ceil(base.seconds / difficulty.rocket);
    level.target = Math.ceil(base.target / difficulty.rocket);
  } else {
    level.seconds = Math.round(base.seconds * difficulty.time);
    level.target = Math.round(base.target * (1 + difficulty.time) / 2);
  }
}

function makeLevel(index, difficulty = 'medium') {
  const level = { ...chapters[index], index };
  setDifficulty(level, difficulty);
  if (level.mode) return adventureLevel(level);
  const { w, d } = level;
  const at = (x, z) => ({ x, z, y: ground(level, x, z) });
  const booth = (x, z, door = 1) => ({ ...at(x, z), door });
  const walls = [],
    arches = [],
    pads = [at(0, d - 22)];
  let slots;
  level.portals = [];
  if (index === 1) {
    // Open terraces around a central fountain, with two pairs of diagonal shortcuts.
    walls.push({ ...at(0, 0), w: 3.3, h: 3.3, fountain: true });
    level.bottle = at(0.94, 2.63);
    pads[0] = at(0, 8);
    for (const s of [-1, 1]) {
      walls.push({ ...at(s * 18, s * 8), w: 6, h: 1.12, hedge: true });
      walls.push({ ...at(s * 8, -s * 18), w: 5.25, h: 1.03, bed: true });
      walls.push({ ...at(s * 22, -s * 25), w: 3.5, h: 1.06, bed: true });
      walls.push({ ...at(s * 15, -s * 1), w: 0.68, h: 2, low: true });
      pads.push(at(s * 18, s * 15));
      const flowers = { violet: s > 0, name: s > 0 ? 'Fiołkowy skrót' : 'Różany skrót' };
      level.portals.push({ ...at(-26, s * 16), ...flowers }, { ...at(26, -s * 16), ...flowers });
    }
    slots = [at(-11, 31), at(12, 28), at(-26, -2), at(26, 2), at(-14, -32), at(12, -34)];
    level.booths = [
      booth(-9, 6),
      booth(9, -6, -1),
      booth(-22, -32),
      booth(23, 32, -1),
      booth(-28, 8),
      booth(28, -8, -1),
    ];
    level.friends = [at(-6, -36), at(6, 33)];
    level.mirrors = [at(0, 22), at(-26, 29), at(26, -29), at(0, -28)];
    level.route = [at(-6, 1), at(-23, 20), at(0, 34), at(27, 10), at(6, -33), at(-27, -24)];
  } else {
    // Three passages through each of the two gallery walls.
    for (const s of [-1, 1]) {
      const x = s * 14;
      const middle = index ? s * (index === 2 ? -7 : 6) : 0;
      let start = -d;
      for (const end of [-d + 5, middle - 5, d - 15, d]) {
        walls.push({ ...at(x, (end + start) / 2), w: 0.71, h: (end - start) / 2, partition: true });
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
    slots = [at(0, d - 15), at(-w + 6, d - 9), at(w - 6, d - 10), at(-w + 6, -d + 9), at(0, -d + 6), at(w - 6, -d + 9)];
    level.booths = [
      booth(-9, 6),
      booth(9, -10, -1),
      booth(-w + 6, 3),
      booth(w - 6, -3, -1),
      booth(-11, -d + 14),
      booth(11, d - 6, -1),
    ];
    level.friends = [at(-7, -d + 5), at(7, d - 10)];
    level.mirrors = [at(0, index ? 9 : 0), at(-w + 5, -6), at(w - 5, 6), at(10, -d + 9)];
    level.route = [at(0, -14), at(-w + 7, 0), at(0, d - 7), at(w - 7, 0), at(0, -d + 9), at(-w + 8, -d + 8)];
  }
  level.slots = slots;
  level.walls = walls;
  for (const b of walls) {
    // Each footprint can cross multiple ramp seams. Sample every extremum, not just the centre.
    const zs = [b.z - b.h, b.z + b.h, ...level.heights.map(([z]) => z).filter((z) => Math.abs(z - b.z) < b.h)];
    const ys = zs.flatMap((z) =>
      [b.x - b.w, b.x + b.w, clamp(0, b.x - b.w, b.x + b.w)].map((x) => ground(level, x, z))
    );
    b.bottom = Math.min(...ys) - 0.08;
    b.y = Math.max(...ys);
    b.top = b.partition
      ? Infinity
      : b.y + (b.low ? 1 : b.bed ? 1.54 : b.fountain ? 4.7 : b.hedge && index === 1 ? 4.1 : 3.45);
  }
  level.arches = arches;
  level.start = at(0, d - 6);
  level.pads = pads;
  level.solids = walls.slice();
  for (const a of arches) {
    for (const side of [-1, 1]) level.solids.push({ ...at(a.x, a.z + side * 5), w: 0.64, h: 0.62, top: Infinity });
  }
  for (const b of level.booths) {
    // Open side towards the aisle. Body radius is added in move(), not baked into the shell.
    for (const s of [-1, 1])
      level.solids.push({ x: b.x + s * 1.56, z: b.z, w: 0.14, h: 1.6, top: b.y + 3.75, booth: b });
    level.solids.push({ x: b.x, z: b.z - b.door * 1.49, w: 1.7, h: 0.11, top: b.y + 3.75, booth: b });
  }
  level.mirrors.forEach((m, i) => {
    m.name = ['Wielkie lustro', 'Lewe lustro', 'Prawe lustro', 'Górne lustro'][i];
    level.solids.push({ ...m, target: m, w: m.x ? 0.38 : 1.53, h: m.x ? 1.53 : 0.38, top: m.y + 4.32 });
  });
  for (const f of level.friends) level.solids.push({ ...f, target: f, w: 0.91, h: 0.91, top: f.y + 3.75 });
  level.spots = index >= 2 ? [at(0, d - 17), at(0, -d + 12), at(-w + 8, -10), at(w - 8, 11)] : [];
  level.platforms = slots.filter(
    (_, i) => index === 3 || (index === 2 && i !== 0) || (index === 1 && i === 2) || i === 3
  );
  for (const a of level.platforms) {
    a.rise = 1.48;
    a.y += a.rise;
  }
  // Route around each booth and wall as a whole; keep a waypoint in the doorway for exits.
  const outlines = walls.map((b) => (b.partition ? { ...b, h: b.h + 0.62 } : b));
  const canopies = level.booths.map((b) => ({ ...b, booth: b, w: 1.7, h: 1.6, top: b.y + 3.75 }));
  level.cameraBlocks = level.solids.filter((b) => !b.booth).concat(canopies);
  outlines.push(...canopies, ...level.solids.filter((b) => b.target));
  level.corners = outlines
    .flatMap((b) => [-1, 1].flatMap((i) => [-1, 1].map((j) => at(b.x + i * (b.w + 0.7), b.z + j * (b.h + 0.7)))))
    .concat(level.booths.map((b) => at(b.x, b.z + b.door * 2.35)))
    .filter((c) => Math.abs(c.x) < w - 0.99 && Math.abs(c.z) < d - 0.99 && clear(level, c, c));
  const edges = (level.edges = level.corners.map((a) =>
    level.corners.map((b) => (clear(level, a, b) ? distance(a, b) : Infinity))
  ));
  // Static shortest paths around screens and through the archways.
  for (let k = 0; k < edges.length; k++)
    for (const row of edges) for (let j = 0; j < edges.length; j++) row[j] = Math.min(row[j], row[k] + edges[k][j]);
  return level;
}

const clear = (level, a, b) => !level.solids.some((w) => w.target !== a && w.target !== b && intersects(a, b, w, 0.48));
function waypoint(level, a, b) {
  if (clear(level, a, b)) return b;
  const ends = level.corners.map((c) => (clear(level, c, b) ? distance(c, b) : Infinity));
  let cost = Infinity,
    next = b;
  level.corners.forEach((c, i) => {
    if (!clear(level, a, c)) return;
    const start = distance(a, c);
    if (start < 1e-3) return;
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
    for (const b of level.solids) {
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
    const slot = level.slots[order[i]];
    const possible =
      level.index < 2
        ? []
        : level.mirrors.filter((m) => Math.sign(m.x) !== Math.sign(slot.x) && distance(m, slot) > 23);
    return {
      ...design,
      ...slot,
      name: level.names?.[i] || design.name,
      color: 0xffffff,
      mirror: level.index >= 2 ? possible[Math.floor(random() * possible.length)] : null,
    };
  });
  return {
    level,
    dresses,
    player: { ...level.start, yaw: 0, speed: 0, vy: 0, grounded: true, floor: level.start.y },
    mama: { ...level.route[4], yaw: Math.PI, lob: null, recovery: 0, retreat: 0 },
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
    full: 0,
    dash: 0,
    cooldown: 0,
    safe: 0,
    jumpBuffer: 0,
    coyote: 0.1,
    spring: 0,
    feathers: [],
    spots: level.spots.map((p) => ({ ...p })),
    sneak: false,
    inSpotlight: false,
    hidden: false,
    booth: null,
    wrongMirror: null,
    chase: 0,
    patrol: 0,
    distraction: 0,
    help: [0, 0],
    pose: 0,
    birds: 0,
    secret: false,
    letter: false,
    result: null,
    pathTime: 0,
  };
}
function activeMirror(r, mirror) {
  return !!r.worn && (!r.worn.mirror || r.worn.mirror === mirror);
}
function targets(r) {
  if (r.worn) return r.worn.mirror ? [r.worn.mirror] : r.level.mirrors;
  return r.dresses.filter((d) => !r.photos.includes(d));
}
function badges(r) {
  return [r.hits === 0, r.feathers.length === r.level.pads.length, r.elapsed <= r.level.target];
}

const pancakeSeconds = 10;
// While a gown cannot be picked up, stop at its hem instead of walking inside it.
function nearbyDress(r, reach) {
  const p = r.player;
  const waiting = r.waiting;
  r.waiting = null;
  for (const d of r.dresses) {
    if (r.photos.includes(d) || d === r.retry || (!r.level.mode && Math.abs(p.y - d.y) >= 1.85)) continue;
    const gap = distance(p, d);
    if (!r.full && gap < reach) return d;
    if (!r.full && waiting !== d) continue;
    // Leave room to stand on a raised platform without falling off its edge.
    const hem = clamp(d.width * 2.22 + 0.55, 1.95, d.rise ? 2.28 : 2.55);
    if (gap <= hem + 0.001) {
      if (!r.full) return d;
      r.waiting = d;
      const dir = gap ? bearing(d, p) : p.yaw + Math.PI;
      p.x = d.x + hem * Math.sin(dir);
      p.z = d.z - hem * Math.cos(dir);
      return;
    }
  }
}

function eatPancake(r, emit) {
  r.pancakeMessage = r.worn ? 'Jesz naleśnik, musisz ściągnąć sukienkę! −1 ♥' : 'Jesz naleśnik! −1 ♥';
  r.hearts--;
  r.hits++;
  // An unphotographed dress reappears on its original stand as soon as Mi takes it off.
  r.worn = null;
  r.safe = r.full = pancakeSeconds;
  if (r.level.mode === 'spray') {
    endChase(r);
    r.stain = r.retry = null;
  } else {
    r.chain = 0;
    r.wrongMirror = null;
  }
  emit('hit', r.pancakeMessage);
  if (!r.hearts) r.result = r.level.mode === 'spray' ? 'lost' : 'caught';
}

function pancakeHit(r, emit) {
  if (r.shield) {
    r.shield = false;
    r.safe = 4;
    emit('escape', 'Perły Cię wyratowały!');
  } else eatPancake(r, emit);
  if (!r.level.mode) {
    r.chase = 0;
    r.cooldown = 0;
    r.patrol = (r.patrol + 1) % r.level.route.length;
  }
}

const pancakeRadius = 1.5;
const rageSeconds = 10;

function canLobFrom(level, from, p) {
  // Use the entire canopy for cover, except the one Mi is standing on.
  return !level.cameraBlocks.some((b) => b.top > from.y + 2.6 && !overlaps(p, b) && intersects(from, p, b));
}

// Keep the target fixed from the first warning. Only the landing can hurt Mi.
function throwPancake(r, attack, dt, emit) {
  const { mama: m, player: p, level } = r;
  const forest = level.mode === 'spray';
  m.recovery = Math.max(0, m.recovery - dt);
  if (m.lob) {
    const shot = m.lob;
    shot.age += dt;
    if (shot.age >= shot.windup + shot.flight) {
      m.lob = null;
      m.recovery = 1.25 / level.difficulty.mama;
      emit('landing', null, shot);
      const inReach = distance(p, shot) <= pancakeRadius && Math.abs(p.y - shot.y) < 1.15;
      if (inReach && !r.safe && !r.hidden && !r.distraction && !r.dash) pancakeHit(r, emit);
    }
    return true;
  }
  if (!attack) {
    m.retreat = 0;
    return false;
  }
  const d = distance(m, p);
  m.yaw = bearing(m, p);
  m.speed = 0;
  if (d < 6 && m.retreat < 0.9) {
    // Try oblique steps in a corner. Never back through a screen or off the map.
    m.retreat += dt;
    const step = dt * 6.8 * level.difficulty.mama;
    for (const turn of [0, 0.85, -0.85, 1.35, -1.35, Math.PI / 2, -Math.PI / 2]) {
      const x = m.x - Math.sin(m.yaw + turn) * step;
      const z = m.z + Math.cos(m.yaw + turn) * step;
      if (forest) {
        if (Math.hypot(x, z) > level.radius || level.obstacles.some((a) => distance(a, { x, z }) < a.radius)) continue;
      } else {
        if (Math.abs(x) > level.w - 1 || Math.abs(z) > level.d - 1 || !clear(level, m, { x, z })) continue;
        const y = ground(level, x, z);
        if (!canLobFrom(level, { x, y, z }, p)) continue;
        m.y = y;
      }
      m.x = x;
      m.z = z;
      m.speed = step / dt;
      break;
    }
    return true;
  }
  const windup = 0.65;
  const flight = 0.85 + Math.min(0.65, d / 28);
  if (!m.recovery && (!forest || m.rage > windup + flight)) {
    m.lob = { x: p.x, y: p.floor, z: p.z, age: 0, windup, flight };
    m.retreat = 0;
    if (!forest) emit('shout', 'Schodź na dół, proszę!');
    else if (m.rage < 8) emit('shout', m.rage > 4 ? 'Cały fartuszek mokry!' : 'Mi! Odłóż ten pistolet!');
  }
  return true;
}

function hasCover(level, m, p) {
  return level.solids.some((b) => !b.low && !(p.y >= b.top - 0.04 && overlaps(p, b)) && intersects(m, p, b));
}
function sightRange(r, tracking = false) {
  return (r.sneak && !tracking ? 6 : 19) * r.level.difficulty.range;
}
function updateMama(r, dt, emit) {
  const { mama: m, player: p, level } = r,
    d = distance(m, p),
    difficulty = level.difficulty,
    route = level.route;
  const bed = p.grounded && level.walls.find((b) => b.bed && p.y === b.top && overlaps(p, b));
  r.inSpotlight = r.spots.some((a) => distance(p, a) < 3.1);
  // Only a landing out of reach counts. A normal jump, a ramp and the inside of a booth are safe.
  const high = p.grounded && !bed && !r.hidden && p.y - ground(level, p.x, p.z) > 1.85;
  const exposed = high && !r.safe && !r.distraction && d < sightRange(r, r.chase) + 2 && canLobFrom(level, m, p);
  if (exposed) {
    r.chase = 3.6 * difficulty.pursuit;
    r.last = { x: p.x, z: p.z };
    r.pathTime = 0;
  }
  if (throwPancake(r, exposed, dt, emit)) return;
  const lit = r.inSpotlight && !r.sneak;
  const seen =
    (d < 2.5 || (d < sightRange(r) && Math.abs(angle(bearing(m, p) - m.yaw)) < 0.94)) && !hasCover(level, m, p);
  const heard = !r.sneak && Math.abs(p.speed) > 2 && d < (r.dash ? 16 : r.worn?.quiet ? 2 : 8) * difficulty.range;
  if (!r.distraction && !r.safe && !r.hidden && (seen || heard || lit)) {
    if (!r.chase) {
      emit('alarm', lit ? 'Reflektor Cię zdradził!' : 'Mi! Chodź na naleśniki!');
      r.pathTime = 0;
    }
    r.chase = (lit ? 5 : 3.6) * difficulty.pursuit;
    // Mama walks around raised beds. Aim for the walkable side nearest Mi.
    const z = bed ? bed.z + (p.z < bed.z ? -1 : 1) * (bed.h + 0.52) : p.z;
    r.last = { x: p.x, z };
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
  const step = Math.min(distance(m, r.dest), dt * speed * difficulty.mama);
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
    distance(m, p) < (bed ? 1.65 : 1.45) &&
    !hasCover(level, m, p) &&
    (bed || Math.abs(p.y - m.y) < 1.85) &&
    !r.safe &&
    !r.hidden &&
    !r.distraction &&
    !r.dash
  ) {
    pancakeHit(r, emit);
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
  for (const b of level.solids) if (p.y >= b.top - 0.04 && overlaps(p, b)) floor = Math.max(floor, b.top);
  // The canopy acts as a ceiling from inside and a landing surface from above.
  const booth = level.booths.find((b) => Math.abs(p.x - b.x) < 1.7 && Math.abs(p.z - b.z) < 1.6);
  const onRoof = booth && p.y >= booth.y + 3.75 - 0.04;
  if (onRoof) floor = booth.y + 3.75;
  else if (booth && p.y > booth.y + 1.45) {
    p.y = booth.y + 1.45;
    p.vy = Math.min(0, p.vy);
  }
  r.booth = booth && !onRoof && Math.abs(p.x - booth.x) < 1.24 ? booth : null;
  r.hidden = !!r.booth;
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
  if (r.full) r.full = r.full > dt + 1e-8 ? r.full - dt : 0;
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
  if (r.dash) {
    const gate = level.portals.findIndex((a) => distance(a, p) < 2.05 && Math.abs(a.y - p.y) < 2.9);
    if (gate >= 0) {
      // Each consecutive pair shares a flower colour.
      const exit = level.portals[gate ^ 1];
      Object.assign(p, {
        x: exit.x,
        y: exit.y,
        z: exit.z,
        floor: exit.y,
        vy: 0,
        grounded: true,
        speed: 0,
        yaw: bearing(exit, { x: 0, z: 0 }),
      });
      r.dash = r.chase = 0;
      r.safe = Math.max(2.4, r.safe);
      emit('portal', 'Mama została po drugiej stronie!');
    }
  }
  if (!r.secret && r.sneak && distance(p, level.friends[0]) < 3) {
    r.secret = true;
    r.birds = 10;
    r.score += 500;
    emit('secret', 'Raniuszki nie uciekły! +500');
  }
  if (level.bottle && !r.letter && r.sneak && distance(p, level.bottle) < 2.8 && p.y < 1.5) {
    r.letter = true;
    r.score += 350;
    emit('letter', '„Czekam przy latarni. Weź kanapki!” +350');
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
    const dress = nearbyDress(r, 1.86);
    if (dress) {
      r.worn = dress;
      r.shield = !!dress.shield;
      r.cooldown = 0;
      emit('wear', dress.name + ' · ' + dress.perk + (dress.mirror ? ' → ' + dress.mirror.name : ''));
    }
  } else {
    const near = level.mirrors.find((m) => distance(p, m) < 2.45 && Math.abs(p.y - m.y) < 4.4);
    if (near && r.worn.mirror && near !== r.worn.mirror && r.wrongMirror !== near)
      emit('hint', r.worn.name + ' → ' + r.worn.mirror.name + ' ze złotą ramą');
    r.wrongMirror = near || null;
    if (near && activeMirror(r, near)) {
      r.wrongMirror = null;
      r.combo = r.chain ? Math.min(r.combo + 1, 5) : 1;
      r.chain = level.index ? 23 : 16;
      const points = 250 * r.combo * (r.worn.bonus || 1);
      r.score += points;
      r.photos.push(r.worn);
      r.pose = 0.72;
      r.mama.lob = null;
      // Give Mi time to turn away from the solid mirror after the shutter opens.
      r.safe = Math.max(r.safe, 0.9);
      p.speed = 0;
      r.dash = 0;
      r.last = { x: p.x, z: p.z };
      if (!r.distraction) r.chase = (7 + level.index) * level.difficulty.pursuit;
      r.pathTime = 0;
      emit('photo', '+' + points + '  ×' + r.combo);
      return;
    }
  }
  updateMama(r, dt, emit);
}
