import fs from 'node:fs';
const ui=fs.readFileSync('ui.ts','utf8');
const css=fs.readFileSync('main.css','utf8');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
const checks=[
  ['collection ownership scope state',ui.includes("private collectionScope='all'")],
  ['owned / missing / favorite collection filters',ui.includes("this.collectionScope==='owned'")&&ui.includes("this.collectionScope==='missing'")&&ui.includes("this.collectionScope==='favorites'")],
  ['empty-result feedback',ui.includes('Tidak ada kartu yang cocok dengan filter ini.')],
  ['collection result count',ui.includes('MENAMPILKAN ${shown.length} / ${CARDS.length} KARTU')],
  ['accessible card names and copy count',ui.includes('aria-label="${esc(count?c.name')],
  ['foil animation restricted to Legendary and Mythic',ui.includes("foil=['Legendary','Mythic'].includes(c.rarity)")&&css.includes('.tcg-card.foil-card{animation:rarityIdle')],
  ['reduced-motion setting reaches UI root',ui.includes('dataset.reducedMotion=String(this.d.market.state.settings.reducedMotion===true)')],
  ['reduced-motion suppresses foil and reveal effects',css.includes('#ui[data-reduced-motion="true"] .tcg-card.foil-card')&&css.includes('#ui[data-reduced-motion="true"] .pack-burst')],
  ['global exchange faction filter state and controls',ui.includes("private tradeFaction='Semua'")&&ui.includes('data-filter="faction"')],
  ['global exchange filters offers and buy orders',ui.includes("board.offers.filter(o=>this.tradeFaction")&&ui.includes("board.orders.filter(o=>this.tradeFaction")],
  ['checkpoint QA script registered',pkg.scripts['qa:cards57']==='node card-polish-qa.mjs'],
];
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++}
console.log(`\n${checks.length-failed}/${checks.length} checks passed`);if(failed)process.exit(1);
