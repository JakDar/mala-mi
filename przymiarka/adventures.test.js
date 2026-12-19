import { test, expect } from 'bun:test';
import { runInNewContext } from 'node:vm';

const source = await Promise.all(
  ['adventures', 'round'].map((name) => Bun.file(import.meta.dir + '/' + name + '.js').text())
);
const { makeLevel, newRound, tick, clamp, badges } = runInNewContext(
  source.join('\n') + '\n({makeLevel,newRound,tick,clamp,badges})'
);
const start = (i) => newRound(makeLevel(i), () => 0.5);
function input(r, keys = {}, frames = 5) {
  const cmd = { turn: 0, forward: 0, ...keys };
  for (let i = 0; i < frames; i++) tick(r, cmd, 0.01, () => {});
}
for (const index of [4, 5, 6]) {
  test('stage ' + (index + 1) + ' ends on timeout and can restart from the same layout', () => {
    const r = start(index);
    r.left = 0.01;
    input(r);
    expect(r.result).toBe('time');
    const fresh = newRound(r.level);
    expect(fresh.hearts).toBe(3);
    expect(fresh.feathers).toEqual([]);
    expect(fresh.progress).toBe(0);
    expect(fresh.level.pads).toHaveLength(3);
  });
}
test('the forest starts quiet, with six white boho gowns and a single destination', () => {
  const r = start(4);
  expect(r.level.radius).toBeGreaterThan(40);
  expect(r.dresses).toHaveLength(6);
  expect(new Set(r.dresses.map((d) => d.cut)).size).toBe(6);
  input(r, {}, 350);
  expect(r.enemies).toHaveLength(0);
  expect(r.mama.speed).toBeGreaterThan(0);
  for (const d of r.dresses) {
    expect(d.color).toBe(0xffffff);
    expect(d.mirror).toBe(r.level.mirrors[0]);
    expect(Math.hypot(d.x, d.z)).toBeLessThan(r.level.radius);
  }
});

function wear(r, i = 0) {
  Object.assign(r.player, { x: r.dresses[i].x, z: r.dresses[i].z });
  input(r, {}, 1);
  expect(r.worn).toBe(r.dresses[i]);
}

test('a stain costs points and the worn dress, never a photo or heart, and that dress is recoverable', () => {
  const r = start(4);
  wear(r);
  expect(new Set(r.enemies.map((a) => a.cargo)).size).toBeGreaterThanOrEqual(3);
  const a = r.enemies[0];
  Object.assign(a, { x: r.player.x + 0.2, z: r.player.z, delay: 0 });
  r.score = 500;
  input(r);
  expect(r.score).toBeLessThan(500);
  expect(r.stain.cargo).toBe(a.cargo);
  expect(r.hearts).toBe(3);
  expect(r.worn).toBeNull();
  expect(r.enemies).toHaveLength(0);
  expect(r.progress).toBe(0);
  expect(r.photos).toHaveLength(0);
  input(r, {}, 130);
  expect(r.worn).toBeNull();
  input(r, { turn: 1 }, 50);
  wear(r);
  Object.assign(r.player, { x: 0, z: 2 });
  input(r, {}, 100);
  expect(r.progress).toBe(1);
  expect(r.photos).toEqual([r.dresses[0]]);
  expect(r.enemies).toHaveLength(0);
  expect(r.worn).toBeNull();
  expect(newRound(r.level).photos).toHaveLength(0);
});

test('mouse fire follows the pointer independently of movement and ignores a closer off-axis carrier', () => {
  const r = start(4);
  wear(r);
  const p = r.player;
  r.enemies.length = 2;
  const [near, far] = r.enemies;
  Object.assign(near, { x: p.x, z: p.z - 3, hp: 1, speed: 0, delay: 0 });
  Object.assign(far, { x: p.x + 7, z: p.z, hp: 1, speed: 0, delay: 0 });
  input(r, { sneak: true }, 5);
  expect(r.water).toBe(r.level.tank);
  input(r, { forward: 1, aimX: far.x, aimZ: far.z, fire: true }, 1);
  expect(r.shots[0].vx).toBeGreaterThan(30);
  expect(r.player.z).toBeLessThan(r.dresses[0].z);
  input(r, {}, 24);
  expect(r.enemies).toEqual([near]);
  expect(r.progress).toBe(0);
  input(r, { auto: true }, 25);
  expect(r.enemies).toHaveLength(0);
  expect(r.progress).toBe(0);
});

test('the water pistol can fire into empty space, runs dry and refills', () => {
  const r = start(4);
  for (let i = 0; i < 250 && !r.reload; i++) input(r, { fire: true, aimX: 12, aimZ: 20 }, 1);
  expect(r.water).toBe(0);
  expect(r.reload).toBeGreaterThan(0);
  input(r, {}, 200);
  expect(r.water).toBe(r.level.tank);
});

test('a cleared path stays quiet only briefly while Mi still has the gown', () => {
  const r = start(4);
  wear(r);
  r.enemies.length = 0;
  input(r, {}, 335);
  expect(r.enemies.length).toBeGreaterThan(0);
  expect(r.progress).toBe(0);
  Object.assign(r.player, { x: 0, z: 2 });
  input(r, {}, 460);
  expect(r.photos).toHaveLength(1);
  expect(r.enemies).toHaveLength(0);
});

test('the forest has solid tree islands and a solid mirror base, even at dash speed', () => {
  const r = start(4);
  for (const obstacle of [r.level.mirrors[0], ...r.level.groves]) {
    Object.assign(r.player, { x: obstacle.x, z: obstacle.z + 4 });
    r.cooldown = 0;
    input(r, { forward: 1, dash: true }, 29);
    expect(r.player.z - obstacle.z).toBeGreaterThan(1.5);
  }
});

test('Mama takes hearts on contact even between fittings, and dashing evades her', () => {
  const r = start(4);
  Object.assign(r.mama, { x: r.player.x, z: r.player.z });
  input(r, {}, 1);
  expect(r.hearts).toBe(2);
  r.safe = 0;
  input(r, { dash: true }, 1);
  expect(r.hearts).toBe(2);
});

test('a full forest run needs six different clean photos, with touch aiming or manual shooting', () => {
  for (const auto of [false, true]) {
    const r = start(4);
    while (!r.result && r.elapsed < r.level.seconds + 20) {
      const p = r.player;
      const dist = (a) => Math.hypot(a.x - p.x, a.z - p.z);
      const nearest = (a, b) => (dist(a) < dist(b) ? a : b);
      const goal = r.worn?.mirror || r.dresses.filter((d) => !r.photos.includes(d)).reduce(nearest);
      const enemy = r.enemies.filter((a) => a.delay <= 0).sort((a, b) => dist(a) - dist(b))[0];
      const aim = auto ? { auto } : enemy ? { fire: true, aimX: enemy.x, aimZ: enemy.z } : {};
      const len = Math.max(0.1, dist(goal));
      input(r, { ...aim, turn: (goal.x - p.x) / len, forward: (p.z - goal.z) / len, dash: dist(r.mama) < 3 });
    }
    expect(r.result).toBe('won');
    expect(new Set(r.photos).size).toBe(6);
    expect(r.progress).toBe(6);
  }
});

test('bubble flies through a complete slalom with steering, lift and descent', () => {
  const r = start(5);
  while (!r.result && r.elapsed < 100) {
    const g = r.level.gates[r.gate],
      p = r.player;
    input(r, { turn: clamp((g.x - p.x) * 0.6, -1, 1), lift: g.y > p.y + 0.8 + p.vy * 0.23 });
  }
  expect(r.result).toBe('won');
  expect(r.progress).toBe(r.level.total);
  expect(badges(r)[0]).toBeTrue();
});
test('missing hoops without steering cannot win', () => {
  const r = start(5);
  input(r, {}, 8500);
  expect(r.result).toBe('lost');
});
test('a fall costs a heart and returns Mi to the latest flag', () => {
  const r = start(6);
  input(r, { turn: 1 }, 150);
  expect(r.hearts).toBe(2);
  expect(r.player.grounded).toBeTrue();
  expect(r.checkpoint).toBe(0);
});

test('a late jump off a flag still aims at the immediately following raft', () => {
  const r = start(6);
  while (r.standing === 0 && !r.result) input(r, { forward: 1 }, 1);
  input(r, { forward: 1 }, 8);
  input(r, { forward: 1, jump: true }, 1);
  expect(r.landing).toBe(r.rafts[1]);
});

test('lilies keep moving smoothly through the respawn delay', () => {
  const r = start(6);
  while (!r.hits && !r.result) input(r, { turn: 1 }, 1);
  const lily = r.rafts.find((a) => a.moving);
  for (let i = 0; i < 75; i++) {
    const before = lily.x;
    input(r, {}, 1);
    expect(Math.abs(lily.x - before)).toBeLessThan(0.03);
  }
});
test('cross the moving rafts with directional inputs and jumps', () => {
  const r = start(6);
  while (!r.result && r.elapsed < 130) {
    const p = r.player,
      dest = r.rafts[r.progress + 1];
    const dx = dest.x - p.x,
      dz = p.z - dest.z;
    input(r, { turn: clamp(dx * 0.8, -1, 1), forward: clamp(dz * 0.8, -1, 1), jump: p.grounded && dz < 7.8 });
  }
  expect(r.result).toBe('won');
  expect(r.hits).toBe(0);
  expect(r.checkpoint).toBeGreaterThan(0);
});

test('exactly six misses still win the flight, seven end it immediately', () => {
  for (const misses of [6, 7]) {
    const r = start(5);
    while (!r.result && r.elapsed < 85) {
      const g = r.level.gates[r.gate];
      r.player.x = g.x + (r.gate < misses ? 4 : 0);
      r.player.y = g.y - 0.8;
      r.player.z = g.z + 0.01;
      input(r, {}, 1);
    }
    expect(r.result).toBe(misses === 6 ? 'won' : 'lost');
    expect(r.hits).toBe(misses);
    expect(badges(r)[0]).toBeFalse();
  }
});

test('each feather gives time and points once, and retries reset collection', () => {
  for (const index of [4, 5, 6]) {
    const r = start(index);
    const pad = r.level.pads[0];
    Object.assign(r.player, { x: pad.x, y: pad.y - 0.8, z: pad.z + 0.25 });
    input(r, {}, 2);
    expect(r.feathers).toEqual([pad]);
    expect(r.left).toBeCloseTo(r.level.seconds + 4.98, 3);
    const score = r.score;
    input(r, {}, 1);
    expect(r.score).toBe(score);
    expect(newRound(r.level).feathers).toEqual([]);
  }
});

test('a moving lily carries Mi and never moves the starting layout on retry', () => {
  const r = start(6);
  const i = r.rafts.findIndex((a) => a.moving);
  const x = r.level.rafts[i].x;
  r.standing = i;
  Object.assign(r.player, r.rafts[i]);
  input(r, {}, 95);
  expect(r.player.x).toBeCloseTo(r.rafts[i].x);
  expect(r.rafts[i].x).not.toBeCloseTo(x);
  expect(newRound(r.level).rafts[i].x).toBe(x);
});

test('holding jump chains landings, but steering is needed to reach the lighthouse', () => {
  const r = start(6);
  input(r, { forward: 1, lift: true }, 5000);
  expect(r.progress).toBeGreaterThanOrEqual(6);
  expect(r.result).toBe('lost');
  expect(r.standing).toBe(r.checkpoint);
  expect(r.checkpoint).toBeGreaterThan(0);
});

test('pressing dash and a direction together uses the current direction', () => {
  const r = start(4);
  const z = r.player.z;
  input(r, { turn: 1, dash: true }, 12);
  expect(r.player.x).toBeGreaterThan(1.9);
  expect(r.player.z).toBeCloseTo(z);
});
