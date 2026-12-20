import { expect, test } from 'bun:test';
import { exportResults, importResults } from './progress.js';

function saves(tower, rooms) {
  const values = new Map([
    ['malaMi.best', JSON.stringify(tower)],
    ['mi.wedding.rooms', JSON.stringify(rooms)],
    ['another-app', 'private'],
  ]);
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    tower: () => JSON.parse(values.get('malaMi.best')),
    rooms: () => JSON.parse(values.get('mi.wedding.rooms')),
  };
}

test('copying between Safari and the installed catalog keeps records in both directions', () => {
  const hard = Array.from({ length: 7 }, () => ({}));
  hard[6] = { wedding: true, best: 222, fastest: 76.123, stars: 4 };
  const source = saves({ score: 100, floor: 9 }, {
    unlocked: 6, hard, records: [{ best: 120, stars: 3, fastest: 47.8 }]
  });
  const app = saves({ score: 320, floor: 5 }, {
    unlocked: 2, easy: [{ best: 600 }], records: [{ best: 90, stars: 5, fastest: 42 }]
  });
  const code = exportResults(source);
  importResults(app, '  ' + code + '\n');
  expect(app.tower()).toEqual({ score: 320, floor: 9 });
  expect(app.rooms().unlocked).toBe(6);
  expect(app.rooms().records[0]).toMatchObject({ best: 120, stars: 7, fastest: 42 });
  expect(app.rooms().hard[6]).toMatchObject(hard[6]);
  expect(app.rooms().easy[0].best).toBe(600);
  expect(app.getItem('another-app')).toBe('private');
  importResults(source, exportResults(app));
  expect(source.rooms()).toEqual(app.rooms());
  expect(source.tower()).toEqual(app.tower());
});

test('older four-stage saves transfer into empty storage without inventing a time', () => {
  const old = saves(undefined, { unlocked: 3, records: [{ best: 12 }, {}, {}, { fastest: 88 }] });
  const empty = saves();
  importResults(empty, exportResults(old));
  expect(empty.rooms().records[0].fastest).toBe(0);
  expect(empty.rooms().records[3].fastest).toBe(88);
  expect(empty.rooms().hard[6].wedding).toBe(false);
  expect(empty.tower()).toEqual({ score: 0, floor: 0 });
});

test('bad codes leave both games alone', () => {
  const storage = saves({ score: 100, floor: 1 }, { unlocked: 2 });
  const data = JSON.parse(atob(exportResults(storage).slice(4)));
  data[0] = 900;
  data[data.length - 1] = 2; // The last wedding flag must be 0 or 1.
  const invalidFlag = 'MI1-' + btoa(JSON.stringify(data));
  for (const bad of ['', 'abc', 'MI1-e30=', invalidFlag, exportResults(storage).slice(0, -4)]) {
    expect(() => importResults(storage, bad)).toThrow();
    expect(storage.tower().score).toBe(100);
    expect(storage.rooms()).toEqual({ unlocked: 2 });
  }
});
