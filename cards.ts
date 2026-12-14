export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic'
export type CardType = 'UNIT' | 'PROGRAM' | 'TRAP'
export type EffectKey = 'none' | 'damage' | 'heal' | 'draw' | 'shield' | 'buff' | 'recover' | 'lock' | 'counter'
export type CardDef = {
  id: string; name: string; type: CardType; rarity: Rarity; level: number; atk: number; def: number; cost: number
  description: string; skill: string; effect: EffectKey; symbol: string; art: string; themeId?: string
}
export type PackId = 'starter' | 'basic' | 'advanced' | 'rare' | 'premium' | 'event' | 'limited' | `theme-${string}`
export type PackDef = { id: PackId; name: string; price: number; count: number; unlock: number; color: string; odds: Record<Rarity, number>; theme?: string }

export const RARITIES: Rarity[] = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic']
export const RARITY_COLORS: Record<Rarity, string> = {
  Common: '#9ca9bd', Uncommon: '#57e0b2', Rare: '#58a7ff', Epic: '#c478ff', Legendary: '#ffbd4a', Mythic: '#ff5c91',
}

export const CARDS: CardDef[] = [
  { id: 'cyber-agent', name: 'Cyber Agent', type: 'UNIT', rarity: 'Common', level: 1, atk: 3, def: 3, cost: 2, description: 'Operator lincah yang menjaga jalur data.', skill: 'Scout / serangan awal', effect: 'none', symbol: '⌘', art: 'agent' },
  { id: 'ghost-hacker', name: 'Ghost Hacker', type: 'UNIT', rarity: 'Rare', level: 3, atk: 5, def: 2, cost: 3, description: 'Menyelinap melewati perimeter lawan.', skill: 'Saat dipanggil: 2 damage', effect: 'damage', symbol: '◌', art: 'ghost' },
  { id: 'network-guardian', name: 'Network Guardian', type: 'UNIT', rarity: 'Uncommon', level: 2, atk: 2, def: 6, cost: 3, description: 'Benteng hidup untuk node utama.', skill: 'Pulihkan 2 HP saat summon', effect: 'heal', symbol: '⬡', art: 'guardian' },
  { id: 'data-phantom', name: 'Data Phantom', type: 'UNIT', rarity: 'Epic', level: 4, atk: 5, def: 4, cost: 4, description: 'Fragmen data yang kembali dari cache.', skill: 'Ambil 1 kartu saat summon', effect: 'draw', symbol: '◈', art: 'phantom' },
  { id: 'firewall-soldier', name: 'Firewall Soldier', type: 'UNIT', rarity: 'Common', level: 1, atk: 3, def: 4, cost: 2, description: 'Garis depan yang menahan serangan.', skill: 'Perisai awal +1', effect: 'shield', symbol: '⬟', art: 'firewall' },
  { id: 'quantum-operator', name: 'Quantum Operator', type: 'UNIT', rarity: 'Legendary', level: 5, atk: 7, def: 6, cost: 6, description: 'Menghitung kemungkinan sebelum lawan bergerak.', skill: 'Pulihkan 3 HP saat summon', effect: 'heal', symbol: '⧖', art: 'quantum' },
  { id: 'system-override', name: 'System Override', type: 'PROGRAM', rarity: 'Rare', level: 3, atk: 0, def: 0, cost: 3, description: 'Menerobos protokol pertahanan lawan.', skill: 'Lawan kehilangan 4 HP', effect: 'damage', symbol: '⌘', art: 'override' },
  { id: 'data-recovery', name: 'Data Recovery', type: 'PROGRAM', rarity: 'Uncommon', level: 2, atk: 0, def: 0, cost: 2, description: 'Memulihkan satu unit dari Graveyard.', skill: 'Ambil unit terbaru ke tangan', effect: 'recover', symbol: '↻', art: 'recovery' },
  { id: 'firewall-shield', name: 'Firewall Shield', type: 'PROGRAM', rarity: 'Common', level: 1, atk: 0, def: 0, cost: 1, description: 'Memasang lapisan proteksi sementara.', skill: 'Unit terdepan mendapat +3 DEF', effect: 'shield', symbol: '⬟', art: 'shield' },
  { id: 'network-scan', name: 'Network Scan', type: 'PROGRAM', rarity: 'Common', level: 1, atk: 0, def: 0, cost: 1, description: 'Memetakan lalu lintas jaringan.', skill: 'Ambil 1 kartu', effect: 'draw', symbol: '⌕', art: 'scan' },
  { id: 'encryption', name: 'Encryption', type: 'PROGRAM', rarity: 'Epic', level: 4, atk: 0, def: 0, cost: 3, description: 'Mengunci identitas dan memulihkan energi.', skill: 'Pulihkan 5 HP', effect: 'heal', symbol: '▣', art: 'encryption' },
  { id: 'signal-boost', name: 'Signal Boost', type: 'PROGRAM', rarity: 'Uncommon', level: 2, atk: 0, def: 0, cost: 2, description: 'Memperkuat sinyal unit aktif.', skill: 'Unit terdepan mendapat +2 ATK', effect: 'buff', symbol: 'ϟ', art: 'signal' },
  { id: 'intrusion-alert', name: 'Intrusion Alert', type: 'TRAP', rarity: 'Common', level: 1, atk: 0, def: 0, cost: 1, description: 'Sensor mendeteksi serangan masuk.', skill: 'Batalkan serangan, 2 damage ke penyerang', effect: 'counter', symbol: '!', art: 'alert' },
  { id: 'data-lock', name: 'Data Lock', type: 'TRAP', rarity: 'Uncommon', level: 2, atk: 0, def: 0, cost: 2, description: 'Mengunci satu proses lawan.', skill: 'Batalkan serangan dan kunci attacker', effect: 'lock', symbol: '▤', art: 'lock' },
  { id: 'counter-protocol', name: 'Counter Protocol', type: 'TRAP', rarity: 'Rare', level: 3, atk: 0, def: 0, cost: 2, description: 'Membalas dengan skrip tandingan.', skill: 'Batalkan serangan, balas 3 damage', effect: 'counter', symbol: '↯', art: 'counter' },
  { id: 'system-trap', name: 'System Trap', type: 'TRAP', rarity: 'Common', level: 1, atk: 0, def: 0, cost: 2, description: 'Jebakan yang menghukum penyerang.', skill: 'Batalkan serangan, 3 damage ke lawan', effect: 'damage', symbol: '⌗', art: 'trap' },
  { id: 'trace-detection', name: 'Trace Detection', type: 'TRAP', rarity: 'Mythic', level: 6, atk: 0, def: 0, cost: 3, description: 'Melacak balik setiap koneksi agresif.', skill: 'Batalkan, 2 damage dan ambil 1 kartu', effect: 'counter', symbol: '◎', art: 'trace' },
  { id: 'root-access', name: 'Root Access', type: 'UNIT', rarity: 'Mythic', level: 7, atk: 8, def: 7, cost: 7, description: 'Entitas puncak yang membuka seluruh lapisan jaringan.', skill: 'Saat dipanggil: perkuat unit terdepan +2 ATK', effect: 'buff', symbol: '⌬', art: 'root' },
]


// Generated content expansion: 500 additional collectible cards with stable IDs.
// IDs and stats are deterministic so saved collections remain compatible.
const CARD_PREFIXES = ['Neon','Quantum','Shadow','Crypto','Void','Pulse','Cyber','Nova','Glitch','Phantom','Binary','Nexus','Zero','Hyper','Dark','Prism','Echo','Titan','Vector','Spectral']
const CARD_CORES = ['Sentinel','Runner','Architect','Warden','Protocol','Engine','Reaper','Oracle','Defender','Catalyst','Overlord','Drifter','Matrix','Vanguard','Cipher','Guardian','Relay','Construct','Hacker','Drone','Firewall','Daemon','Monarch','Specter','Node']
const CARD_EFFECTS: EffectKey[] = ['none','damage','heal','draw','shield','buff','recover','lock','counter']
const CARD_SYMBOLS = ['◈','⌘','⬡','◌','⬟','⧖','▣','ϟ','◎','⌗']
const CARD_RARITY: Rarity[] = ['Common','Common','Common','Uncommon','Uncommon','Rare','Rare','Epic','Legendary','Mythic']
for (let i = 0; i < 500; i++) {
  const prefix = CARD_PREFIXES[i % CARD_PREFIXES.length]
  const core = CARD_CORES[Math.floor(i / CARD_PREFIXES.length) % CARD_CORES.length]
  const tier = CARD_RARITY[i % CARD_RARITY.length]
  const type: CardType = i % 5 < 3 ? 'UNIT' : i % 5 === 3 ? 'PROGRAM' : 'TRAP'
  const effect = CARD_EFFECTS[(i * 7 + Math.floor(i / 9)) % CARD_EFFECTS.length]
  const level = Math.min(8, 1 + Math.floor(i / 75) + (i % 3))
  const atk = type === 'UNIT' ? 2 + ((i * 3) % 8) : 0
  const def = type === 'UNIT' ? 2 + ((i * 5) % 8) : 0
  const cost = Math.min(8, 1 + Math.floor((atk + def) / 4))
  CARDS.push({
    id: `exp-card-${String(i + 1).padStart(3, '0')}`,
    name: `${prefix} ${core} ${String(i + 1).padStart(3, '0')}`,
    type, rarity: tier, level, atk, def, cost,
    description: `Kartu ekspansi ${prefix.toLowerCase()} dari jaringan ${core.toLowerCase()}.`,
    skill: `${effect === 'none' ? 'Operasi standar' : `Efek ${effect}`} · Kelas ${tier}`,
    effect, symbol: CARD_SYMBOLS[i % CARD_SYMBOLS.length], art: `generated-${i % 12}`, themeId: `theme-${String(Math.floor(i / 20) + 1).padStart(2, '0')}`,
  })
}

const odds = (values: Partial<Record<Rarity, number>>): Record<Rarity, number> => ({ Common: 0, Uncommon: 0, Rare: 0, Epic: 0, Legendary: 0, Mythic: 0, ...values })
export const PACKS: PackDef[] = [
  { id: 'starter', name: 'Starter Pack', price: 35, count: 3, unlock: 1, color: '#44d7cb', odds: odds({ Common: 76, Uncommon: 20, Rare: 4 }) },
  { id: 'basic', name: 'Basic Booster', price: 55, count: 4, unlock: 1, color: '#51a8ff', odds: odds({ Common: 62, Uncommon: 28, Rare: 9, Epic: 1 }) },
  { id: 'advanced', name: 'Advanced Booster', price: 90, count: 4, unlock: 2, color: '#a678ff', odds: odds({ Common: 40, Uncommon: 35, Rare: 20, Epic: 5 }) },
  { id: 'rare', name: 'Rare Booster', price: 130, count: 4, unlock: 3, color: '#ffb84d', odds: odds({ Common: 22, Uncommon: 34, Rare: 30, Epic: 12, Legendary: 2 }) },
  { id: 'premium', name: 'Premium Booster', price: 210, count: 5, unlock: 4, color: '#ff6ca8', odds: odds({ Uncommon: 20, Rare: 35, Epic: 28, Legendary: 14, Mythic: 3 }) },
  { id: 'event', name: 'Special Event Pack', price: 175, count: 4, unlock: 5, color: '#6effdc', odds: odds({ Common: 10, Uncommon: 24, Rare: 30, Epic: 22, Legendary: 12, Mythic: 2 }) },
  { id: 'limited', name: 'Limited Edition Pack', price: 290, count: 5, unlock: 6, color: '#fd6b5f', odds: odds({ Rare: 20, Epic: 32, Legendary: 32, Mythic: 16 }) },
  ...[
    ['Neon District','Kota neon','Cyberpunk','#53d9e8'],['Shadow Protocol','Operasi bayangan','Stealth','#8b79e8'],['Quantum Rift','Retakan kuantum','Quantum','#9d8aff'],['Firewall Siege','Pengepungan firewall','Defense','#ff9d55'],['Ghost Network','Jaringan hantu','Ghost','#72dfc1'],
    ['Solar Circuit','Sirkuit surya','Energy','#ffd36b'],['Dark Web','Jaringan gelap','Dark','#8c91a8'],['Prism Core','Inti prisma','Prism','#ff80c8'],['Titan Foundry','Pabrik titan','Heavy','#d6a77a'],['Echo Chamber','Ruang gema','Sound','#6cc8ff'],
    ['Binary Storm','Badai biner','Storm','#72e6d0'],['Nova Genesis','Kelahiran nova','Nova','#ff8d71'],['Arctic Cache','Cache arktik','Ice','#83cfff'],['Toxic Circuit','Sirkuit toksik','Toxic','#a9dc70'],['Mecha Uprising','Kebangkitan mecha','Mecha','#e0a7ff'],
    ['Ancient Mainframe','Mainframe kuno','Ancient','#d9bd83'],['Skyline Hackers','Peretas skyline','Urban','#69d9ea'],['Abyssal Data','Data jurang','Abyss','#7186df'],['Mythic Firewall','Firewall mitos','Mythic','#ffbd4a'],['Zero Hour','Jam nol','Time','#ff6f79'],
    ['Rogue Machines','Mesin pemberontak','Rogue','#b3c2d6'],['Celestial Nodes','Node langit','Celestial','#bba5ff'],['Crimson Override','Override merah','Crimson','#f06f75'],['Infinite Loop','Loop tak terbatas','Loop','#65d7a8'],['Final Singularity','Singularitas akhir','Singularity','#f2a4ff'],
  ].map(([name,subtitle,theme,color],i) => ({
    id: `theme-${String(i+1).padStart(2,'0')}` as PackId,
    name: `${name} Pack`, price: 95 + i * 12, count: 5, unlock: Math.min(10, 2 + Math.floor(i/3)),
    color: String(color), theme: `theme-${String(i+1).padStart(2,'0')}`,
    odds: odds({ Common: Math.max(8, 42 - i), Uncommon: 30, Rare: 18 + Math.min(8, Math.floor(i/3)), Epic: 8 + Math.min(7, Math.floor(i/4)), Legendary: i >= 8 ? 2 + Math.min(6, Math.floor(i/4)) : 0, Mythic: i >= 18 ? 2 : 0 }),
  })),
]

for (const pack of PACKS) {
  const total = RARITIES.reduce((sum, rarity) => sum + pack.odds[rarity], 0)
  if (total !== 100) {
    const entries = RARITIES.filter(rarity => pack.odds[rarity] > 0)
    let assigned = 0
    entries.forEach((rarity, index) => {
      const value = index === entries.length - 1 ? 100 - assigned : Math.floor(pack.odds[rarity] * 100 / total)
      pack.odds[rarity] = value
      assigned += value
    })
  }
}
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c])) as Record<string, CardDef>
export const PACK_BY_ID = Object.fromEntries(PACKS.map(p => [p.id, p])) as Record<PackId, PackDef>
export function rollCard(packId: PackId, random: () => number = Math.random): CardDef {
  const pack = PACK_BY_ID[packId]
  let needle = random() * 100
  let rarity: Rarity = 'Common'
  for (const r of RARITIES) { needle -= pack.odds[r]; if (needle < 0) { rarity = r; break } }
  const pool = CARDS.filter(c => c.rarity === rarity && (!pack.theme || c.themeId === pack.theme))
  const available = pool.length ? pool : CARDS.filter(c => c.rarity === 'Common')
  return available[Math.min(available.length - 1, Math.floor(random() * available.length))]
}
export function oddsLabel(pack: PackDef): string {
  return RARITIES.filter(r => pack.odds[r] > 0).map(r => `${r} ${pack.odds[r]}%`).join(' · ')
}
