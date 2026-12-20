import { test, expect } from 'bun:test';
import { runInNewContext } from 'node:vm';

const source = await Promise.all(
  ['adventures', 'round'].map((name) => Bun.file(import.meta.dir + '/' + name + '.js').text())
);
const { makeLevel, newRound, tick, nextIsland, badges } = runInNewContext(
  source.join('\n') + '\n({makeLevel,newRound,tick,nextIsland,badges})'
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

test('Mi stays inside the forest when dashing, can slide along the edge and run back in', () => {
  const r = start(4);
  const p = r.player;
  const radius = () => Math.hypot(p.x, p.z);
  input(r, { forward: -1 }, 65);
  input(r, { forward: -1, dash: true, jump: true }, 40);
  expect(radius()).toBeCloseTo(r.level.radius);
  input(r, { turn: 1, forward: -1 }, 75);
  expect(radius()).toBeCloseTo(r.level.radius);
  expect(p.x).toBeGreaterThan(4);
  input(r, { forward: 1 }, 50);
  expect(radius()).toBeLessThan(r.level.radius - 4);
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

test('a forest pancake ends the pack chase before a stain or a photo and lets Mi rewear the gown', () => {
  const r = start(4);
  wear(r);
  const gown = r.worn;
  Object.assign(r.player, { x: 0, z: 2.7 });
  Object.assign(r.mama, r.player);
  Object.assign(r.enemies[0], { x: 0, z: 2.7, delay: 0 });
  input(r, {}, 1);
  expect(r.full).toBe(10);
  expect(r.hearts).toBe(2);
  expect(r.hits).toBe(1);
  expect(r.worn).toBeNull();
  expect(r.stain).toBeNull();
  expect(r.enemies).toHaveLength(0);
  expect(r.shots).toHaveLength(0);
  expect(r.progress).toBe(0);
  expect(r.score).toBe(0);
  Object.assign(r.player, { x: gown.x, z: gown.z });
  input(r, {}, 999);
  expect(r.worn).toBeNull();
  input(r, {}, 2);
  expect(r.worn).toBe(gown);
  expect(r.enemies.length).toBeGreaterThan(0);
  expect(newRound(r.level).full).toBe(0);
});

test('water has to reach Mama, then she throws at fixed spots for ten seconds', () => {
  const r = start(4);
  const m = r.mama;
  Object.assign(m, { x: 0, z: 33 });
  const calls = [];
  const cmd = { turn: 0, forward: 0, tap: true, aimX: m.x, aimZ: m.z };
  tick(r, cmd, 0.01, () => {});
  expect(m.rage).toBe(0);
  for (let i = 0; i < 35; i++) tick(r, cmd, 0.01, (type, text) => calls.push(text));
  expect(m.rage).toBeGreaterThan(9.7);
  expect(calls).toContain('Mi, tak nie wolno!');
  expect(r.shots).toHaveLength(0);
  input(r, { tap: true, aimX: m.x, aimZ: m.z }, 90);
  expect(m.rage).toBeLessThan(9);
  expect(r.hearts).toBe(3);
  const spot = m.lob.x;
  input(r, { turn: 1 }, 39);
  expect(m.lob.x).toBe(spot);
  expect(r.player.x - spot).toBeGreaterThan(3);
  input(r, {}, 90);
  expect(r.hearts).toBe(3);
  input(r, {}, 310);
  expect(r.hearts).toBe(2);
  expect(r.full).toBeGreaterThan(0);
  input(r, {}, 460);
  expect(m.rage).toBe(0);
  expect(m.lob).toBeNull();
  expect(newRound(r.level).mama.rage).toBe(0);
});

const eachMode = test.each(['easy', 'medium', 'hard']);

eachMode('all pancakes in a full ten-second volley on %s can be dodged in place', (mode) => {
  const r = newRound(makeLevel(4, mode), () => 0.5);
  const m = r.mama;
  Object.assign(m, { x: 0, z: r.player.z - 7 });
  input(r, { tap: true, aimZ: m.z, aimX: m.x }, 30);
  expect(m.rage).toBeGreaterThan(9.7);
  const end = r.elapsed + m.rage;
  let landings = 0;
  while (r.elapsed < end - 0.001) {
    const shot = m.lob;
    const jump = shot && r.player.grounded && shot.windup + shot.flight - shot.age < 0.28;
    tick(r, { turn: 0, forward: 0, jump }, 0.01, (type) => {
      if (type === 'landing') landings++;
    });
  }
  expect(landings).toBeGreaterThanOrEqual(3);
  expect(r.hearts).toBe(3);
  expect(m.rage).toBe(0);
  expect(m.lob).toBeNull();
});

eachMode('a full forest run on %s needs six clean photos with touch aiming or manual shooting', (mode) => {
  for (const auto of [false, true]) {
    const r = newRound(makeLevel(4, mode), () => 0.5);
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

test('forest chases scale both pursuers and the delay before reinforcements', () => {
  const [easy, normal, hard] = ['easy', 'medium', 'hard'].map((key) => {
    const r = newRound(makeLevel(4, key), () => 0.5);
    const d = r.dresses[0];
    Object.assign(r.mama, { x: d.x, z: d.z + 5 });
    wear(r);
    return r;
  });
  expect(normal.mama.speed).toBe(7.3);
  expect(easy.mama.speed).toBeLessThan(normal.mama.speed);
  expect(hard.mama.speed).toBeGreaterThan(normal.mama.speed);
  expect(easy.enemies[0].speed).toBeLessThan(normal.enemies[0].speed);
  expect(normal.enemies[0].speed).toBe(9.6);
  expect(hard.enemies[0].speed).toBeGreaterThan(normal.enemies[0].speed);
  expect(easy.reinforce).toBeGreaterThan(normal.reinforce);
  expect(hard.reinforce).toBeLessThan(normal.reinforce);
});

test('each feather gives points once, plus health on the rocket or time elsewhere', () => {
  for (const index of [4, 5, 6]) {
    const r = start(index);
    const pad = r.level.pads[0];
    Object.assign(r.player, { x: pad.x, y: pad.y - 0.8, z: pad.z + 0.25, grounded: false });
    r.hearts = 2;
    if (r.rows) r.row = r.rows.findIndex((a) => a.z === pad.z);
    input(r, {}, 2);
    expect(r.feathers).toEqual([pad]);
    expect(r.left).toBeCloseTo(r.level.seconds + (r.rows ? 0 : 5) - 0.02, 3);
    expect(r.hearts).toBe(r.rows ? 3 : 2);
    const score = r.score;
    input(r, {}, 1);
    expect(r.score).toBe(score);
    expect(newRound(r.level).feathers).toEqual([]);
  }
});

test('pressing dash and a direction together uses the current direction', () => {
  const r = start(4);
  const z = r.player.z;
  input(r, { turn: 1, dash: true }, 12);
  expect(r.player.x).toBeGreaterThan(1.9);
  expect(r.player.z).toBeCloseTo(z);
});

test('one swipe changes one lane and each edge stops the rocket', () => {
  const r = start(5);
  for (const [lane, expected] of [
    [1, 1],
    [1, 1],
    [-1, 0],
    [-1, -1],
    [-1, -1],
  ]) {
    input(r, { lane }, 22);
    expect(r.lane).toBe(expected);
    expect(r.player.x).toBeCloseTo(expected * r.level.spacing);
  }
  expect(-r.player.z).toBeGreaterThan(24);
});

test('a faster rocket also gives less time to recover after a collision', () => {
  const [easy, normal, hard] = ['easy', 'medium', 'hard'].map((key) => {
    const r = newRound(makeLevel(5, key), () => 0.5);
    r.rows[0].blocks[1] = 'gift';
    for (let i = 0; i < 250 && !r.hits; i++) input(r, {}, 1);
    expect(r.hits).toBe(1);
    return r;
  });
  expect(easy.player.speed).toBeLessThan(normal.player.speed);
  expect(hard.player.speed).toBeGreaterThan(normal.player.speed);
  expect(easy.safe).toBeGreaterThan(normal.safe);
  expect(normal.safe).toBe(1.8);
  expect(hard.safe).toBeLessThan(normal.safe);
});

eachMode('the ribbon course on %s can be mastered with lane changes, jumps and ducks', (mode) => {
  for (const seed of [0.07, 0.43, 0.85]) {
    const r = newRound(makeLevel(5, mode), () => seed);
    let last = -1;
    while (!r.result && r.elapsed < 90) {
      const row = r.rows[r.row];
      const cmd = {};
      if (row) {
        cmd.lane = row.lane - r.lane;
        if (last !== r.row && (r.player.z - row.z) / r.player.speed < 0.39) {
          cmd.jump = row.action === 'cake';
          cmd.duck = row.action === 'bow';
          last = r.row;
        }
      }
      input(r, cmd, 3);
    }
    expect(r.result).toBe('won');
    expect(r.progress).toBeGreaterThanOrEqual(r.level.required);
    expect(badges(r)).toEqual([true, true, true]);
    expect(r.player.speed).toBeGreaterThan(34 * r.level.difficulty.rocket);
  }
});

test('gifts, cakes and low bows cost one heart unless dodged correctly', () => {
  for (const kind of ['gift', 'cake', 'bow']) {
    const r = start(5);
    r.rows[0].blocks[1] = kind;
    input(r, {}, 195);
    expect(r.hearts).toBe(2);
    expect(r.combo).toBe(0);
  }
  const r = start(5);
  input(r, {}, 7800);
  expect(r.result).toBe('lost');
});

eachMode('the finish line on %s enforces the flower count shown in the instructions', (mode) => {
  const level = makeLevel(5, mode);
  const goal = { easy: 81, medium: 108, hard: 126 }[mode];
  expect(level.tip).toContain(goal + ' kwiatów');
  for (const n of [goal - 1, goal, 177]) {
    const r = newRound(level);
    r.progress = n;
    r.row = r.rows.length;
    input(r);
    expect(r.result).toBeUndefined();
    r.player.z = -r.level.length + 0.1;
    input(r);
    expect(r.result).toBe(n >= goal ? 'won' : 'lost');
  }
});

test('both jumps work while holding forward and a side direction on the islands', () => {
  for (const turn of [-1, 1]) {
    const r = start(6);
    const run = { forward: 1, turn };
    input(r, run, 12);
    input(r, { ...run, jump: true }, 30);
    expect(r.jumps).toBe(1);
    expect(r.player.y).toBeGreaterThan(r.level.start.y);
    const height = r.player.y;
    input(r, { ...run, jump: true }, 10);
    expect(r.jumps).toBe(2);
    expect(r.player.y).toBeGreaterThan(height);
    expect(r.player.x * turn).toBeGreaterThan(3);
    expect(r.player.z).toBeCloseTo(-r.player.x * turn);
  }
});

test('a jump just before control returns at a flag is buffered, older presses expire', () => {
  for (const delay of [5, 40]) {
    const r = start(6);
    Object.assign(r.player, { x: 20, y: -1, grounded: false });
    input(r, {}, 1);
    expect(r.hearts).toBe(2);
    input(r, {}, delay);
    input(r, { forward: 1, turn: -1, jump: true }, 55 - delay);
    expect(r.jumps).toBe(delay === 40 ? 1 : 0);
    expect(r.player.x).toBeLessThan(0);
    expect(r.player.z).toBeLessThan(0);
  }
});

test('a midair second jump works once, with a short grace period off edges', () => {
  const r = start(6);
  input(r, { forward: 1 }, 46);
  expect(r.player.grounded).toBeFalse();
  input(r, { jump: true }, 28);
  expect(r.player.y).toBeGreaterThan(r.level.start.y + 1);
  input(r, { jump: true }, 24);
  expect(r.player.y).toBeGreaterThan(r.level.start.y + 3);
  const vy = r.player.vy;
  input(r, { jump: true }, 1);
  expect(r.player.vy).toBeLessThan(vy);
});

test('pirouettes repel the island patrol and contact without one costs a heart', () => {
  for (const dash of [false, true]) {
    const r = start(6);
    const guard = r.guards[0];
    const a = r.islands[guard.island];
    Object.assign(r.player, { x: a.x, y: a.y, z: a.z });
    r.standing = a.id;
    input(r, { dash });
    expect(r.hearts).toBe(dash ? 3 : 2);
    expect(guard.out > 0).toBe(dash);
  }
});

test('the first ring returns to the fork, survives falls, and cannot count twice', () => {
  const r = start(6);
  const land = (a) => {
    Object.assign(r.player, { x: a.x, z: a.z, y: a.y + 0.01, vy: -2, grounded: false });
    input(r, {}, 2);
  };
  const goals = r.islands.filter((a) => a.ring);
  expect(goals).toHaveLength(2);
  land(goals[1]);
  expect(r.progress).toBe(1);
  expect(r.standing).toBe(r.level.fork);
  expect(nextIsland(r).branch).toBe(goals[0].branch);
  input(r, {}, 60);
  Object.assign(r.player, { y: -1, grounded: false });
  input(r);
  expect(r.hearts).toBe(2);
  expect(r.standing).toBe(r.level.fork);
  input(r, {}, 80);
  land(goals[1]);
  expect(r.progress).toBe(1);
  input(r, {}, 60);
  land(goals[0]);
  expect(r.result).toBe('won');
  expect(newRound(r.level).rings).toEqual([]);
});

eachMode('both routes on %s are playable in either order with running, jumping and a spin', (mode) => {
  for (const first of [-1, 1]) {
    const r = newRound(makeLevel(6, mode));
    let last = -1,
      from = 0;
    while (!r.result && r.elapsed < 110) {
      const p = r.player;
      const a = r.islands[r.lastIsland];
      if (last !== a.id) {
        last = a.id;
        from = r.elapsed;
      }
      const atFork = a.id === r.level.fork && !r.rings.length;
      const dest = atFork ? r.islands[a.next[first > 0 ? 1 : 0]] : nextIsland(r);
      const dx = dest.x - p.x,
        dz = p.z - dest.z,
        len = Math.hypot(dx, dz);
      input(r, {
        turn: dx / Math.max(0.8, len),
        forward: dz / Math.max(0.8, len),
        jump: (p.grounded && !a.ring && r.elapsed - from > 0.19 && r.safe <= 1.3) || (r.jumps === 1 && p.vy < 0.38),
        dash: (dest.guard && len < 4.2) || (a.guard && !r.guards.find((g) => g.island === a.id).out),
      });
    }
    expect(r.result).toBe('won');
    expect(r.rings).toEqual([first, -first]);
    expect(badges(r)).toEqual([true, true, true]);
    expect(r.guards.every((g) => g.out)).toBeTrue();
  }
});

test('flags heal once, and a fall goes back to the latest flag without moving the layout', () => {
  const r = start(6);
  const a = r.islands.find((a) => a.flag && a.branch === 1);
  function land() {
    Object.assign(r.player, { x: a.x, y: a.y + 0.01, z: a.z, vy: -2, grounded: false });
    input(r);
  }
  r.hearts = 2;
  land();
  expect(r.hearts).toBe(3);
  expect(r.checkpoint).toBe(a.id);
  Object.assign(r.player, { x: 52, y: -1, z: -42, grounded: false });
  input(r, {}, 80);
  expect(r.hearts).toBe(2);
  expect(r.standing).toBe(a.id);
  land();
  expect(r.hearts).toBe(2);
  expect(r.level.islands[a.id].visited).toBeUndefined();
});

test('a moving lily carries the player and a jumping player can steer relative to the camera', () => {
  const r = start(6);
  const a = r.islands.find((a) => a.kind === 'lily');
  Object.assign(r.player, { x: a.x, y: a.y, z: a.z });
  r.standing = a.id;
  input(r, {}, 68);
  expect(r.player.x).toBeCloseTo(a.x);
  expect(r.player.x).not.toBeCloseTo(r.level.islands[a.id].x);
  input(r, { jump: true, drag: Math.PI / 2, forward: 1 }, 25);
  expect(r.player.x).toBeGreaterThan(a.x + 1.5);
  expect(r.player.z).toBeCloseTo(a.z);
});

test('river difficulty changes the motion of the lifts and patrols without changing jump height', () => {
  const steps = ['easy', 'medium', 'hard'].map((key) => {
    const r = newRound(makeLevel(6, key));
    const lift = r.islands.find((a) => a.kind === 'lift');
    input(r, { jump: true }, 1);
    const y = lift.y, z = r.guards[0].z;
    input(r, {}, 4);
    return [Math.abs(lift.y - y), Math.abs(r.guards[0].z - z), r.player.y];
  });
  for (const i of [0, 1]) {
    expect(steps[0][i]).toBeLessThan(steps[1][i]);
    expect(steps[2][i]).toBeGreaterThan(steps[1][i]);
  }
  expect(new Set(steps.map((s) => s[2])).size).toBe(1);
});
