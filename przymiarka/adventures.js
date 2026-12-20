// Outdoor stages use a fixed chase camera. Left/right moves across the screen.
const stains = [
  { name: 'Buraczki', color: 0xbb1852 },
  { name: 'Czerwone wino', color: 0x872040 },
  { name: 'Jagody', color: 0x542aa1 },
];
const adventures = [
  {
    mode: 'spray',
    name: 'Wyspa Hatifnatów',
    seconds: 165,
    target: 72,
    tank: 10,
    radius: 50,
    fog: 0xa2c8ce,
    trim: 0xba5728,
    total: 6,
    tip: 'Ostatnia przymiarka przed ślubem! Donieś do lustra sześć sukien boho bez plam. Mama też tu jest!',
    guide: [
      'Włożysz suknię? Hatifnaty ruszą za Tobą! Biegnij do lustra na środku polany.',
      'Buraczki, wino, jagody… Za plamę tracisz 150 pkt i musisz wrócić po suknię.',
      '{spray} Pusty zbiornik sam się napełni.',
    ],
    hint: 'WASD · bieg    Mysz · celowanie    LPM · strzelanie    Spacja · skok',
    touch: 'Drążek · bieg    Strzelanie automatyczne    ↑ · skok    » · zryw',
    success: 'Album z polany!',
    failure: 'Pora na naleśniki!',
  },
  {
    mode: 'flight',
    name: 'Rakietą po wianek',
    seconds: 85,
    target: 60,
    spacing: 3.4,
    fog: 0xffc7ba,
    tip: 'Wiatr porwał ślubny wianek! Wskakuj na chili, zbierz {flowers} kwiatów na nowy i doleć do mety.',
    guide: [
      'Zmieniaj wstążki, żeby ominąć prezenty. Kwiaty zebrane w serii dodają gazu.',
      'Tort na drodze? {leap} Złote piórko przywraca serce.',
      'Pod kokardą zrób ślizg. {slide}',
    ],
    hint: 'A/D lub ← → · wstążka    ↑ / spacja · skok    ↓ · ślizg',
    touch: 'Przesuń palcem    ← → · wstążka    ↑ · skok    ↓ · ślizg',
    success: 'Wianek gotowy!',
    failure: 'Chili w krzakach!',
  },
  {
    mode: 'river',
    name: 'Dwie obrączki',
    seconds: 210,
    target: 82,
    fog: 0xafe4f3,
    total: 2,
    tip: 'Pudełko wpadło do rzeki! Złap obie obrączki, zanim Papryczek stanie pod jabłonią.',
    guide: [
      'Z przystani rusz pod wodospad albo do latarni. Po pierwszej obrączce wrócisz tu skrótem.',
      'Skocz drugi raz w powietrzu, żeby dolecieć dalej. Nowa flaga oddaje serce i zapisuje miejsce powrotu.',
      'Hatifnat na drodze? Wciśnij {spin} tuż przed nim. Piruet zepchnie go do wody.',
    ],
    hint: 'Strzałki lub WASD · bieg    Spacja lub Shift · skok ×2    E · piruet    R · reset kamery',
    touch: 'Drążek · bieg    2 × ↑ · podwójny skok    ↻ · piruet    Przeciągnij · obrót',
    success: 'Gotowa do ślubu!',
    failure: 'Jeszcze raz po obrączki!',
  },
];

function adventureLevel(level) {
  const at = (x, y, z) => ({ x, y, z });
  if (level.mode === 'spray') {
    level.start = at(0, 0, 43);
    level.mirrors = [{ ...at(0, 0, 0), name: 'Leśne lustro' }];
    level.slots = [
      [0, 34],
      [-34, 20],
      [-36, -19],
      [-5, -40],
      [32, -23],
      [36, 16],
    ].map(([x, z]) => at(x, 0, z));
    level.groves = level.slots.flatMap((a, i) => {
      const b = level.slots[(i + 1) % level.slots.length];
      return [0.18, 0.39, 0.59].map((k) => at((a.x + b.x) * k, 0, (a.z + b.z) * k));
    });
    level.obstacles = [...level.groves.map((a) => ({ ...a, radius: 1.72 })), { ...level.mirrors[0], radius: 2.48 }];
    level.route = [
      [-18, 8],
      [-15, -22],
      [15, -12],
      [21, 17],
      [-6, 25],
    ].map(([x, z]) => at(x, 0, z));
    level.pads = [at(-19, 0.85, -10), at(18, 0.85, 8), at(0, 0.85, -20)];
  } else if (level.mode === 'flight') {
    level.start = at(0, 0, 0);
    level.rows = 60;
    level.length = level.rows * 32 + 44;
    level.pads = [12, 30, 51].map((i) => at(0, 3.2, -42 - i * 32));
    level.total = level.rows * 3 - level.pads.length;
  } else {
    buildIslands(level);
  }
  return level;
}

// Every row has a flower trail reachable in at most one lane change.
// The three feather jumps are fixed, while the rest of the ride changes on retry.
function ribbonRows(level, random) {
  let lane = 0;
  let previous;
  return Array.from({ length: level.rows }, (_, i) => {
    const z = -42 - i * 32;
    const feather = level.pads.some((a) => a.z === z);
    const from = lane;
    if (i < 9) lane = [0, 0, 1, 1, 0, -1, -1, 0, 0][i];
    else if (feather) lane = 0;
    else if (random() < 0.72) lane = lane ? 0 : random() < 0.5 ? -1 : 1;
    let action = null;
    if (i === 4 || feather) action = 'cake';
    else if (i === 8) action = 'bow';
    else if (i > 9 && !previous && !level.pads.some((a) => a.z === z - 32) && random() < 0.72)
      action = random() < 0.5 ? 'cake' : 'bow';
    const blocks = [-1, 0, 1].map((n) => {
      if (n === lane) return action;
      if (i < 2) return null;
      if (action && i % 3 === 1) return action;
      return n === from || i % 3 === 0 || random() < 0.48 ? 'gift' : null;
    });
    previous = action;
    return { lane, z, action, blocks, feather };
  });
}

// Coordinates are absolute so both climbs can be seen from the fork.
// A moving island can carry Mi, but never changes the map used for a retry.
function buildIslands(level) {
  const islands = (level.islands = []);
  function route(branch, points) {
    let previous = branch ? islands[level.fork] : null;
    for (const [x, y, z, kind = 'rock', guard = false] of points) {
      const flag = kind === 'flag',
        ring = kind === 'ring';
      const radius =
        kind === 'hub' ? 5 : flag || ring ? 3.9 : guard ? 3.4 : kind === 'lily' ? 2.55 : kind === 'spring' ? 2.75 : 3;
      const island = { id: islands.length, branch, x, y, z, kind, radius, flag, guard, ring, next: [] };
      if (previous) previous.next.push(island.id);
      islands.push(island);
      previous = island;
    }
  }
  route(0, [
    [0, 1.3, 0, 'flag'],
    [0, 1.5, -8, 'raft'],
    [-4, 2, -15, 'rock'],
    [2, 1.25, -22, 'lily'],
    [5, 3, -30, 'rock'],
    [0, 3, -39, 'hub'],
  ]);
  level.start = { x: 0, y: 1.3, z: 0 };
  level.fork = islands.length - 1;
  route(-1, [
    [-10, 2.1, -43, 'raft'],
    [-15, 1, -50, 'lily'],
    [-24, 1.35, -52, 'rock', true],
    [-31, 2.4, -46, 'raft'],
    [-39, 4, -50, 'spring'],
    [-43, 9, -59, 'flag'],
    [-34, 10.6, -64],
    [-26, 11, -70, 'lift'],
    [-31, 14, -79, 'rock', true],
    [-41, 14.7, -79, 'spring'],
    [-49, 20, -86, 'flag'],
    [-45, 19, -96, 'lift'],
    [-36, 21, -99],
    [-28, 23, -94, 'rock', true],
    [-21, 24, -102, 'spring'],
    [-27, 29, -112, 'ring'],
  ]);
  route(1, [
    [10, 2, -42, 'rock'],
    [18, 1, -39, 'lily'],
    [27, 1.5, -44, 'raft', true],
    [34, 1, -51, 'lily'],
    [27, 1.4, -59, 'lily'],
    [17, 2.7, -61, 'flag'],
    [14, 4.4, -71, 'raft', true],
    [21, 4.8, -78, 'spring'],
    [30, 10, -84, 'rock'],
    [39, 10, -78, 'lift'],
    [47, 13, -84, 'flag'],
    [44, 14.5, -94, 'rock', true],
    [35, 16.3, -99, 'lift'],
    [29, 18, -108, 'rock'],
    [38, 18, -114, 'spring'],
    [47, 23, -120, 'ring'],
  ]);
  level.pads = [islands[4], ...[-1, 1].map((s) => islands.find((a) => a.branch === s && a.flag))].map((a) => ({
    x: a.x,
    y: a.y + 1,
    z: a.z,
  }));
}

function nextIsland(r) {
  const a = r.islands[r.lastIsland];
  if (a.id === r.level.fork) {
    const branch = r.rings.length ? -r.rings[0] : r.player.x < 0 ? -1 : 1;
    return r.islands[a.next[branch < 0 ? 0 : 1]];
  }
  return r.islands[a.next[0]] || a;
}

function returnToFlag(r, index) {
  const a = r.islands[index];
  Object.assign(r.player, { x: a.x, y: a.y, z: a.z, speed: 0, vy: 0, grounded: true, floor: a.y, yaw: 0 });
  r.lastIsland = r.standing = r.checkpoint = index;
  r.jumps = r.jumpBuffer = r.dash = r.cameraYaw = 0;
  r.safe = 1.8;
}

function hopIslands(r, input, dt, emit) {
  const { player: p, islands, level } = r;
  const tide = r.elapsed * level.difficulty.river;
  for (const a of islands) {
    const base = level.islands[a.id];
    const x = a.x,
      y = a.y;
    if (a.kind === 'lily') a.x = base.x + 1.55 * Math.sin(tide * 1.52 + a.id);
    if (a.kind === 'lift') a.y = base.y + 1.35 * Math.sin(tide * 1.82 + a.id);
    if (a.id === r.standing) {
      p.x += a.x - x;
      p.y += a.y - y;
    }
  }
  if (input.jump) r.jumpBuffer = 0.15;
  if (r.safe > 1.3) return;
  r.cameraYaw += input.drag || 0;
  if (p.grounded) r.coyote = 0.12;
  if (!r.coyote && !p.grounded) r.jumps = Math.max(1, r.jumps);
  if (r.jumpBuffer && r.jumps < 2) {
    const spring = !r.jumps && islands[r.lastIsland].kind === 'spring';
    p.vy = spring ? 18 : r.jumps ? 10.9 : 11.5;
    r.jumps++;
    r.jumpBuffer = r.coyote = 0;
    p.grounded = false;
    r.standing = -1;
    emit(spring ? 'spring' : 'jump');
  }
  const len = Math.hypot(input.turn, input.forward);
  p.speed = len > 0.08 ? Math.min(1, len) * 9.6 : 0;
  if (p.speed) p.yaw = r.cameraYaw + Math.atan2(input.turn, input.forward);
  p.x += Math.sin(p.yaw) * p.speed * dt;
  p.z -= Math.cos(p.yaw) * p.speed * dt;

  const oldY = p.y;
  p.vy -= 26 * dt;
  p.y += p.vy * dt;
  r.standing = -1;
  p.floor = 0;
  for (const a of islands) {
    if (distance(p, a) > a.radius + 0.12 || oldY < a.y - 0.04) continue;
    p.floor = a.y;
    if (p.vy > 0 || p.y > a.y) continue;
    p.y = a.y;
    p.vy = r.jumps = 0;
    r.standing = r.lastIsland = a.id;
    if (a.flag || a.id === level.fork) {
      if (r.checkpoint !== a.id) {
        const heal = !a.visited && r.hearts < 3;
        if (heal) r.hearts++;
        emit(
          'help',
          heal
            ? 'Flaga! +1 ♥'
            : a.id === level.fork
              ? 'W lewo pod wodospad, w prawo do latarni!'
              : 'Tutaj wrócisz po kąpieli.'
        );
      }
      r.checkpoint = a.id;
    }
    if (!a.visited) {
      a.visited = true;
      if (a.id !== 0) r.score += 50;
      if (a.kind === 'spring') emit('spring', 'Muchomor! Skocz z kapelusza.');
    }
    if (a.ring && distance(a, p) < 2.1) {
      if (r.rings.includes(a.branch)) {
        returnToFlag(r, level.fork);
        emit('portal', 'Ta już jest! Czas na drugą.');
        return;
      }
      r.rings.push(a.branch);
      r.progress++;
      r.score += 1000;
      if (r.progress === 1) {
        returnToFlag(r, level.fork);
        emit('portal', a.branch < 0 ? 'Pierwsza jest! Teraz do latarni →' : 'Pierwsza jest! Teraz pod wodospad ←');
        return;
      }
    }
    break;
  }
  p.grounded = r.standing >= 0;
  if (p.y < -0.32) {
    emit('splash', null, p);
    hurt(r, emit, 'Plusk! −1 ♥');
    returnToFlag(r, r.checkpoint);
    return;
  }
  for (const guard of r.guards) {
    const a = islands[guard.island];
    guard.x = a.x + 1.04 * Math.sin(1.9 * tide + a.id);
    guard.z = a.z + 0.43 * Math.cos(tide * 2);
    if (guard.out || Math.abs(p.y - guard.y) > 1.65) continue;
    const d = distance(p, guard);
    const stomp = p.vy < 0 && p.y > guard.y + 0.7 && d < 1.35;
    if ((r.dash && d < 3.45) || stomp) {
      guard.out = r.elapsed;
      r.score += 150;
      emit('splash', null, guard);
    } else if (!r.safe && d < 1.17) {
      hurt(r, emit, 'Hatifnat! Zakręć się przy nim.');
      r.safe = 1.25;
    }
  }
}

function newAdventure(level, random) {
  const r = {
    level,
    player: { ...level.start, yaw: 0, speed: 0, vy: 0, grounded: true, floor: level.start.y },
    left: level.seconds,
    elapsed: 0,
    hearts: 3,
    hits: 0,
    score: 0,
    progress: 0,
    feathers: [],
    dash: 0,
    cooldown: 0,
    safe: 0,
    coyote: 0,
    jumpBuffer: 0,
    dirX: 0,
    dirZ: -1,
  };
  if (level.mode === 'spray') {
    const names = ['Rumianek', 'Wrzos', 'Paproć', 'Koniczyna', 'Dzika róża', 'Babie lato'];
    const offset = Math.floor(random() * level.slots.length);
    const dresses = designs.map(({ cut, width }, i) => ({
      ...level.slots[(i + offset) % level.slots.length],
      cut,
      width,
      name: names[i],
      color: 0xffffff,
      mirror: level.mirrors[0],
    }));
    Object.assign(r, {
      dresses,
      worn: null,
      full: 0,
      photos: [],
      stain: null,
      retry: null,
      pose: 0,
      mama: { ...level.route[0], yaw: 0, lob: null, recovery: 0, retreat: 0, rage: 0 },
      patrol: 1,
      enemies: [],
      shots: [],
      water: level.tank,
      reload: 0,
      fire: 0,
      random,
    });
  } else if (level.mode === 'flight') {
    Object.assign(r, { rows: ribbonRows(level, random), row: 0, flower: 0, combo: 0, lane: 0, slide: 0 });
  } else {
    const islands = level.islands.map((a) => ({ ...a }));
    const guards = islands.filter((a) => a.guard).map((a) => ({ island: a.id, x: a.x, y: a.y, z: a.z, out: 0 }));
    Object.assign(r, { islands, guards, rings: [], standing: 0, lastIsland: 0, checkpoint: 0, jumps: 0, cameraYaw: 0 });
  }
  return r;
}

function hurt(r, emit, text) {
  r.hearts--;
  r.hits++;
  r.safe = 1.8;
  emit('hit', text);
  if (!r.hearts) r.result = 'lost';
}

// The pack closes from the sides, with an ambush on the path back to the mirror.
function startChase(r, dress) {
  r.worn = dress;
  r.water = r.level.tank;
  r.fire = r.reload = 0;
  const pace = r.level.difficulty.pack;
  r.reinforce = 2.85 / pace;
  const dir = bearing(dress, dress.mirror);
  const count = 4 + r.progress;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const ahead = i === 0 ? -7.5 : 8 + (i - 1) * 3.05;
    const cross = i === 0 ? 1 : side * ((i % 3 === 1 ? 0.95 : ahead * 0.38 + 1.7) + r.random() * 2);
    const hp = i > 0 && r.progress >= 2 && i % 3 === 0 ? 2 : 1;
    r.enemies.push({
      x: dress.x + Math.sin(dir) * ahead + Math.cos(dir) * cross,
      z: dress.z - Math.cos(dir) * ahead + Math.sin(dir) * cross,
      hp,
      size: hp === 2 ? 1.95 : 1.69,
      speed: (i === 0 ? 9.6 + r.progress * 0.52 : 4.8 + r.progress * 0.43 + r.random()) * pace,
      delay: i === 0 ? 0.62 : 0.26 + (i % 3) * 0.08,
      phase: i * 2.4,
      cargo: stains[(i + r.progress) % stains.length],
      stun: 0,
    });
  }
}

function endChase(r) {
  r.enemies.length = r.shots.length = 0;
  r.aim = null;
  r.chase = false;
}

function skirtTrees(level, actor) {
  for (const obstacle of level.obstacles) {
    const dx = actor.x - obstacle.x,
      dz = actor.z - obstacle.z;
    if (dx * dx + dz * dz >= obstacle.radius ** 2) continue;
    const dir = bearing(obstacle, actor);
    actor.x = obstacle.x + Math.sin(dir) * obstacle.radius;
    actor.z = obstacle.z - Math.cos(dir) * obstacle.radius;
  }
  // Keep the tangential part of a step so a diagonal dash slides along the tree line.
  const radius = Math.hypot(actor.x, actor.z);
  if (radius > level.radius) {
    actor.x *= level.radius / radius;
    actor.z *= level.radius / radius;
  }
}

function waterPistol(r, input, dt, emit) {
  const p = r.player;
  r.fire = Math.max(0, r.fire - dt);
  if (r.reload) {
    r.reload = Math.max(0, r.reload - dt);
    if (!r.reload) r.water = r.level.tank;
  }
  r.aim = null;
  let x = input.aimX,
    z = input.aimZ;
  let best = input.auto ? 15 : 1.05;
  for (const a of r.enemies) {
    if (a.delay > 0) continue;
    const d = input.auto ? distance(p, a) : Math.hypot(a.x - x, a.z - z);
    if (d < best) {
      best = d;
      r.aim = a;
    }
  }
  if (input.auto) {
    if (!r.aim) return;
    x = r.aim.x;
    z = r.aim.z;
  }
  if (!Number.isFinite(x) || !Number.isFinite(z)) return;
  p.yaw = Math.atan2(x - p.x, p.z - z);
  if (!(input.auto || input.fire || input.tap) || r.fire || !r.water) return;
  const dx = Math.sin(p.yaw),
    dz = -Math.cos(p.yaw);
  const reach = Math.min(1, Math.hypot(x - p.x, z - p.z) * 0.45);
  const muzzleX = p.x + reach * dx + 0.55 * dz;
  const muzzleZ = p.z + reach * dz - 0.55 * dx;
  const speed = 42 / Math.max(0.1, Math.hypot(x - muzzleX, z - muzzleZ));
  r.shots.push({
    x: muzzleX,
    z: muzzleZ,
    y: p.y + 1,
    vx: (x - muzzleX) * speed,
    vz: (z - muzzleZ) * speed,
    vy: -p.y * speed,
    life: 0.65,
  });
  r.fire = input.auto ? 0.26 : 0.16;
  r.water--;
  if (!r.water) r.reload = 1.12;
  emit('water');
}

function spray(r, input, dt, emit) {
  const { player: p, mama: m, level } = r;
  // Mama patrols between the trails and remains a separate threat to hearts.
  const { difficulty } = level;
  m.rage = m.rage > dt + 1e-8 ? m.rage - dt : 0;
  const gap = distance(m, p);
  const alert = m.rage > 0 || (!r.safe && gap < 12 * difficulty.range);
  const hits = r.hits;
  const throwing = throwPancake(r, m.rage > 0 && gap < 21, dt, emit);
  if (r.hits !== hits) return;
  if (!throwing) {
    if (distance(m, level.route[r.patrol]) < 0.5) r.patrol = (r.patrol + 1) % level.route.length;
    m.yaw = bearing(m, alert ? p : level.route[r.patrol]);
    m.speed = (alert ? 7.3 : 4.6) * difficulty.mama;
    m.x += Math.sin(m.yaw) * m.speed * dt;
    m.z -= Math.cos(m.yaw) * m.speed * dt;
    skirtTrees(level, m);
  }
  const vulnerable = !r.dash && p.y < 1.4;
  if (!throwing && !r.safe && alert && vulnerable && distance(m, p) < 1.45) {
    pancakeHit(r, emit);
    return;
  }
  if (r.stain) {
    r.stain.left -= dt;
    if (r.stain.left <= 0) r.stain = null;
  }
  if (r.retry && distance(p, r.retry) > 2.6) r.retry = null;
  if (!r.worn && !r.stain) {
    const dress = nearbyDress(r, 2.15);
    if (dress) {
      startChase(r, dress);
      emit('wear', dress.name + ' · Do lustra!');
    }
  }
  if (r.worn && distance(p, r.worn.mirror) < 2.9) {
    endChase(r);
    r.photos.push(r.worn);
    r.progress = r.photos.length;
    r.score += 500;
    r.pose = 0.75;
    m.lob = null;
    r.dash = p.speed = 0;
    r.safe = Math.max(r.safe, 1.4);
    emit('photo', '+500');
    return;
  }
  if (r.worn) r.reinforce -= dt;
  if (r.worn && r.reinforce <= 0 && r.enemies.length < level.total + 3) {
    // A camper can't empty the whole forest before making a run for it.
    const dir = bearing(p, r.worn.mirror) + (r.random() < 0.5 ? -1 : 1) * 0.68;
    r.enemies.push({
      x: p.x + Math.sin(dir) * 9,
      z: p.z - Math.cos(dir) * 9,
      hp: 1,
      size: 1.69,
      speed: 6.5 * difficulty.pack,
      delay: 0.46,
      phase: dir,
      cargo: stains[Math.floor(r.random() * stains.length)],
      stun: 0,
    });
    r.reinforce = 1.65 / difficulty.pack;
  }
  r.chase = alert || !!r.enemies.length;
  for (const a of r.enemies) {
    if (a.delay > 0) {
      a.delay -= dt;
      continue;
    }
    const k = ((a.stun > 0 ? -6 : a.speed) * dt) / Math.max(0.001, distance(p, a));
    a.stun = Math.max(0, a.stun - dt);
    a.x += (p.x - a.x) * k;
    a.z += (p.z - a.z) * k;
    skirtTrees(level, a);
    if (vulnerable && !a.stun && distance(p, a) < 1.18) {
      r.stain = { dress: r.worn, cargo: a.cargo, left: 0.72 };
      r.retry = r.worn;
      r.worn = null;
      r.score -= 150;
      r.hits++;
      endChase(r);
      emit('hit', a.cargo.name + '! −150 pkt · Wróć po suknię');
      return;
    }
  }
  waterPistol(r, input, dt, emit);
  for (let i = r.shots.length - 1; i >= 0; i--) {
    const b = r.shots[i];
    b.x += b.vx * dt;
    b.y = Math.max(1, b.y + b.vy * dt);
    b.z += b.vz * dt;
    b.life -= dt;
    const hit = r.enemies.find((a) => a.delay <= 0 && distance(a, b) < 0.93 && b.y < 2.55);
    if (hit) {
      hit.hp--;
      hit.stun = 0.24;
      b.life = 0;
      emit('splash', null, hit);
      if (!hit.hp) r.enemies.splice(r.enemies.indexOf(hit), 1);
    } else if (distance(m, b) < 0.95 && b.y < 2.8) {
      b.life = 0;
      emit('splash', null, m);
      if (!m.rage) {
        m.rage = rageSeconds;
        r.chase = true;
        emit('shout', 'Mi, tak nie wolno!');
      }
    }
    if (b.life <= 0) r.shots.splice(i, 1);
  }
}

function fly(r, input, dt, emit) {
  const { player: p, level } = r;
  r.lane = clamp(r.lane + (input.lane || 0), -1, 1);
  p.x += clamp(r.lane * level.spacing - p.x, -dt * 21, dt * 21);
  p.speed = (24 - (10 * p.z) / level.length + Math.min(3, Math.floor(r.combo / 6)) * 2) * level.difficulty.rocket;
  p.z -= p.speed * dt;
  r.slide = Math.max(0, r.slide - dt);
  if (input.duck) {
    r.slide = 0.8;
    p.y = p.vy = 0;
    p.grounded = true;
  }
  if (input.jump && p.grounded) {
    r.slide = 0;
    p.vy = 12;
    p.grounded = false;
    emit('jump');
  }
  p.vy -= 28 * dt;
  p.y = Math.max(0, p.y + p.vy * dt);
  if (!p.y) {
    p.grounded = true;
    p.vy = 0;
  }
  const row = r.rows[r.row];
  if (row && p.z <= row.z + (1 - r.flower) * 8) {
    const center = r.flower === 1;
    const block = row.blocks[Math.round(p.x / level.spacing) + 1];
    const crash =
      center && !r.safe && (block === 'gift' || (block === 'cake' && p.y < 1.17) || (block === 'bow' && !r.slide));
    if (crash) {
      hurt(
        r,
        emit,
        block === 'cake' ? 'Tort! Skocz wyżej.' : block === 'bow' ? 'Pod kokardą zrób ślizg!' : 'Omiń prezenty!'
      );
      // Faster rockets would otherwise skip more obstacles during the same grace period.
      r.safe *= level.difficulty.time / level.difficulty.rocket;
      r.combo = 0;
    }
    if (!crash && !(center && row.feather)) {
      const onTrail = Math.abs(p.x - row.lane * level.spacing) < 1.56;
      if (onTrail && (!center || !row.action || (row.action === 'cake' ? p.y >= 1.17 : r.slide))) {
        r.progress++;
        r.combo++;
        r.score += 25 * (1 + Math.min(3, Math.floor(r.combo / 6)));
        if (r.progress === level.required) emit('help', 'Wianek gotowy! Teraz do mety!');
        else emit('petal');
      } else r.combo = 0;
    }
    if (++r.flower === 3) {
      r.flower = 0;
      r.row++;
    }
  }
  if (!r.result && -p.z >= level.length) r.result = r.progress >= level.required ? 'won' : 'lost';
}

function moveOutdoor(r, input, dt, emit) {
  const p = r.player;
  if (input.jump) r.jumpBuffer = 0.16;
  if (p.grounded) r.coyote = 0.12;
  if (r.jumpBuffer && r.coyote) {
    p.vy = 10.6;
    r.jumpBuffer = r.coyote = 0;
    p.grounded = false;
    emit('jump');
  }
  const len = Math.hypot(input.turn, input.forward);
  if (len > 0.08 && (!r.dash || input.dash)) {
    r.dirX = input.turn / len;
    r.dirZ = -input.forward / len;
    p.yaw = Math.atan2(r.dirX, -r.dirZ);
  }
  p.speed = r.dash ? 17 : len > 0.08 ? Math.min(1, len) * (r.worn ? 8.6 : 9.6) : 0;
  p.x += r.dirX * p.speed * dt;
  p.z += r.dirZ * p.speed * dt;
  p.vy -= 24 * dt;
  p.y = Math.max(0, p.y + p.vy * dt);
  skirtTrees(r.level, p);
  p.grounded = p.y === 0;
  if (p.grounded) p.vy = 0;
}

function tickAdventure(r, input, dt, emit) {
  if (r.pose) {
    r.pose = Math.max(0, r.pose - dt);
    if (r.pose) return;
    r.worn = null;
    if (r.progress === r.level.total) {
      finishAdventure(r, emit);
      return;
    }
  }
  for (const key of ['left', 'dash', 'cooldown', 'safe', 'coyote', 'jumpBuffer']) r[key] = Math.max(0, r[key] - dt);
  r.elapsed += dt;
  if (!r.left) {
    r.result = 'time';
    return;
  }
  if (input.dash && !r.cooldown && r.level.mode !== 'flight') {
    r.dash = r.islands ? 0.46 : 0.28;
    r.cooldown = r.islands ? 0.85 : 1.7;
    emit('dash');
  }
  if (r.level.mode === 'flight') fly(r, input, dt, emit);
  else if (r.islands) hopIslands(r, input, dt, emit);
  else {
    moveOutdoor(r, input, dt, emit);
    spray(r, input, dt, emit);
  }
  input.lane = 0;
  input.duck = false;
  input.dash = input.jump = input.tap = false;
  input.drag = 0;
  for (const a of r.level.pads) {
    if (!r.feathers.includes(a) && distance(r.player, a) < 1.33 && Math.abs(r.player.y + 0.8 - a.y) < 1.6) {
      r.feathers.push(a);
      r.score += 400;
      if (r.rows) {
        const heal = r.hearts < 3;
        if (heal) r.hearts++;
        emit('feather', heal ? 'Złote piórko! +1 ♥' : 'Złote piórko! +400 pkt');
      } else {
        r.left += 5;
        emit('feather', 'Złote piórko! +5 s');
      }
    }
  }
  if (r.result === 'won' || (r.islands && !r.result && r.progress === r.level.total)) finishAdventure(r, emit);
}

function finishAdventure(r, emit) {
  r.result = 'won';
  r.score += Math.ceil(r.left) * 10 + badges(r).filter(Boolean).length * 500;
  emit('help');
}
