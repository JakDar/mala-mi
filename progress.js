// Home Screen apps on iOS have their own storage. Copy only the two games' records.
const tiers = ['records', 'easy', 'hard'];
const stages = 7;

function read(storage) {
  const tower = JSON.parse(storage.getItem('malaMi.best'));
  const rooms = JSON.parse(storage.getItem('mi.wedding.rooms'));
  const data = [tower?.score ?? 0, tower?.floor ?? 0, rooms?.unlocked ?? 0];
  for (const tier of tiers) {
    for (let i = 0; i < stages; i++) {
      const row = rooms?.[tier]?.[i];
      data.push(row?.best ?? 0, row?.stars ?? 0, row?.fastest ?? 0);
    }
    data.push(Number(rooms?.[tier]?.[stages - 1]?.wedding === true));
  }
  return data;
}

export function exportResults(storage) {
  return 'MI1-' + btoa(JSON.stringify(read(storage)));
}

export function importResults(storage, text) {
  const code = text.trim();
  if (!code.startsWith('MI1-') || code.length > 4096) throw new Error('Invalid code');
  const incoming = JSON.parse(atob(code.slice(4)));
  const current = read(storage);
  if (!Array.isArray(incoming) || incoming.length !== current.length) throw new Error('Incomplete code');

  let cursor = 0;
  function merge(max, type) {
    const a = current[cursor], b = incoming[cursor++];
    if (!Number.isFinite(b) || b < 0 || b > max || (type !== 'time' && !Number.isInteger(b))) {
      throw new Error('Invalid result');
    }
    if (type === 'stars') return a | b;
    if (type === 'time') return a && b ? Math.min(a, b) : a || b;
    return Math.max(a, b);
  }

  const tower = { score: merge(Number.MAX_SAFE_INTEGER), floor: merge(Number.MAX_SAFE_INTEGER) };
  const rooms = { unlocked: merge(stages - 1) };
  for (const tier of tiers) {
    rooms[tier] = Array.from({ length: stages }, () => ({
      best: merge(2147483647), stars: merge(7, 'stars'), fastest: merge(86400, 'time'),
    }));
    rooms[tier][stages - 1].wedding = !!merge(1);
  }
  storage.setItem('malaMi.best', JSON.stringify(tower));
  storage.setItem('mi.wedding.rooms', JSON.stringify(rooms));
}
