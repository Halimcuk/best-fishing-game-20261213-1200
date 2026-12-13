// KAHAYAN DAWN LEDGER — every named thing in the game lives here: the five river spots on the
// Kahayan in Central Kalimantan, eighteen real river species with their baits, hours and prices,
// six baits, nine upgrades, and Ibu Sari's floating-warung price curve across one fishing day.

export const TITLE = 'KAHAYAN DAWN LEDGER';
export const SUBTITLE = '5 river spots · 18 species · 6 baits · 9 upgrades · 1 floating warung';
export const DAY_START = 330; // 05:30, first light on the river
export const DAY_END = 1080; // 18:00, the warung lanterns come on and the day is counted
export const TARGET_RP = 1250000; // today's boat rent and warung tab, due by dusk
export const START_RP = 100000;

/** The five spots, dawn to blackwater. depth is where the big fish hold: 0 near, 1 mid, 2 far. */
export const SPOTS = [
  { id: 'dermaga', name: 'Dermaga Kayu', note: 'piles and shade, small fish all day', hue: '#2e6f6a', depth: 0 },
  { id: 'lubuk', name: 'Lubuk Riam', note: 'the deep pool below the rapids', hue: '#1f5f7a', depth: 2 },
  { id: 'muara', name: 'Muara Anak Sungai', note: 'where the creek feeds the river', hue: '#2a7a5c', depth: 1 },
  { id: 'jembatan', name: 'Bawah Jembatan', note: 'concrete shadow, toman country', hue: '#33566e', depth: 2 },
  { id: 'rawa', name: 'Rawa Hitam', note: 'blackwater swamp, arwana water', hue: '#3a4a3a', depth: 1 },
];

/** Six baits. Each belongs to a family the species below recognise. */
export const BAITS = [
  { id: 'cacing', name: 'Cacing Tanah', family: 'worm', pack: 10, price: 8000, start: 14 },
  { id: 'udang', name: 'Udang Sungai', family: 'shrimp', pack: 8, price: 18000, start: 6 },
  { id: 'seluang', name: 'Anak Seluang Hidup', family: 'live', pack: 6, price: 24000, start: 4 },
  { id: 'sawit', name: 'Buah Sawit Fermentasi', family: 'fruit', pack: 8, price: 12000, start: 6 },
  { id: 'jangkrik', name: 'Jangkrik', family: 'insect', pack: 10, price: 10000, start: 8 },
  { id: 'pelet', name: 'Pelet Warung', family: 'pellet', pack: 12, price: 15000, start: 8 },
];

/**
 * Eighteen Kahayan species. price is rupiah per kilo at the warung before the hour multiplier;
 * spots lists where each holds, baits the families it takes, hours its feeding window in
 * minutes after midnight, rain its bite bonus while it rains, fight 0..1 how hard it pulls.
 * The arwana is protected: it is photographed, released, and paid as a photo, never sold.
 */
export const SPECIES = [
  { id: 'seluang', name: 'Seluang', kg: [0.04, 0.12], price: 30000, spots: [0, 2], baits: ['worm', 'pellet'], hours: [330, 1080], rain: 0, fight: 0.05, body: '#c8d6c0', belly: '#f2f0dc', pattern: 'stripe', shape: 'slim' },
  { id: 'sepat', name: 'Sepat Siam', kg: [0.08, 0.25], price: 35000, spots: [0, 4], baits: ['worm', 'insect'], hours: [360, 1020], rain: 0.4, fight: 0.1, body: '#7a9a8a', belly: '#d8e2cc', pattern: 'bars', shape: 'deep' },
  { id: 'betok', name: 'Betok', kg: [0.1, 0.35], price: 45000, spots: [0, 4], baits: ['worm', 'insect', 'pellet'], hours: [330, 1080], rain: 0.8, fight: 0.18, body: '#5c7a52', belly: '#c9d4ae', pattern: 'scales', shape: 'deep' },
  { id: 'tengadak', name: 'Tengadak', kg: [0.15, 0.6], price: 55000, spots: [2, 0], baits: ['fruit', 'pellet'], hours: [420, 960], rain: 0, fight: 0.3, body: '#a8b8a0', belly: '#eef0da', pattern: 'plain', shape: 'deep' },
  { id: 'kelabau', name: 'Kelabau', kg: [0.2, 0.9], price: 65000, spots: [1, 2], baits: ['fruit', 'worm'], hours: [360, 900], rain: 0, fight: 0.38, body: '#b9c4b2', belly: '#f4f2e2', pattern: 'stripe', shape: 'slim' },
  { id: 'jelawat', name: 'Jelawat', kg: [0.3, 1.4], price: 90000, spots: [1, 2], baits: ['fruit'], hours: [390, 840], rain: 0, fight: 0.5, body: '#d8c9a0', belly: '#f7efD2', pattern: 'plain', shape: 'slim' },
  { id: 'lais', name: 'Lais', kg: [0.15, 0.7], price: 70000, spots: [2, 4], baits: ['shrimp', 'worm'], hours: [330, 600], rain: 0.7, fight: 0.32, body: '#cbb9c9', belly: '#f0e6ee', pattern: 'plain', shape: 'long', whiskers: true },
  { id: 'baungtikus', name: 'Baung Tikus', kg: [0.2, 0.8], price: 75000, spots: [0, 3], baits: ['worm', 'shrimp'], hours: [330, 660], rain: 0.6, fight: 0.4, body: '#8a7a68', belly: '#ddd2bc', pattern: 'spots', shape: 'slim', whiskers: true },
  { id: 'gurami', name: 'Gurami', kg: [0.4, 1.8], price: 95000, spots: [4, 2], baits: ['fruit', 'insect'], hours: [480, 1020], rain: 0, fight: 0.45, body: '#9aa88e', belly: '#e6ead2', pattern: 'bars', shape: 'deep' },
  { id: 'lele', name: 'Lele Lokal', kg: [0.3, 1.6], price: 60000, spots: [4, 0], baits: ['worm', 'pellet'], hours: [330, 1080], rain: 1.0, fight: 0.42, body: '#4c565e', belly: '#aeb8b4', pattern: 'plain', shape: 'long', whiskers: true },
  { id: 'gabus', name: 'Gabus', kg: [0.4, 2.2], price: 85000, spots: [4, 2, 0], baits: ['live', 'insect'], hours: [360, 1080], rain: 0.5, fight: 0.62, body: '#5e6e4e', belly: '#d3d8b8', pattern: 'blotch', shape: 'long' },
  { id: 'baung', name: 'Baung', kg: [0.5, 3.2], price: 110000, spots: [1, 3], baits: ['shrimp', 'live'], hours: [330, 720], rain: 0.9, fight: 0.7, body: '#a08b6d', belly: '#eadfc4', pattern: 'plain', shape: 'slim', whiskers: true },
  { id: 'patin', name: 'Patin', kg: [0.8, 4.5], price: 80000, spots: [1, 3], baits: ['pellet', 'fruit'], hours: [420, 1080], rain: 0.3, fight: 0.66, body: '#93a7b4', belly: '#e8eef0', pattern: 'plain', shape: 'deep', whiskers: true },
  { id: 'pipih', name: 'Pipih', kg: [0.3, 1.2], price: 130000, spots: [4, 1], baits: ['live', 'shrimp'], hours: [330, 570], rain: 0, fight: 0.55, body: '#c9b8a6', belly: '#f4ead8', pattern: 'blotch', shape: 'long' },
  { id: 'belida', name: 'Belida', kg: [0.5, 2.4], price: 140000, spots: [1, 4], baits: ['live'], hours: [330, 600], rain: 0.2, fight: 0.72, body: '#b6bfae', belly: '#eef0e0', pattern: 'spots', shape: 'long' },
  { id: 'toman', name: 'Toman', kg: [0.8, 5.5], price: 120000, spots: [3, 4, 2], baits: ['live'], hours: [390, 990], rain: 0.4, fight: 0.92, body: '#4e5e46', belly: '#cfd4ae', pattern: 'blotch', shape: 'long' },
  { id: 'tapah', name: 'Tapah', kg: [1.5, 7.0], price: 150000, spots: [1, 3], baits: ['live', 'shrimp'], hours: [330, 540], rain: 0.8, fight: 1.0, body: '#6d5a4a', belly: '#d9c8ae', pattern: 'blotch', shape: 'long', whiskers: true },
  { id: 'arwana', name: 'Arwana Merah', kg: [0.6, 1.8], price: 0, spots: [4], baits: ['insect', 'live'], hours: [330, 510], rain: 0, fight: 0.8, body: '#c0392b', belly: '#f0b27a', pattern: 'scales', shape: 'long', protected: true, photoRp: 150000 },
];

/** Nine upgrades, bought once at the warung and kept for the next dawn. */
export const UPGRADES = [
  { id: 'reel-kayu', name: 'Reel Kayu Halus', price: 75000, note: 'reel 20% faster', stat: 'reel', add: 0.2 },
  { id: 'senar-nilon', name: 'Senar Nilon 0.35', price: 60000, note: 'line holds 25% more tension', stat: 'line', add: 0.25 },
  { id: 'joran-karbon', name: 'Joran Karbon Sungai', price: 140000, note: 'cast further, bite window wider', stat: 'rod', add: 1 },
  { id: 'mesin-kecil', name: 'Mesin Klotok Kecil', price: 180000, note: 'travel between spots in 8 min', stat: 'boat', add: 1 },
  { id: 'reel-baja', name: 'Reel Drag Baja', price: 220000, note: 'reel 35% faster again', stat: 'reel', add: 0.35 },
  { id: 'senar-braid', name: 'Senar Braid Kahayan', price: 200000, note: 'line holds 45% more tension', stat: 'line', add: 0.45 },
  { id: 'keramba-es', name: 'Keramba Es Warung', price: 120000, note: 'kept fish stay fresh twice as long', stat: 'ice', add: 1 },
  { id: 'petromaks', name: 'Lampu Petromaks', price: 90000, note: 'dawn and dusk bites come sooner', stat: 'lamp', add: 1 },
  { id: 'joran-toman', name: 'Joran Toman Pro', price: 380000, note: 'the far water, and a wide hook window', stat: 'rod', add: 1 },
];

/**
 * Ibu Sari's price curve: she pays least at dawn when every boat lands at once, most at the
 * lunch rush when the warung benches fill, and a fair price again toward dusk. Selling is a
 * timing decision, not a button you press when the net is full.
 */
const PRICE_CURVE = [
  [330, 0.8], [420, 0.9], [540, 1.05], [660, 1.35], [720, 1.6],
  [780, 1.45], [900, 1.1], [1020, 1.15], [1080, 1.2],
];
export function priceMultiplierAt(minutes) {
  if (minutes <= PRICE_CURVE[0][0]) return PRICE_CURVE[0][1];
  for (let i = 1; i < PRICE_CURVE.length; i += 1) {
    const [t1, m1] = PRICE_CURVE[i];
    if (minutes <= t1) {
      const [t0, m0] = PRICE_CURVE[i - 1];
      return m0 + ((m1 - m0) * (minutes - t0)) / (t1 - t0);
    }
  }
  return PRICE_CURVE[PRICE_CURVE.length - 1][1];
}

/** Rupiah, grouped the Indonesian way: Rp1.250.000 */
export function formatRp(n) {
  const rounded = Math.round(n);
  return 'Rp' + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatClock(minutes) {
  const m = Math.max(0, Math.min(1439, Math.floor(minutes)));
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}
