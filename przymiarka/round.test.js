import { test, expect } from 'bun:test';
import { runInNewContext } from 'node:vm';

// Run the same plain script loaded by the static HTML page.
const source = await Bun.file(import.meta.dir + '/round.js').text();
const { salon, newRound, tick, waypoint, distance, angle, bearing, clamp, targets } = runInNewContext(
  source + '\n({salon, newRound, tick, waypoint, distance, angle, bearing, clamp, targets})'
);

function simulate(r, seconds, input = {}) {
  const keys = { forward: 0, turn: 0, drag: 0, dash: false, sneak: false, ...input };
  for (let i = 0; i < seconds * 100; i++) tick(r, keys, 0.01, () => {});
}

test('six different dresses can be photographed in one continuous run', () => {
  const r = newRound();
  const order = [0, 2, 5, 4, 3, 1];
  while (!r.result) {
    const p = r.player;
    const target = r.worn
      ? [...targets(r)].sort((a, b) => distance(a, p) - distance(b, p))[0]
      : salon.dresses[order[r.photos.length]];
    const dest = waypoint(p, target);
    const delta = angle(bearing(p, dest) - p.yaw);
    simulate(r, 0.01, {
      turn: clamp(delta * 7, -1, 1),
      forward: Math.abs(delta) < 0.3 ? Math.min(1, distance(p, dest) / 1.7) : 0,
      dash: !r.pose && !r.safe && distance(p, r.mama) < 3 && distance(p, dest) > 3 && Math.abs(delta) < 0.6,
    });
  }
  expect(r.result).toBe('won');
  expect(new Set(r.photos).size).toBe(6);
  expect(r.score).toBeGreaterThan(1500);
});

test('a screen blocks sight but fast footsteps give Mi away', () => {
  const r = newRound();
  Object.assign(r.mama, { x: -7, z: 6, yaw: 0 });
  Object.assign(r.player, { x: -7, z: 2 });
  simulate(r, 0.1, { forward: 1, sneak: true });
  expect(r.chase).toBe(0);
  simulate(r, 0.1, { forward: 1 });
  expect(r.chase).toBeGreaterThan(0);
});

test('sneaking in a fitting booth breaks pursuit', () => {
  const r = newRound();
  Object.assign(r.player, salon.booths[0]);
  Object.assign(r.mama, { x: -9, z: 12, yaw: 0 });
  simulate(r, 0.05);
  expect(r.chase).toBeGreaterThan(0);
  simulate(r, 1.1, { sneak: true });
  expect(r.hidden).toBe(true);
  expect(r.chase).toBe(0);
  expect(r.hearts).toBe(3);
});

test('the birds award their bonus once, and the helper distracts Mama', () => {
  const r = newRound();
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
  const r = newRound();
  Object.assign(r.player, { x: 7, z: 13 });
  simulate(r, 0.4, { dash: true });
  expect(r.player.z).toBeGreaterThan(10.9);
  simulate(r, 0.1, { dash: true });
  expect(r.dash).toBe(0);
});

test('a shield absorbs one catch, three hits end the run, time also ends it', () => {
  const r = newRound();
  r.shield = true;
  for (let i = 0; i < 4; i++) {
    r.safe = 0;
    Object.assign(r.mama, r.player);
    simulate(r, 0.01);
    expect(r.hearts).toBe(3 - i);
  }
  expect(r.result).toBe('caught');
  const late = newRound();
  late.left = 0.05;
  simulate(late, 0.1);
  expect(late.result).toBe('time');
});
