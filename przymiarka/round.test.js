import { test, expect } from 'bun:test';
import { runInNewContext } from 'node:vm';

const source =
  (await Bun.file(import.meta.dir + '/adventures.js').text()) +
  '\n' +
  (await Bun.file(import.meta.dir + '/round.js').text());
const { makeLevel, newRound, tick, waypoint, distance, angle, bearing, clamp, targets, ground, clear, badges } =
  runInNewContext(
    source +
      '\n({makeLevel, newRound, tick, waypoint, distance, angle, bearing, clamp, targets, ground, clear, badges})'
  );
const levels = [0, 1, 2, 3].map(makeLevel);
const salon = levels[0];
function simulate(r, seconds, input = {}) {
  const keys = { forward: 0, turn: 0, drag: 0, dash: false, sneak: false, jump: false, ...input };
  for (let i = 0; i < seconds * 100; i++) tick(r, keys, 0.01, () => {});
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
  test(level.name + ' can be completed using only movement controls', () => {
    const r = newRound(level, () => 0.76);
    while (!r.result && r.elapsed < level.seconds + 16) {
      const p = r.player;
      const goal = targets(r).reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b));
      const dest = waypoint(level, p, goal),
        d = distance(p, dest);
      const delta = angle(bearing(p, dest) - p.yaw);
      simulate(r, 0.06, {
        turn: clamp(delta * 6, -1, 1),
        forward: Math.abs(delta) < 0.37 ? Math.min(1, d / 2.5) : 0,
        jump:
          p.grounded &&
          ((goal.rise && d < 7 && dest === goal) ||
            distance(p, r.mama) < 3 ||
            level.platforms.some((a) => distance(a, p) < 5)),
        dash: !r.pose && !r.safe && distance(p, r.mama) < 4 && d > 5 && Math.abs(delta) < 0.45,
      });
    }
    expect(r.result).toBe('won');
    expect(new Set(r.photos).size).toBe(6);
    expect(r.score).toBeGreaterThan(1500);
  });
}

test('replays change dress positions and matching mirrors without changing the level', () => {
  const a = newRound(levels[1], () => 0.01),
    b = newRound(levels[1], () => 0.99);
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

test('spotlight alerts Mama unless Mi sneaks', () => {
  for (const sneak of [true, false]) {
    const r = newRound(levels[2]);
    Object.assign(r.player, r.spots[0], { z: r.spots[0].z + 5 });
    simulate(r, 0.1, { sneak });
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

test('sneaking in a fitting booth breaks pursuit', () => {
  const r = newRound(salon);
  Object.assign(r.player, salon.booths[0]);
  Object.assign(r.mama, { x: -9, z: 9, yaw: 0 });
  simulate(r, 0.05);
  expect(r.chase).toBeGreaterThan(0);
  simulate(r, 1.1, { sneak: true });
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
