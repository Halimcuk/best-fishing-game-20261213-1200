// Deterministic random numbers: one seed, one river. The same seed always
// gives the same bites, so screenshot scenes and the dossier simulation agree.

export function hashSeed(text) {
  let hash = 2166136261;
  const value = String(text ?? 'kahayan');
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRandom(seed) {
  let state = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0;
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(low, high) {
      return low + (high - low) * next();
    },
    integer(low, high) {
      return Math.floor(low + next() * (high - low + 1));
    },
    chance(probability) {
      return next() < probability;
    },
    pick(items) {
      return items[Math.min(items.length - 1, Math.floor(next() * items.length))];
    },
    // Weighted choice over [{ item, weight }]; weights need not sum to one.
    weighted(entries) {
      if (!entries || entries.length === 0) return null;
      let total = 0;
      for (const entry of entries) total += Math.max(0, entry.weight);
      if (total <= 0) return entries.length ? entries[0].item : null;
      let roll = next() * total;
      for (const entry of entries) {
        roll -= Math.max(0, entry.weight);
        if (roll <= 0) return entry.item;
      }
      return entries[entries.length - 1].item;
    },
    // A bell-shaped roll in [0,1] for fish weights: most fish are ordinary,
    // a few are the story you tell at the warung.
    bell() {
      return (next() + next() + next()) / 3;
    },
  };
}
