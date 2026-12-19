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
test('waves surround a stationary player, water reloads and holding fire while dodging clears the arena', () => {
  const idle = start(4);
  input(idle, {}, 3500);
  expect(idle.result).toBe('lost');
  const r = start(4);
  let refills = 0;
  while (!r.result && r.elapsed < 130) {
    const t = r.elapsed;
    const before = r.reload;
    input(r, { turn: Math.cos(t * 1.35), forward: Math.sin(t * 1.35), sneak: true });
    if (!before && r.reload) refills++;
  }
  expect(refills).toBeGreaterThan(2);
  expect(r.result).toBe('won');
  expect(r.progress).toBe(r.level.total);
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
