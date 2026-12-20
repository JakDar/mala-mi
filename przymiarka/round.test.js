import { test, expect } from 'bun:test';
import { runInNewContext } from 'node:vm';

const source =
  (await Bun.file(import.meta.dir + '/adventures.js').text()) +
  '\n' +
  (await Bun.file(import.meta.dir + '/round.js').text());
const {
  makeLevel,
  setDifficulty,
  newRound,
  tick,
  waypoint,
  distance,
  angle,
  bearing,
  clamp,
  targets,
  activeMirror,
  ground,
  clear,
  badges,
  cameraDistance,
  portraitYaw,
} = runInNewContext(
  source +
    '\n({makeLevel, setDifficulty, newRound, tick, waypoint, distance, angle, bearing, clamp, targets, activeMirror, ground, clear, badges, cameraDistance, portraitYaw})'
);
const levels = [0, 1, 2, 3].map((i) => makeLevel(i));
const salon = levels[0];
function simulate(r, seconds, input = {}) {
  const keys = { forward: 0, turn: 0, drag: 0, dash: false, sneak: false, jump: false, ...input };
  for (let i = 0; i < seconds * 100; i++) tick(r, keys, 0.01, () => {});
}

function steer(r, goal) {
  const { player: p, level } = r;
  const dest = waypoint(level, p, goal),
    d = distance(p, dest);
  const delta = angle(bearing(p, dest) - p.yaw);
  // Start evading before head-on contact so the jump clears Mama at running speed.
  const mamaDistance = distance(p, r.mama);
  simulate(r, 0.06, {
    turn: clamp(delta * 6, -1, 1),
    forward: Math.abs(delta) < 0.37 ? Math.min(1, d / 2.5) : 0,
    jump:
      p.grounded &&
      ((goal.rise && d < 7 && dest === goal) ||
        mamaDistance < 6 ||
        level.platforms.some((a) => distance(a, p) < 5)),
    dash: !r.pose && !r.safe && mamaDistance < 8 && d > 5 && Math.abs(delta) < 0.45,
  });
}

for (const level of levels) {
  test(level.name + ' has reachable props and connected archways', () => {
    for (const a of [
      ...level.mirrors,
      ...level.booths,
      ...level.slots,
      ...level.pads,
      ...level.friends,
      ...level.route,
    ]) {
      expect(clear(level, a, a)).toBe(true);
      expect(level.corners.some((c) => clear(level, c, a))).toBe(true);
    }
    expect(level.edges.every((row) => row.every(Number.isFinite))).toBe(true);
  });
  test.each(['easy', 'medium', 'hard'])(level.name + ' can be completed using only movement controls on %s', (mode) => {
    const r = newRound(makeLevel(level.index, mode), () => 0.76);
    while (!r.result && r.elapsed < r.level.seconds + 16) {
      const p = r.player;
      const goal = targets(r).reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b));
      steer(r, goal);
    }
    expect(r.result).toBe('won');
    expect(new Set(r.photos).size).toBe(6);
    expect(r.score).toBeGreaterThan(1500);
  });
}

test('default time limits and goals stay the same, with more leeway on easy and less on hard', () => {
  const seconds = [128, 128, 164, 182, 165, 85, 210];
  const targets = [60, 63, 90, 105, 72, 60, 82];
  for (let i = 0; i < seconds.length; i++) {
    const level = makeLevel(i);
    expect(level.difficulty.name).toBe('My life now');
    expect(level.seconds).toBe(seconds[i]);
    expect(level.target).toBe(targets[i]);
    setDifficulty(level, 'easy');
    expect(newRound(level).left).toBeGreaterThan(seconds[i]);
    setDifficulty(level, 'hard');
    expect(level.difficulty.name).toBe('Jolka');
    expect(newRound(level).left).toBeLessThan(seconds[i]);
    expect(level.seconds).toBeGreaterThan(level.target);
    setDifficulty(level, 'medium');
    expect(newRound(level).left).toBe(seconds[i]);
    expect(level.target).toBe(targets[i]);
    if (level.mode === 'flight') expect(level.tip).toContain('108 kwiatów');
  }
});

test('Mama notices Mi at different distances and pursues her faster and longer on hard', () => {
  const rounds = ['easy', 'medium', 'hard'].map((key) => newRound(makeLevel(0, key)));
  for (const r of rounds) {
    Object.assign(r.mama, { x: 0, z: 5, y: 0, yaw: Math.PI });
    Object.assign(r.player, { x: 0, z: 25, y: 0 });
    simulate(r, 0.01);
  }
  expect(rounds.map((r) => !!r.chase)).toEqual([false, false, true]);
  for (const r of rounds) {
    Object.assign(r.mama, { x: 0, z: 5, y: 0, yaw: Math.PI });
    r.player.z = 16;
    simulate(r, 0.01);
  }
  const [easy, normal, hard] = rounds;
  expect(easy.chase).toBeGreaterThan(0);
  expect(easy.chase).toBeLessThan(normal.chase);
  expect(normal.chase).toBe(3.6);
  expect(hard.chase).toBeGreaterThan(normal.chase);
  expect(easy.mama.speed).toBeLessThan(normal.mama.speed);
  expect(normal.mama.speed).toBeCloseTo(10.3 + 11 * 0.16);
  expect(hard.mama.speed).toBeGreaterThan(normal.mama.speed);
});

test('replays change dress positions and matching mirrors without changing the level', () => {
  const a = newRound(levels[2], () => 0.01),
    b = newRound(levels[2], () => 0.99);
  expect(a.dresses.map((d) => d.x)).not.toEqual(b.dresses.map((d) => d.x));
  expect(a.dresses.map((d) => d.mirror.name)).not.toEqual(b.dresses.map((d) => d.mirror.name));
  a.worn = a.dresses[0];
  const wrong = a.level.mirrors.find((m) => m !== a.worn.mirror);
  Object.assign(a.player, wrong);
  simulate(a, 0.1);
  expect(a.photos.length).toBe(0);
  Object.assign(a.player, a.worn.mirror);
  simulate(a, 0.1);
  expect(a.photos.length).toBe(1);
});

test('jump clears a bench, cannot double-jump and lands back on the floor', () => {
  const r = newRound(salon);
  const bench = salon.walls.find((a) => a.low);
  Object.assign(r.player, { x: bench.x - 4, z: bench.z, y: bench.y, yaw: Math.PI / 2 });
  simulate(r, 0.37, { forward: 1 });
  expect(r.player.x).toBeLessThan(bench.x - 1);
  simulate(r, 0.35, { forward: 1, jump: true });
  expect(r.player.x).toBeGreaterThan(bench.x + 1);
  expect(r.player.y).toBeGreaterThan(bench.y + 2);
  simulate(r, 0.16, { jump: true });
  expect(r.player.vy).toBeLessThan(0);
  simulate(r, 0.45);
  expect(r.player.grounded).toBe(true);
  expect(r.player.y).toBeCloseTo(ground(salon, r.player.x, r.player.z));
});

test('a raised dress needs a jump and a buffered jump fires on landing', () => {
  const r = newRound(levels[3]);
  simulate(r, 0.75, { forward: 1 });
  expect(r.worn).toBeNull();
  simulate(r, 0.26, { forward: 1, jump: true });
  expect(r.worn).toBeTruthy();
  simulate(r, 0.34);
  simulate(r, 0.16, { jump: true });
  expect(r.player.vy).toBeGreaterThan(0);
});

test('a spring launches Mi, grants a time bonus once, and can be bypassed quietly', () => {
  const r = newRound(salon);
  Object.assign(r.player, salon.pads[0]);
  simulate(r, 0.1, { sneak: true });
  expect(r.player.grounded).toBeTrue();
  simulate(r, 0.4);
  expect(r.player.y).toBeGreaterThan(5);
  expect(r.left).toBeGreaterThan(salon.seconds + 4);
  simulate(r, 2);
  expect(r.feathers).toHaveLength(1);
  expect(r.score).toBe(350);
  expect(badges(r)).toEqual([true, false, true]);
});

test('every room has its own instructions and six white bridal designs', () => {
  for (const level of levels) {
    const r = newRound(level);
    expect(level.guide).toHaveLength(3);
    expect(r.dresses.every((d) => d.color === 0xffffff)).toBeTrue();
    expect(new Set(r.dresses.map((d) => d.cut)).size).toBe(6);
  }
});

test('outside the spotlight Mama can still see Mi and hear running', () => {
  for (const level of levels.slice(2)) {
    const r = newRound(level);
    Object.assign(r.player, level.start);
    Object.assign(r.mama, { ...level.start, z: r.player.z - 7, yaw: Math.PI });
    simulate(r, 0.02);
    expect(r.inSpotlight).toBeFalse();
    expect(r.chase).toBeGreaterThan(0);
    r.chase = 0;
    r.mama.yaw = 0;
    simulate(r, 0.04, { forward: 1 });
    expect(r.chase).toBeGreaterThan(0);
  }
});

test('spotlight alerts Mama from across the room unless Mi sneaks', () => {
  for (const sneak of [true, false]) {
    const r = newRound(levels[2]);
    Object.assign(r.player, r.spots[0], { z: r.spots[0].z + 5 });
    simulate(r, 0.1, { sneak });
    expect(r.inSpotlight).toBeTrue();
    expect(distance(r.mama, r.player)).toBeGreaterThan(19);
    expect(!!r.chase).toBe(!sneak);
  }
});

test('a screen blocks sight but fast footsteps give Mi away', () => {
  const r = newRound(salon);
  Object.assign(r.mama, { x: 6, z: 11, yaw: 0 });
  Object.assign(r.player, { x: 6, z: 7 });
  simulate(r, 0.1, { forward: 1, sneak: true });
  expect(r.chase).toBe(0);
  simulate(r, 0.1, { forward: 1 });
  expect(r.chase).toBeGreaterThan(0);
});

test('a flowerbed gives cover behind it, but standing on the edge leaves Mi exposed', () => {
  const garden = levels[1];
  const bed = garden.walls.find((b) => b.bed);
  const r = newRound(garden);
  const z = bed.z - bed.h - 1;
  Object.assign(r.player, { x: bed.x, z, y: ground(garden, bed.x, z) });
  Object.assign(r.mama, { x: bed.x, z: bed.z + bed.h + 4, yaw: 0 });
  simulate(r, 0.05);
  expect(r.chase).toBe(0);
  Object.assign(r.player, { z: bed.z + bed.h - 0.2, y: bed.top });
  simulate(r, 0.05);
  expect(r.chase).toBeGreaterThan(0);
  simulate(r, 0.6);
  expect(r.hearts).toBe(2);
});

test('Mama can reach the centre and downhill edge of each raised flowerbed', () => {
  const garden = levels[1];
  for (const bed of garden.walls.filter((b) => b.bed)) {
    for (const z of [bed.z, bed.z - bed.h, bed.z + bed.h]) {
      const r = newRound(garden);
      Object.assign(r.player, { x: bed.x, z, y: bed.top });
      Object.assign(r.mama, { x: bed.x, z: bed.z + bed.h + 0.6, yaw: 0 });
      simulate(r, 2.2);
      expect(r.hearts).toBe(2);
    }
  }
});

test('Mama takes the next turn even when standing exactly on a shortest path corner', () => {
  const level = levels[3];
  const corner = level.corners.find((c) => Math.abs(c.x - 9.7) < 0.01 && Math.abs(c.z - 32.82) < 0.01);
  const r = newRound(level);
  Object.assign(r.mama, corner);
  r.chase = 3.6;
  r.last = { x: 9.2, z: 49.4 };
  r.safe = 1;
  simulate(r, 0.5);
  expect(distance(r.mama, corner)).toBeGreaterThan(2);
});

test('sneaking in a fitting booth breaks pursuit', () => {
  const r = newRound(salon);
  Object.assign(r.player, { x: -9, z: 8 });
  Object.assign(r.mama, { x: -9, z: 13, yaw: 0 });
  simulate(r, 0.05);
  expect(r.chase).toBeGreaterThan(0);
  simulate(r, 1.5, { sneak: true, forward: 1 });
  expect(r.hidden).toBe(true);
  expect(r.chase).toBe(0);
  expect(r.hearts).toBe(3);
});

test('the birds award their bonus once, and the helper distracts Mama', () => {
  const r = newRound(salon);
  Object.assign(r.player, salon.friends[0]);
  simulate(r, 0.3, { sneak: true });
  expect(r.secret).toBe(true);
  expect(r.distraction).toBeGreaterThan(6);
  expect(r.score).toBe(500);
  simulate(r, 0.3);
  simulate(r, 0.3, { sneak: true });
  expect(r.score).toBe(500);
});

test('dash cannot pass through a screen, and has a cooldown', () => {
  const r = newRound(salon);
  Object.assign(r.player, { x: 6, z: 13 });
  simulate(r, 0.4, { dash: true });
  expect(r.player.z).toBeGreaterThan(9.9);
  simulate(r, 0.1, { dash: true });
  expect(r.dash).toBe(0);
});

test('a shield absorbs one catch, three hits end the run, time also ends it', () => {
  const r = newRound(salon);
  r.shield = true;
  for (let i = 0; i < 4; i++) {
    r.safe = 0;
    Object.assign(r.mama, r.player);
    simulate(r, 0.01);
    expect(r.hearts).toBe(3 - i);
  }
  expect(r.result).toBe('caught');
  const late = newRound(salon);
  late.left = 0.05;
  simulate(late, 0.1);
  expect(late.result).toBe('time');
});

test('a pancake returns the gown to its own stand for ten seconds without losing earlier photos', () => {
  for (const level of levels) {
    const r = newRound(level);
    const d = r.dresses[0];
    const start = { ...d };
    r.photos.push(r.dresses[1]);
    r.worn = d;
    r.chain = 12;
    Object.assign(r.mama, r.player);
    const messages = [];
    tick(r, { turn: 0, forward: 0, drag: 0 }, 0.01, (type, text) => messages.push(text));
    expect(messages).toContain('Jesz naleśnik, musisz ściągnąć sukienkę! −1 ♥');
    expect(r.hearts).toBe(2);
    expect(r.full).toBe(10);
    expect(r.worn).toBeNull();
    expect(r.chain).toBe(0);
    expect(r.photos).toEqual([r.dresses[1]]);
    expect(targets(r)).toContain(d);
    expect(d).toEqual(start);
    expect(level.mirrors.some((m) => activeMirror(r, m))).toBeFalse();
    Object.assign(r.player, { x: d.x, y: d.y, z: d.z });
    simulate(r, 9.99);
    expect(r.worn).toBeNull();
    expect(distance(r.player, d)).toBeGreaterThan(1.86);
    expect(r.hearts).toBe(2);
    simulate(r, 0.02);
    expect(r.full).toBe(0);
    expect(r.worn).toBe(d);
    expect(newRound(level).full).toBe(0);
  }
});

test('pearls block the pancake and keep the gown, an empty-handed catch still gives a full belly', () => {
  for (const protectedByPearls of [true, false]) {
    const r = newRound(salon);
    const gown = protectedByPearls ? r.dresses.find((d) => d.shield) : null;
    r.worn = gown;
    r.shield = protectedByPearls;
    Object.assign(r.mama, r.player);
    simulate(r, 0.01);
    expect(r.shield).toBeFalse();
    expect(r.worn).toBe(gown);
    expect(r.full).toBe(protectedByPearls ? 0 : 10);
    expect(r.hearts).toBe(protectedByPearls ? 3 : 2);
  }
});

function rooftop(level, roof = true) {
  const r = newRound(level);
  const a = roof ? level.booths[0] : level.walls.find((b) => b.hedge);
  const y = roof ? a.y + 3.75 : a.top;
  Object.assign(r.player, { x: a.x, z: a.z, y, floor: y });
  Object.assign(r.mama, { x: a.x, z: a.z + 2.4, y: ground(level, a.x, a.z + 2.4), yaw: 0 });
  return r;
}

test('Mama backs off from high walls and booth roofs and warns Mi before a pancake lands', () => {
  for (const level of levels) {
    for (const roof of [false, true]) {
      const r = rooftop(level, roof);
      const calls = [];
      for (let i = 0; i < 140; i++)
        tick(r, { turn: 0, forward: 0, drag: 0 }, 0.01, (type, text) => calls.push(text));
      expect(calls).toContain('Schodź na dół, proszę!');
      expect(distance(r.mama, r.player)).toBeGreaterThan(5);
      expect(r.mama.lob).toBeTruthy();
      expect(r.hearts).toBe(3);
      simulate(r, 1.8);
      expect(r.hearts).toBe(2);
      expect(r.full).toBeGreaterThan(8);
    }
  }
});

test('a throw locks onto the roof, misses a moving Mi and respects the pearl shield', () => {
  const r = rooftop(salon);
  simulate(r, 1.35);
  const z = r.mama.lob.z;
  simulate(r, 0.35, { forward: 1 });
  expect(r.mama.lob.z).toBe(z);
  expect(distance(r.mama.lob, r.player)).toBeGreaterThan(3);
  simulate(r, 0.65, { forward: 1 });
  expect(r.hearts).toBe(3);
  const protectedMi = rooftop(salon);
  protectedMi.worn = protectedMi.dresses.find((d) => d.shield);
  protectedMi.shield = true;
  simulate(protectedMi, 3);
  expect(protectedMi.shield).toBeFalse();
  expect(protectedMi.hearts).toBe(3);
  expect(protectedMi.worn.shield).toBeTrue();
});

test('Mi can jump over a landing pancake or dash out, and the next throw needs a new warning', () => {
  for (const key of ['jump', 'dash']) {
    const r = rooftop(salon);
    simulate(r, 1.3);
    const shot = r.mama.lob;
    expect(shot.windup + shot.flight).toBeGreaterThanOrEqual(1.5);
    simulate(r, shot.windup + shot.flight - shot.age - 0.19);
    simulate(r, 0.22, { [key]: true });
    expect(r.hearts).toBe(3);
    expect(r.mama.lob).toBeNull();
    if (key === 'jump') {
      expect(distance(r.player, shot)).toBeLessThan(0.01);
      simulate(r, 1.6);
      expect(r.mama.lob).toBeTruthy();
      expect(r.hearts).toBe(3);
    }
  }
});

test('Mama only throws after landing on the wall and cannot aim through a gallery partition', () => {
  const r = newRound(salon);
  const pad = salon.pads[1];
  const gate = salon.walls.find((w) => w.hedge && w.x === pad.x);
  Object.assign(r.player, pad, { yaw: Math.PI });
  simulate(r, 0.52, { forward: 1 });
  Object.assign(r.mama, { x: gate.x, z: gate.z + 7, y: ground(salon, gate.x, gate.z + 7), yaw: 0 });
  simulate(r, 0.35);
  expect(r.player.y).toBeGreaterThan(gate.top);
  expect(r.mama.lob).toBeNull();
  simulate(r, 1.35);
  expect(r.player.y).toBeCloseTo(gate.top);
  expect(r.mama.lob?.y).toBeCloseTo(gate.top);
  const behind = rooftop(salon, false);
  Object.assign(behind.mama, { x: -10, z: gate.z, y: ground(salon, -10, gate.z) });
  simulate(behind, 0.1);
  expect(behind.mama.lob).toBeNull();
});

test('dropping into a booth protects Mi even if Mama already aimed at its roof', () => {
  const r = rooftop(salon);
  simulate(r, 1.3);
  expect(r.mama.lob).toBeTruthy();
  Object.assign(r.player, salon.booths[0]);
  simulate(r, 3.2);
  expect(r.hidden).toBeTrue();
  expect(r.mama.lob).toBeNull();
  expect(r.hearts).toBe(3);
});

test('a booth behind Mama does not trap her in a retreat and chase loop', () => {
  const r = newRound(salon);
  const perch = salon.solids.find((b) => b.target === salon.friends[1]);
  Object.assign(r.player, { x: perch.x, y: perch.top, z: perch.z });
  Object.assign(r.mama, { x: 9.2, y: 0, z: 29.92 });
  simulate(r, 1.15);
  expect(r.mama.lob).toBeTruthy();
  expect(clear(salon, r.mama, r.mama)).toBeTrue();
});

test('a gallery spring clears the hedge at running speed in each room', () => {
  for (const level of levels) {
    const r = newRound(level);
    const pad = level.pads[1];
    const gate = level.walls.find((w) => w.hedge && w.x === pad.x);
    Object.assign(r.player, pad, { yaw: pad.z > 0 ? 0 : Math.PI });
    simulate(r, 0.92, { forward: 1 });
    expect((r.player.z - gate.z) * Math.sign(pad.z)).toBeLessThan(-2);
    expect(r.feathers).toContain(pad);
  }
});

test('acceleration and braking are quick, and a high jump avoids a catch', () => {
  const r = newRound(salon);
  simulate(r, 0.1, { forward: 1 });
  expect(r.player.speed).toBeGreaterThan(13);
  simulate(r, 0.1);
  expect(r.player.speed).toBeLessThan(0.5);
  simulate(r, 0.35, { jump: true });
  Object.assign(r.mama, { x: r.player.x, z: r.player.z, y: 0 });
  simulate(r, 0.09);
  expect(r.hearts).toBe(3);
  simulate(r, 0.5);
  expect(r.hearts).toBe(2);
  expect(badges(r)[0]).toBeFalse();
});

test('pushing into a wide hedge does not slide Mi sideways to its far corner', () => {
  const r = newRound(salon);
  const b = salon.walls.find((w) => w.hedge && w.x < 0);
  Object.assign(r.player, { x: b.x - 2, z: b.z - 3, yaw: Math.PI, y: ground(salon, b.x - 2, b.z - 3) });
  simulate(r, 0.45, { forward: 1 });
  expect(r.player.x).toBeCloseTo(b.x - 2);
  expect(r.player.z).toBeCloseTo(b.z - b.h - 0.49);
});

test('no spotlight gives away Mi while she is still at the starting line', () => {
  for (const level of levels.slice(2)) {
    const r = newRound(level);
    simulate(r, 1);
    expect(r.chase).toBe(0);
  }
});

for (const mirror of levels[1].mirrors) {
  test('all six conservatory gowns can reach ' + mirror.name + ' using only movement controls', () => {
    const level = levels[1];
    for (let i = 0; i < 6; i++) {
      const r = newRound(level, () => 0.7);
      const dress = r.dresses[i];
      while (!r.result && !r.photos.length && r.elapsed < 25) {
        // Detour behind the north mirror to avoid snapping a photo on the way east.
        const detour = dress.z < -30 && mirror.x > 0 && r.player.x < 0;
        steer(r, !r.worn ? dress : detour ? { x: 2, z: -36 } : mirror);
      }
      expect(r.photos[0]).toBe(dress);
      expect(distance(r.player, mirror)).toBeLessThan(2.45);
    }
  });
}

test('the compass, illuminated frames and shutter agree for every dress in every room', () => {
  for (const level of levels) {
    const r = newRound(level);
    expect(level.mirrors.some((m) => activeMirror(r, m))).toBeFalse();
    for (const d of r.dresses) {
      r.worn = d;
      const active = level.mirrors.filter((m) => activeMirror(r, m));
      expect(active).toEqual(targets(r));
      expect(active).toHaveLength(level.index < 2 ? 4 : 1);
    }
  }
});

test('the bottled letter can only be opened once, on tiptoe at the fountain', () => {
  const r = newRound(levels[1]);
  simulate(r, 0.1, { sneak: true });
  expect(r.letter).toBeFalse();
  Object.assign(r.player, { x: -1, z: 4.1, y: 0 });
  simulate(r, 0.1);
  expect(r.letter).toBeFalse();
  for (let i = 0; i < 2; i++) {
    simulate(r, 0.1, { sneak: true });
    expect(r.letter).toBeTrue();
    expect(r.score).toBe(350);
    simulate(r, 0.1);
  }
  expect(newRound(r.level).letter).toBeFalse();
});

test('cabins hide on entry, stop movement through the back and let Mi back out', () => {
  for (const level of levels)
    for (const b of level.booths) {
      const r = newRound(level),
        door = b.door || 1;
      Object.assign(r.player, b, { z: b.z + 2.7 * door, yaw: door === 1 ? 0 : Math.PI });
      simulate(r, 0.72, { forward: 1 });
      expect(r.hidden).toBeTrue();
      expect((r.player.z - b.z) * door).toBeGreaterThan(-1.3);
      simulate(r, 0.4, { forward: -1 });
      expect(r.hidden).toBeFalse();
      expect((r.player.z - b.z) * door).toBeGreaterThan(1.6);
    }
});

test('brushing the outside of a cabin never hides Mi or lets her dash inside', () => {
  const r = newRound(salon),
    b = salon.booths[0];
  Object.assign(r.player, { x: b.x - 3, z: b.z, yaw: Math.PI / 2 });
  simulate(r, 0.4, { forward: 1, dash: true });
  expect(r.player.x).toBeLessThan(b.x - 1.6);
  expect(r.hidden).toBeFalse();
});

test('mirror glass blocks running through the frame', () => {
  const r = newRound(salon),
    m = salon.mirrors[0];
  Object.assign(r.player, { x: m.x, z: m.z + 3 });
  simulate(r, 0.5, { forward: 1 });
  expect(r.player.z).toBeGreaterThan(m.z + 0.5);
});

test('the opening between columns stays passable up to the visible column bases', () => {
  for (const level of levels)
    for (const a of level.arches)
      for (const offset of [-5, -3.7, 0, 3.7, 5]) {
        const r = newRound(level);
        const sign = Math.sign(a.x);
        const x = a.x + sign * 2.5,
          z = a.z + offset;
        Object.assign(r.player, { x, z, y: ground(level, x, z), yaw: (-sign * Math.PI) / 2 });
        simulate(r, 0.27, { forward: 1 });
        const gap = sign * (r.player.x - a.x);
        if (Math.abs(offset) === 5) expect(gap).toBeGreaterThan(1);
        else expect(gap).toBeLessThan(0);
      }
});

test('jumping inside a closed booth cannot reveal Mi through the canopy', () => {
  const r = newRound(salon);
  const b = salon.booths[0];
  Object.assign(r.player, b);
  simulate(r, 0.1);
  const keys = { forward: 0, turn: 0, drag: 0, jump: true };
  for (let i = 0; i < 120; i++) {
    tick(r, keys, 1 / 144, () => {});
    expect(r.hidden).toBeTrue();
  }
  Object.assign(r.player, { y: b.y + 5, grounded: false });
  simulate(r, 0.5);
  expect(r.hidden).toBeFalse();
  expect(r.player.y).toBeCloseTo(b.y + 3.75);
});

test('the conservatory has open terraces and a working two-way floral shortcut', () => {
  const r = newRound(levels[1]);
  expect(r.level.arches).toHaveLength(0);
  const [a, b] = r.level.portals;
  Object.assign(r.player, a);
  simulate(r, 0.1);
  expect(distance(r.player, a)).toBeLessThan(1);
  simulate(r, 0.1, { dash: true });
  expect(distance(r.player, b)).toBeLessThan(2);
  simulate(r, 2.1);
  expect(distance(r.player, b)).toBeLessThan(2);
  simulate(r, 0.1, { dash: true });
  expect(distance(r.player, a)).toBeLessThan(2);
});

test('walls have a solid footing under the full length even across ramp breaks', () => {
  for (const level of levels)
    for (const b of level.walls) {
      for (let i = 0; i <= 10; i++)
        for (let j of [-1, 1]) {
          const y = ground(level, b.x + b.w * (i / 5 - 1), b.z + b.h * j);
          expect(b.bottom <= y && b.top >= y).toBeTrue();
        }
    }
});

test('the chase camera stays in front of short wall ends, glass and booth backs', () => {
  const ends = salon.walls.filter((b) => b.partition && b.h <= 5);
  expect(ends).toHaveLength(4);
  for (const w of ends) {
    const p = { x: w.x - 2, z: w.z, y: w.y, yaw: -Math.PI / 2 };
    expect(cameraDistance(salon, p, 4.6)).toBeLessThan(1.3);
    p.yaw = Math.PI / 2;
    expect(cameraDistance(salon, p, 4.6)).toBeCloseTo(4.6);
  }
  for (const b of [salon.booths[0], salon.mirrors[0]]) {
    const p = { x: b.x, z: b.z - 2.3, y: b.y, yaw: 0 };
    expect(cameraDistance(salon, p, 4.6)).toBeLessThan(2);
  }
});

test('photo camera does not stand inside the flowerbed in front of the east mirror', () => {
  const garden = levels[1],
    mirror = garden.mirrors[2];
  const p = { ...mirror, x: mirror.x - 1.3, yaw: 0 };
  expect(cameraDistance(garden, p, 3.86)).toBeLessThan(3.86);
  const yaw = portraitYaw(garden, p);
  expect(cameraDistance(garden, { ...p, yaw }, 3.86)).toBeCloseTo(3.86);
});

test('the chase camera clears the canopy, helpers and uncollected gowns', () => {
  const r = newRound(salon);
  const behind = (x, z, yaw = 0) => cameraDistance(salon, { x, z, y: ground(salon, x, z), yaw }, 4.65, r);
  expect(behind(-9, 8.5, Math.PI)).toBeLessThan(1);
  expect(behind(7, 26)).toBeLessThan(2);
  expect(behind(-28, -32.5)).toBeLessThan(2);
  r.worn = r.dresses.find((d) => d.x === -28 && d.z === -30);
  expect(behind(-28, -32.5)).toBeGreaterThan(4);
  r.photos.push(r.worn);
  r.worn = null;
  expect(behind(-28, -32.5)).toBeGreaterThan(4);
  const b = salon.booths[0];
  Object.assign(r.player, b, { z: b.z + 1.36, yaw: Math.PI });
  simulate(r, 0.1);
  expect(r.hidden).toBeTrue();
});

test('diagonal approaches to a gown keep the chase view until pickup or a jump', () => {
  for (const [level, i, offset] of [
    [salon, 0, 1.4],
    [levels[3], 4, 1.65],
  ]) {
    const r = newRound(level, () => 0.999);
    const d = r.dresses[i];
    const x = d.x + offset,
      z = d.z + offset;
    const p = { x, z, y: ground(level, x, z), yaw: -Math.PI / 4 };
    expect(cameraDistance(level, p, 4.55, r)).toBeCloseTo(4.55);
    p.yaw += Math.PI;
    expect(cameraDistance(level, p, 4.55, r)).toBeLessThan(1);
  }
});

test('turning inside a booth brings the camera overhead before walking out', () => {
  const r = newRound(salon);
  const b = salon.booths[0];
  Object.assign(r.player, b, { z: b.z + 1.5, yaw: Math.PI });
  simulate(r, 0.01);
  expect(r.hidden).toBeTrue();
  const inside = cameraDistance(salon, r.player, 6.6, r);
  simulate(r, 0.04, { forward: 1 });
  expect(r.hidden).toBeFalse();
  expect(Math.abs(cameraDistance(salon, r.player, 4.55, r) - inside)).toBeLessThan(0.5);
});
