import { CARDS, type CardDef } from './cards'
import type { Difficulty } from './duel'

export type NpcProfile = { id: string; name: string; title: string; difficulty: Difficulty; archetype: string; reward: number; color: string }
export const NPC_ROSTER: NpcProfile[] = ([
  ['cipher-09','Cipher-09','Pemula Jaringan','Easy','Balanced',35,'#58a7ff'],
  ['neon-fox','Neon Fox','Pelari Neon','Easy','Aggro',40,'#ff6ca8'],
  ['byte-wolf','Byte Wolf','Pemburu Byte','Normal','Control',55,'#8bd17c'],
  ['null-princess','Null Princess','Ratu Null','Hard','Control',90,'#c478ff'],
  ['patch-ghost','Patch Ghost','Hantu Patch','Normal','Combo',60,'#57e0b2'],
  ['kernel-7','Kernel-7','Arsitek Kernel','Hard','Defense',95,'#ffbd4a'],
  ['mira-vector','Mira Vector','Ahli Vektor','Normal','Balanced',65,'#58a7ff'],
  ['packet-queen','Packet Queen','Ratu Paket','Expert','Combo',150,'#ff5c91'],
  ['root-zero','Root Zero','Akses Root','Expert','Aggro',160,'#ff795e'],
  ['pixel-viper','Pixel Viper','Ular Piksel','Normal','Aggro',70,'#7be0ff'],
  ['syntax-sage','Syntax Sage','Guru Sintaks','Hard','Control',105,'#b3a0ff'],
  ['data-knight','Data Knight','Ksatria Data','Normal','Defense',75,'#e0c477'],
  ['byte-baron','Byte Baron','Baron Byte','Hard','Balanced',110,'#72d6aa'],
  ['glitch-witch','Glitch Witch','Penyihir Glitch','Expert','Combo',170,'#d58aff'],
  ['cache-cat','Cache Cat','Kucing Cache','Easy','Defense',45,'#ffc18a'],
  ['proxy-prime','Proxy Prime','Proxy Utama','Hard','Aggro',115,'#83aaff'],
  ['echo-rider','Echo Rider','Pengendara Echo','Normal','Combo',80,'#8be1d0'],
  ['dark-matter','Dark Matter','Materi Gelap','Expert','Control',180,'#9b8cff'],
  ['system-saint','System Saint','Penjaga Sistem','Hard','Defense',125,'#f2d47a'],
  ['overclock','Overclock','Juara Overclock','Expert','Balanced',200,'#ff806e'],
] as [string,string,string,Difficulty,string,number,string][]).map(([id,name,title,difficulty,archetype,reward,color])=>({id,name,title,difficulty,archetype,reward,color}))

export type PackTheme = { id: string; name: string; subtitle: string; theme: string; accent: string; unlock: number }
export const PACK_THEMES: PackTheme[] = [
  ['Neon District','Kota neon','Cyberpunk','#53d9e8'],['Shadow Protocol','Operasi bayangan','Stealth','#8b79e8'],['Quantum Rift','Retakan kuantum','Quantum','#9d8aff'],['Firewall Siege','Pengepungan firewall','Defense','#ff9d55'],['Ghost Network','Jaringan hantu','Ghost','#72dfc1'],
  ['Solar Circuit','Sirkuit surya','Energy','#ffd36b'],['Dark Web','Jaringan gelap','Dark','#8c91a8'],['Prism Core','Inti prisma','Prism','#ff80c8'],['Titan Foundry','Pabrik titan','Heavy','#d6a77a'],['Echo Chamber','Ruang gema','Sound','#6cc8ff'],
  ['Binary Storm','Badai biner','Storm','#72e6d0'],['Nova Genesis','Kelahiran nova','Nova','#ff8d71'],['Arctic Cache','Cache arktik','Ice','#83cfff'],['Toxic Circuit','Sirkuit toksik','Toxic','#a9dc70'],['Mecha Uprising','Kebangkitan mecha','Mecha','#e0a7ff'],
  ['Ancient Mainframe','Mainframe kuno','Ancient','#d9bd83'],['Skyline Hackers','Peretas skyline','Urban','#69d9ea'],['Abyssal Data','Data jurang','Abyss','#7186df'],['Mythic Firewall','Firewall mitos','Mythic','#ffbd4a'],['Zero Hour','Jam nol','Time','#ff6f79'],
  ['Rogue Machines','Mesin pemberontak','Rogue','#b3c2d6'],['Celestial Nodes','Node langit','Celestial','#bba5ff'],['Crimson Override','Override merah','Crimson','#f06f75'],['Infinite Loop','Loop tak terbatas','Loop','#65d7a8'],['Final Singularity','Singularitas akhir','Singularity','#f2a4ff'],
].map(([name,subtitle,theme,accent],i)=>({id:`theme-${String(i+1).padStart(2,'0')}`,name,subtitle,theme,accent:String(accent),unlock:Math.min(10,2+Math.floor(i/3))}))

/** Build a deterministic 20-card rival deck shaped by the NPC's combat archetype. */
export function buildNpcDeck(profile: NpcProfile): string[] {
  const preference: Record<string, (card: CardDef) => number> = {
    Aggro: card => (card.type === 'UNIT' ? card.atk * 1.8 : 0) + (card.effect === 'damage' ? 8 : 0),
    Control: card => (card.effect === 'lock' || card.effect === 'counter' || card.effect === 'shield' ? 12 : 0) + (card.type === 'TRAP' ? 5 : 0) + card.def,
    Combo: card => (card.effect === 'draw' || card.effect === 'buff' || card.effect === 'recover' ? 12 : 0) + card.cost,
    Defense: card => card.def * 1.7 + (card.effect === 'heal' || card.effect === 'shield' ? 9 : 0),
    Balanced: card => card.atk + card.def + (card.effect !== 'none' ? 3 : 0),
  }
  const score = preference[profile.archetype] ?? preference.Balanced
  const pool = CARDS.filter(card => card.cost <= 6).map((card, index) => ({
    card, score: score(card) + ((index * 17 + profile.id.length * 13) % 11) / 10,
  })).sort((a, b) => b.score - a.score || a.card.id.localeCompare(b.card.id))
  const deck: string[] = []
  for (const { card } of pool) {
    if (deck.filter(id => id === card.id).length >= 2) continue
    deck.push(card.id)
    if (deck.length === 20) break
  }
  return deck
}
