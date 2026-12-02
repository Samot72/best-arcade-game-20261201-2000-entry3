// Seeded randomness (mulberry32). A fixed seed deals a fixed arena, which keeps the
// screenshot scenes deterministic and makes a lost wave fairly retryable.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function roll() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random arena point at least `pad` away from every wall. */
export function pickPoint(roll, width, height, pad) {
  return { x: pad + roll() * (width - 2 * pad), y: pad + roll() * (height - 2 * pad) };
}
