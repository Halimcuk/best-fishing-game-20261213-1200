// KAHAYAN DAWN LEDGER — data tables for one dawn-to-dusk fishing week.
// System outline: 5 river spots, 18 local species, 6 baits, 9 upgrades,
// 1 floating warung that buys the catch and sells bait and gear.
// The ledger goal: fill seven dawn pages and earn 900 coins before day 7 ends.

export const GAME_TITLE = 'KAHAYAN DAWN LEDGER';
export const LEDGER_DAYS = 7;
export const LEDGER_COIN_GOAL = 900;
export const DAY_START_MINUTES = 5 * 60; // 05:00, first light on the Kahayan
export const DAY_END_MINUTES = 18 * 60 + 30; // 18:30, lamps on the warung

// Five spots along the river. depth and current shape which fish bite and how
// hard they fight; dawnBias makes some spots sing in the first two hours.
export const SPOTS = [
  { id: 'flamboyan', name: 'Dermaga Flamboyan', note: 'Tiang dermaga, air tenang, ikan kecil berkerumun.', depth: 2, current: 0.15, dawnBias: 1.15, hue: 28 },
  { id: 'rungan', name: 'Muara Rungan', note: 'Pertemuan dua arus, umpan hanyut melewati lubuk.', depth: 4, current: 0.55, dawnBias: 1.35, hue: 18 },
  { id: 'lubuk', name: 'Lubuk Kahayan', note: 'Lubuk dalam di tikungan sungai, rumah baung besar.', depth: 8, current: 0.35, dawnBias: 1.0, hue: 205 },
  { id: 'rambai', name: 'Akar Rambai', note: 'Akar rambai menjuntai, toman mengintai di bayangan.', depth: 3, current: 0.2, dawnBias: 1.5, hue: 140 },
  { id: 'sebangau', name: 'Arus Sebangau', note: 'Arus gambut gelap, belida dan arwana lewat sesekali.', depth: 6, current: 0.7, dawnBias: 0.9, hue: 265 },
];

// Eighteen species of the Kahayan basin. spots/baits list where each one feeds;
// fight is how violently it runs, price is coins per kilogram at the warung.
export const SPECIES = [
  { id: 'baung', name: 'Baung', latin: 'Hemibagrus nemurus', spots: ['lubuk', 'rungan'], baits: ['udang', 'seluang'], minKg: 0.4, maxKg: 4.2, price: 26, fight: 0.72, rarity: 3, body: '#8a7a5c', belly: '#d8c9a3', fin: '#5d4f38', shape: 'catfish' },
  { id: 'patin', name: 'Patin', latin: 'Pangasianodon hypophthalmus', spots: ['lubuk', 'sebangau'], baits: ['jagung', 'cacing'], minKg: 0.6, maxKg: 6.0, price: 18, fight: 0.6, rarity: 2, body: '#7d8b96', belly: '#e3e8ea', fin: '#4c5a63', shape: 'catfish' },
  { id: 'toman', name: 'Toman', latin: 'Channa micropeltes', spots: ['rambai', 'rungan'], baits: ['seluang', 'sendok'], minKg: 0.8, maxKg: 7.5, price: 34, fight: 0.95, rarity: 4, body: '#3e5c46', belly: '#cfe0b8', fin: '#24382a', shape: 'snakehead' },
  { id: 'gabus', name: 'Gabus', latin: 'Channa striata', spots: ['rambai', 'flamboyan'], baits: ['cacing', 'seluang'], minKg: 0.3, maxKg: 2.4, price: 22, fight: 0.66, rarity: 2, body: '#4a5548', belly: '#d9dcc4', fin: '#2e362c', shape: 'snakehead' },
  { id: 'lais', name: 'Lais', latin: 'Kryptopterus bicirrhis', spots: ['rungan', 'sebangau'], baits: ['udang', 'laron'], minKg: 0.1, maxKg: 0.7, price: 30, fight: 0.38, rarity: 3, body: '#b9cdd6', belly: '#f2f7f8', fin: '#8fb0bd', shape: 'glass' },
  { id: 'jelawat', name: 'Jelawat', latin: 'Leptobarbus hoevenii', spots: ['rungan', 'lubuk'], baits: ['jagung', 'laron'], minKg: 0.5, maxKg: 3.8, price: 28, fight: 0.78, rarity: 3, body: '#a8b06a', belly: '#f0e6b8', fin: '#c96f3b', shape: 'carp' },
  { id: 'kelabau', name: 'Kelabau', latin: 'Osteochilus melanopleurus', spots: ['lubuk', 'rambai'], baits: ['jagung', 'cacing'], minKg: 0.4, maxKg: 2.9, price: 24, fight: 0.62, rarity: 3, body: '#9aa58e', belly: '#eef0dc', fin: '#5f6d55', shape: 'carp' },
  { id: 'betok', name: 'Betok', latin: 'Anabas testudineus', spots: ['flamboyan', 'rambai'], baits: ['cacing', 'laron'], minKg: 0.05, maxKg: 0.35, price: 14, fight: 0.3, rarity: 1, body: '#6d7a52', belly: '#e6e2c2', fin: '#46523a', shape: 'perch' },
  { id: 'sepat', name: 'Sepat', latin: 'Trichogaster trichopterus', spots: ['flamboyan'], baits: ['laron', 'cacing'], minKg: 0.03, maxKg: 0.2, price: 10, fight: 0.22, rarity: 1, body: '#7fa3a8', belly: '#eef3e4', fin: '#4d7379', shape: 'perch' },
  { id: 'gurami', name: 'Gurami', latin: 'Osphronemus goramy', spots: ['rambai', 'flamboyan'], baits: ['jagung', 'laron'], minKg: 0.4, maxKg: 3.2, price: 32, fight: 0.58, rarity: 3, body: '#8d94a6', belly: '#f0ead8', fin: '#5a6178', shape: 'perch' },
  { id: 'lele', name: 'Lele', latin: 'Clarias batrachus', spots: ['flamboyan', 'lubuk'], baits: ['cacing', 'udang'], minKg: 0.2, maxKg: 1.8, price: 16, fight: 0.55, rarity: 1, body: '#4c4f57', belly: '#c9c9bd', fin: '#2e3036', shape: 'catfish' },
  { id: 'nila', name: 'Nila', latin: 'Oreochromis niloticus', spots: ['flamboyan', 'rungan'], baits: ['cacing', 'jagung'], minKg: 0.2, maxKg: 1.6, price: 15, fight: 0.48, rarity: 1, body: '#7e8f8a', belly: '#e8e4d2', fin: '#54655f', shape: 'perch' },
  { id: 'mas', name: 'Ikan Mas', latin: 'Cyprinus carpio', spots: ['rungan', 'flamboyan'], baits: ['jagung', 'cacing'], minKg: 0.4, maxKg: 3.6, price: 20, fight: 0.7, rarity: 2, body: '#c99a4a', belly: '#f6e3b0', fin: '#a8742f', shape: 'carp' },
  { id: 'bawal', name: 'Bawal', latin: 'Colossoma macropomum', spots: ['lubuk', 'rungan'], baits: ['jagung', 'seluang'], minKg: 0.5, maxKg: 4.4, price: 19, fight: 0.8, rarity: 2, body: '#8b9299', belly: '#e9e6da', fin: '#b5523c', shape: 'deep' },
  { id: 'arwana', name: 'Arwana Silver', latin: 'Osteoglossum bicirrhosum', spots: ['sebangau'], baits: ['seluang', 'sendok'], minKg: 0.8, maxKg: 3.4, price: 140, fight: 0.88, rarity: 6, body: '#cfd8dc', belly: '#ffffff', fin: '#9fb4bc', shape: 'ribbon' },
  { id: 'belida', name: 'Belida', latin: 'Chitala lopis', spots: ['sebangau', 'lubuk'], baits: ['seluang', 'udang'], minKg: 0.5, maxKg: 5.2, price: 46, fight: 0.74, rarity: 5, body: '#a9b4b0', belly: '#f4f1e2', fin: '#6d7d78', shape: 'knife' },
  { id: 'tapah', name: 'Tapah', latin: 'Wallago attu', spots: ['lubuk', 'sebangau'], baits: ['seluang', 'udang'], minKg: 1.2, maxKg: 11.0, price: 40, fight: 1.0, rarity: 5, body: '#6b6f66', belly: '#e2dfc8', fin: '#43463f', shape: 'catfish' },
  { id: 'udang', name: 'Udang Galah', latin: 'Macrobrachium rosenbergii', spots: ['rungan', 'flamboyan'], baits: ['cacing', 'udang'], minKg: 0.05, maxKg: 0.45, price: 55, fight: 0.34, rarity: 3, body: '#c47b4a', belly: '#f3d9b8', fin: '#96552e', shape: 'prawn' },
];

// Six baits. power widens the bite table toward bigger fish; the spoon lure
// is never consumed but only predators chase it, and dawn termites only
// fall in the first hours, which is when sepat and gurami rise.
export const BAITS = [
  { id: 'cacing', name: 'Cacing Tanah', price: 2, power: 0.8, note: 'Umpan sejuta umat, semua ikan kecil mau.' },
  { id: 'udang', name: 'Udang Kecil', price: 5, power: 1.1, note: 'Baung dan lais tidak tahan baunya.' },
  { id: 'seluang', name: 'Anak Seluang', price: 8, power: 1.45, note: 'Umpan hidup untuk predator lubuk.' },
  { id: 'jagung', name: 'Jagung Muda', price: 4, power: 1.0, note: 'Jelawat, mas, dan patin menyambar di arus.' },
  { id: 'laron', name: 'Laron Fajar', price: 6, power: 1.05, note: 'Jatuh saat fajar, sepat dan gurami naik.' },
  { id: 'sendok', name: 'Sendok Kilau', price: 30, power: 1.6, reusable: true, note: 'Umpan buatan, tidak habis, khusus pemangsa.' },
];

// Nine upgrades on the warung shelf. Each one changes a number the player
// can feel: cast reach, line strength, reel speed, bite luck, prices.
export const UPGRADES = [
  { id: 'joran-ulin', name: 'Joran Ulin', price: 60, stat: 'cast', amount: 0.18, note: 'Lemparan lebih jauh ke lubuk.' },
  { id: 'senar-kuat', name: 'Senar Anyam', price: 55, stat: 'line', amount: 0.22, note: 'Tegangan aman lebih lebar.' },
  { id: 'kili-halus', name: 'Kili-kili Halus', price: 45, stat: 'reel', amount: 0.2, note: 'Gulungan lebih cepat saat ikan diam.' },
  { id: 'mata-kail', name: 'Mata Kail Tajam', price: 50, stat: 'hook', amount: 0.25, note: 'Jendela menyentak lebih lama.' },
  { id: 'pelampung', name: 'Pelampung Gabus', price: 35, stat: 'bite', amount: 0.15, note: 'Sambaran datang lebih cepat.' },
  { id: 'keranjang', name: 'Keranjang Rotan', price: 40, stat: 'fresh', amount: 0.1, note: 'Ikan segar, harga jual naik 10%.' },
  { id: 'lampu', name: 'Lampu Minyak', price: 70, stat: 'dusk', amount: 60, note: 'Sejam ekstra sebelum gelap.' },
  { id: 'perahu', name: 'Perahu Ringan', price: 90, stat: 'spot', amount: 0.12, note: 'Semua spot terasa lebih hidup.' },
  { id: 'buku-ledger', name: 'Buku Ledger Kulit', price: 80, stat: 'ledger', amount: 0.15, note: 'Catatan rapi, bonus koin target.' },
];

// The one floating warung: buys every fish, sells bait and the nine upgrades.
export const WARUNG = {
  name: 'Warung Terapung Bu Sari',
  keeper: 'Bu Sari',
  greeting: 'Pagi! Hasil semalam? Sini, timbang dulu baru ngopi.',
};

export function speciesById(id) {
  return SPECIES.find((fish) => fish.id === id) || SPECIES[0];
}

export function baitById(id) {
  return BAITS.find((bait) => bait.id === id) || BAITS[0];
}

export function spotById(id) {
  return SPOTS.find((spot) => spot.id === id) || SPOTS[0];
}

export function formatClock(minutes) {
  const whole = Math.max(0, Math.floor(minutes));
  const hour = String(Math.floor(whole / 60)).padStart(2, '0');
  const minute = String(whole % 60).padStart(2, '0');
  return hour + ':' + minute;
}
