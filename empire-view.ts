// HTML fragments for Empire-layer panels (kept out of ui.ts so game logic stays testable and ui.ts stays reviewable).
import { DISTRICT_IDS, RIVAL_SKUS, describeEconomy, districtDemand, districtPurchasingPower, districtTrafficFactor, cardTrendMultiplier } from './economy'
import { RARITIES } from './cards'
import { CORPORATE_TARGETS, INVESTMENT_KINDS, LOAN_TERMS, MAX_LOANS, creditLimit, outstandingDebt, quoteLoan, type InvestmentKind } from './corporate'
import { netWorthBreakdown } from './empire-finance'
import type { MarketState } from './market'

const esc = (v: unknown): string => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const money = (v: number): string => `${v < 0 ? '-' : ''}$${Math.abs(Math.floor(v)).toLocaleString('en-US')}`
const pct = (v: number): string => `${Math.round(v * 100)}%`

export function economyPanelHtml(s: MarketState): string {
  const e = s.empire.economy
  const districts = DISTRICT_IDS.map(id => {
    const d = e.districts[id]
    return `<div class="product-row"><div class="product-copy"><b>${esc(d.name)}</b><small>Permintaan ${pct(districtDemand(e, id))} · Daya beli ${pct(districtPurchasingPower(e, id))} · Arus pelanggan ${pct(districtTrafficFactor(e, id))}</small></div><span class="market-price"><b>${id === 'neon-core' ? 'TOKO KAMU' : 'DISTRIK'}</b></span></div>`
  }).join('')
  const events = e.events.length ? e.events.map(ev => `<div class="notice-strip">${esc(ev.label)} · ${ev.remainingDays} hari lagi</div>`).join('') : '<div class="empty">Tidak ada peristiwa ekonomi aktif.</div>'
  const trends = RARITIES.map(r => `${r} ${pct(cardTrendMultiplier(e, r))}`).join(' · ')
  const books = s.operations.rivals.map(r => {
    const b = e.books[r.id]; if (!b) return ''
    const stock = RIVAL_SKUS.reduce((n, k) => n + b.inventory[k], 0)
    return `<div class="product-row"><div class="product-copy"><b>${esc(r.name)}${b.closed ? ' · BANGKRUT' : ''}</b><small>Kas ${money(b.cash)} · Rak ${b.racks} (kapasitas ${b.capacity}) · PC ${b.pcs} · Stok ${stock}</small><small>Pendapatan ${money(b.revenueToday)} · Biaya ${money(b.expensesToday)} · Laba harian ${money(b.lastNet)} · Risiko bangkrut ${b.bankruptcyRisk}%</small></div><span class="market-price"><b>${esc(e.districts[b.districtId].name)}</b></span></div>`
  }).join('')
  const log = s.empire.log.slice(-5).reverse().map(l => `<small>Hari ${l.day}: ${esc(l.text)}</small>`).join('')
  return `<div class="section-title">EKONOMI DISTRIK · ${esc(describeEconomy(e))}</div><div class="notice-strip">Kondisi ekonomi mengubah arus pelanggan, daya beli, dan harga kartu. Siklus boom/resesi dan peristiwa berjalan offline saat hari bisnis berganti.</div>${districts}${events}<div class="help-card">Tren harga kartu: ${esc(trends)}</div><div class="section-title">KEUANGAN PESAING</div>${books}${log ? `<div class="help-card">${log}</div>` : ''}`
}

export function corporatePanelHtml(s: MarketState): string {
  const c = s.empire.corporate, nw = netWorthBreakdown(s), day = s.operations.day
  const limit = creditLimit(c, nw.total, day)
  const blocked = day < c.blockedUntilDay || c.loans.some(l => l.defaulted)
  const loans = c.loans.length ? c.loans.map(l => `<div class="product-row"><div class="product-copy"><b>${esc(l.id.toUpperCase())}${l.defaulted ? ' · GAGAL BAYAR' : ''}</b><small>Sisa ${money(l.balance)} · Cicilan ${money(l.dailyPayment)}/hari · ${l.daysLeft} hari tersisa · Terlewat ${l.missed}x</small></div><span class="market-price"><button class="sub-btn" data-action="corp-repay" data-id="${esc(l.id)}|${l.dailyPayment}" ${s.cash < 1 ? 'disabled' : ''}>Bayar cicilan</button><button class="sub-btn" data-action="corp-repay" data-id="${esc(l.id)}|all" ${s.cash < 1 ? 'disabled' : ''}>Lunasi</button></span></div>`).join('') : '<div class="empty">Tidak ada pinjaman aktif.</div>'
  const loanButtons = [500, 2000, 10000].flatMap(a => LOAN_TERMS.filter(t => t === 14).map(t => { const q = quoteLoan(c, a, t); return `<button class="sub-btn" data-action="corp-loan" data-id="${a}|${t}" ${blocked || c.loans.length >= MAX_LOANS || a > limit ? 'disabled' : ''}>Pinjam ${money(a)} · ${t} hari · cicilan ${money(q.dailyPayment)}</button>` })).join('')
  const kinds = Object.keys(INVESTMENT_KINDS) as InvestmentKind[]
  const holdings = kinds.map(k => {
    const h = c.investments.find(i => i.kind === k)
    return `<div class="product-row"><div class="product-copy"><b>${esc(INVESTMENT_KINDS[k].label)}</b><small>Nilai ${money(h?.value ?? 0)} · Modal ${money(h?.contributed ?? 0)}</small></div><span class="market-price"><button class="sub-btn" data-action="corp-invest" data-id="${k}|100" ${s.cash < 100 ? 'disabled' : ''}>Beli $100</button><button class="sub-btn" data-action="corp-divest" data-id="${k}|all" ${h ? '' : 'disabled'}>Jual semua</button></span></div>`
  }).join('')
  const targets = CORPORATE_TARGETS.map(t => { const claimed = c.claimedTargets.includes(t.id); return `<div class="product-row"><div class="product-copy"><b>${esc(t.label)}</b><small>Kekayaan bersih ${money(t.netWorth)} · Bonus ${money(t.reward)}</small></div><span class="market-price"><button class="sub-btn" data-action="corp-claim" data-id="${t.id}" ${claimed || nw.total < t.netWorth ? 'disabled' : ''}>${claimed ? 'Diklaim' : 'Klaim'}</button></span></div>` }).join('')
  return `<div class="section-title">CORPORATE EMPIRE · KEKAYAAN BERSIH ${money(nw.total)}</div><div class="stat-grid compact"><div><span>Kas</span><b>${money(nw.cash)}</b></div><div><span>Stok + rak + PC</span><b>${money(nw.stock + nw.fixtures + nw.pcs)}</b></div><div><span>Koleksi kartu</span><b>${money(nw.cards)}</b></div><div><span>Investasi</span><b>${money(nw.investments)}</b></div><div><span>Utang</span><b>${money(outstandingDebt(c))}</b></div><div><span>Skor kredit</span><b>${c.creditScore}</b></div><div><span>Limit tersedia</span><b>${money(limit)}</b></div><div><span>Puncak</span><b>${money(c.peakNetWorth)}</b></div></div>${blocked ? '<div class="notice-strip">Kredit diblokir karena gagal bayar. Lunasi pinjaman yang tersisa.</div>' : ''}<div class="section-title">PINJAMAN & CICILAN</div>${loans}<div class="button-row">${loanButtons}</div><div class="help-card">Cicilan dipotong otomatis setiap hari bisnis baru. Cicilan terlewat dikenai denda 5% dan menurunkan skor kredit; 4x terlewat berarti gagal bayar (kas disita, kredit diblokir 14 hari, utang tidak dihapus).</div><div class="section-title">INVESTASI</div>${holdings}<div class="help-card">Nilai investasi berubah tiap hari bisnis mengikuti fase ekonomi (boom/resesi). Penjualan dikenai biaya 1%.</div><div class="section-title">TARGET PERUSAHAAN</div>${targets}`
}
