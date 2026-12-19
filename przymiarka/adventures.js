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
    tip: 'Zrób zdjęcia w sześciu sukniach boho. Uważaj na Mamę!',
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
    name: 'Bańka nad doliną',
    seconds: 84,
    target: 42,
    required: 18,
    fog: 0xf3b5ae,
    total: 24,
    tip: 'Wiatr porwał welon! Przeleć przez 18 z 24 wianków.',
    guide: [
      'Bańka leci sama. Skręcaj na boki i celuj w środek świecącego wianka.',
      'Przytrzymaj {lift}, żeby się wznieść. Puść, żeby opaść.',
      'Zwolnij przed zakrętem. Możesz ominąć najwyżej sześć wianków.',
    ],
    hint: 'A/D · skręt    W/S · gaz i hamulec    Spacja · wzlot',
    touch: 'Drążek · skręt i tempo    Przytrzymaj ↑ · wzlot    » · zryw',
    success: 'Welon złapany!',
    failure: 'Welon odleciał!',
  },
  {
    mode: 'river',
    name: 'Do latarni',
    seconds: 126,
    target: 34,
    fog: 0xa7e3ed,
    total: 24,
    tip: 'Ostatni prom już odpłynął. Do latarni trzeba doskakać!',
    guide: [
      'Biegnij i przytrzymaj {jump}. Mi odbije się przy każdym lądowaniu.',
      'Celuj w jasny okrąg. Lilie się ruszają, więc poprawiaj kierunek w locie.',
      'Kąpiel kosztuje jedno serce. Wracasz do ostatniej czerwonej chorągiewki.',
    ],
    hint: 'WASD · bieg    Spacja · skok',
    touch: 'Drążek · bieg   ↑ · skok   » · zryw',
    success: 'Wszyscy na wesele!',
    failure: 'Plusk!',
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
    level.start = at(0, 6, 0);
    level.gates = Array.from({ length: level.total }, (_, i) =>
      at((i < 8 ? 6 : 9) * Math.sin(i * 1.12), 7.5 + (i < 8 ? 4 : 5.2) * Math.sin(i * 1.48), -24 - i * 30)
    );
    level.pads = [3, 11, 19].map((i) => {
      const g = level.gates[i];
      return at(g.x + 2.35, g.y, g.z);
    });
  } else {
    level.rafts = Array.from({ length: level.total + 1 }, (_, i) => {
      const flag = i % 6 === 0;
      const moving = !flag && i > 4 && i % 3 !== 1;
      const x = 5 * Math.sin(i * 0.72);
      return {
        ...at(x, 1.25 + 0.5 * Math.sin(i * 1.45), -8 * i),
        base: x,
        flag,
        moving,
        radius: flag ? 3.5 : moving ? 2.36 : 2.6,
      };
    });
    level.start = level.rafts[0];
    level.pads = [4, 12, 20].map((i) => {
      const a = level.rafts[i];
      return at(a.x + (i === 12 ? -2.6 : 1.9), a.y + 1, a.z);
    });
  }
  return level;
}

function newAdventure(level, random) {
  const flight = level.mode === 'flight';
  const r = {
    level,
    player: { ...level.start, yaw: 0, speed: 0, vy: 0, grounded: !flight, floor: level.start.y },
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
      photos: [],
      stain: null,
      retry: null,
      pose: 0,
      mama: { ...level.route[0], yaw: 0 },
      patrol: 1,
      enemies: [],
      shots: [],
      water: level.tank,
      reload: 0,
      fire: 0,
      random,
    });
  } else if (flight) r.gate = 0;
  else Object.assign(r, { rafts: level.rafts.map((a) => ({ ...a })), standing: 0, lastRaft: 0, checkpoint: 0 });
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
  r.reinforce = 2.85;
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
      speed: i === 0 ? 9.6 + r.progress * 0.52 : 4.8 + r.progress * 0.43 + r.random(),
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
  const alert = !r.safe && distance(m, p) < 12;
  if (distance(m, level.route[r.patrol]) < 0.5) r.patrol = (r.patrol + 1) % level.route.length;
  m.yaw = bearing(m, alert ? p : level.route[r.patrol]);
  m.speed = alert ? 7.3 : 4.6;
  m.x += Math.sin(m.yaw) * m.speed * dt;
  m.z -= Math.cos(m.yaw) * m.speed * dt;
  skirtTrees(level, m);
  const vulnerable = !r.dash && p.y < 1.4;
  if (alert && vulnerable && distance(m, p) < 1.45) {
    hurt(r, emit, 'Naleśnik od Mamy! −1 ♥');
    r.safe = 4;
    if (r.result) return;
  }
  if (r.stain) {
    r.stain.left -= dt;
    if (r.stain.left <= 0) r.stain = null;
  }
  if (r.retry && distance(p, r.retry) > 2.6) r.retry = null;
  if (!r.worn && !r.stain) {
    const dress = r.dresses.find((d) => d !== r.retry && !r.photos.includes(d) && distance(p, d) < 2.15);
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
      speed: 6.5,
      delay: 0.46,
      phase: dir,
      cargo: stains[Math.floor(r.random() * stains.length)],
      stun: 0,
    });
    r.reinforce = 1.65;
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
    }
    if (b.life <= 0) r.shots.splice(i, 1);
  }
}

function fly(r, input, dt, emit) {
  const p = r.player,
    g = r.level.gates[r.gate];
  p.speed = r.dash ? 29 : 14 + input.forward * 6 + r.gate * 0.13;
  p.z -= p.speed * dt;
  p.x = clamp(p.x + input.turn * dt * 14, -14, 14);
  p.vy = clamp(p.vy + (input.lift ? 31 : -25) * dt, -9, 10);
  p.y = clamp(p.y + p.vy * dt, 0, 15);
  if (p.y === 0 || p.y === 15) p.vy = 0;
  if (p.z > g.z) return;
  r.gate++;
  if (Math.hypot(p.x - g.x, p.y + 0.8 - g.y) <= 3.4) {
    r.progress++;
    r.score += 175;
    emit('ring');
  } else {
    r.hits++;
    emit(
      'hit',
      r.progress >= r.level.required ? 'Obok!' : 'Obok! Jeszcze ' + (r.level.required - r.progress) + ' do celu'
    );
    if (r.hits > r.level.total - r.level.required) r.result = 'lost';
  }
  if (r.gate === r.level.total && r.progress >= r.level.required) r.result = 'won';
}

function nextRaft(r) {
  return r.rafts[Math.min(r.lastRaft + 1, r.level.total)];
}

function moveOutdoor(r, input, dt, emit) {
  const p = r.player;
  const river = r.level.mode === 'river';
  if (river) {
    r.rafts.forEach((a, i) => {
      if (!a.moving) return;
      const prev = a.x;
      a.x = a.base + Math.sin(r.elapsed * 1.55 + i) * 1.8;
      if (r.standing === i) p.x += a.x - prev;
    });
    if (r.safe > 1.2) return;
  }
  if (input.jump || (river && input.lift)) r.jumpBuffer = 0.16;
  if (p.grounded) r.coyote = 0.12;
  if (r.jumpBuffer && r.coyote) {
    if (river) r.landing = nextRaft(r);
    p.vy = 10.6;
    r.jumpBuffer = r.coyote = 0;
    p.grounded = false;
    r.standing = -1;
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
  // Ease the last part of a near miss onto the moving deck. Steering remains active.
  if (river && r.landing && !p.grounded && p.vy < 0 && !r.dash && input.forward >= 0) {
    const dest = r.landing;
    const d = distance(dest, p);
    if (d < dest.radius + 1.25) {
      const k = 1 - Math.exp(-dt * 5);
      p.x += (dest.x - p.x) * k;
      p.z += (dest.z - p.z) * k;
    }
  }
  const last = p.y;
  p.vy -= 24 * dt;
  p.y += p.vy * dt;
  if (!river) {
    skirtTrees(r.level, p);
    const radius = Math.max(1, Math.hypot(p.x, p.z) / r.level.radius);
    p.x /= radius;
    p.z /= radius;
    p.grounded = p.y <= 0;
    if (p.grounded) p.y = p.vy = 0;
    return;
  }
  r.standing = -1;
  p.floor = 0;
  for (let i = 0; i < r.rafts.length; i++) {
    const a = r.rafts[i];
    if (distance(a, p) > a.radius + 0.12 || last < a.y - 0.04) continue;
    p.floor = a.y;
    if (p.y <= a.y && p.vy <= 0) {
      r.landing = null;
      p.y = a.y;
      p.vy = 0;
      r.standing = r.lastRaft = i;
      if (i > r.progress) {
        r.score += 100 * (i - r.progress);
        r.progress = i;
      }
      if (a.flag && i > r.checkpoint) {
        r.checkpoint = i;
        emit('help', 'Chorągiewka! Tu wrócisz po kąpieli.');
      }
    }
  }
  p.grounded = r.standing >= 0;
  if (p.y < -0.32) {
    emit('splash', null, p);
    hurt(r, emit, 'Plusk! −1 ♥');
    const a = r.rafts[r.checkpoint];
    Object.assign(p, { x: a.x, y: a.y, z: a.z, vy: 0, floor: a.y, grounded: true, speed: 0 });
    r.standing = r.lastRaft = r.checkpoint;
    r.landing = null;
    r.dash = r.jumpBuffer = 0;
  }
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
  if (input.dash && !r.cooldown) {
    r.dash = 0.28;
    r.cooldown = 1.7;
    emit('dash');
  }
  if (r.level.mode === 'flight') fly(r, input, dt, emit);
  else {
    moveOutdoor(r, input, dt, emit);
    if (r.level.mode === 'spray') spray(r, input, dt, emit);
  }
  input.dash = input.jump = input.tap = false;
  input.drag = 0;
  for (const a of r.level.pads) {
    if (!r.feathers.includes(a) && distance(r.player, a) < 1.33 && Math.abs(r.player.y + 0.8 - a.y) < 1.6) {
      r.feathers.push(a);
      r.score += 400;
      r.left += 5;
      emit('feather', 'Złote piórko! +5 s');
    }
  }
  if (r.result === 'won' || (!r.result && !r.pose && r.progress === r.level.total)) finishAdventure(r, emit);
}

function finishAdventure(r, emit) {
  r.result = 'won';
  r.score += Math.ceil(r.left) * 10 + badges(r).filter(Boolean).length * 500;
  emit('help');
}
