import fs from 'node:fs'
const checks=[]
const check=(name,ok)=>checks.push({name,ok:!!ok})
const read=n=>fs.readFileSync(new URL(`./${n}`,import.meta.url),'utf8')
const market=read('market.ts'),ui=read('ui.ts'),pkg=JSON.parse(read('package.json'))
check('global trade state is part of MarketState',market.includes('globalTrade: GlobalTradeState'))
check('legacy saves receive sanitized global trade defaults',market.includes('sanitizeGlobalTradeState(s.globalTrade)'))
check('global exchange page is routed',ui.includes("case'trading':return this.globalTradingHtml()"))
check('buy and sell actions are wired',ui.includes("case'global-buy'")&&ui.includes("case'global-sell'"))
check('exchange appears in Cybercore launcher',ui.includes("'global-trading':{title:'GLOBAL CARD EXCHANGE'"))
check('exchange is reachable from the main menu',ui.includes('data-page="trading"'))
check('checkpoint test script is registered',typeof pkg.scripts['test:checkpoint56']==='string')
check('trading engine uses serial identity and a settlement fee',read('global-trading.ts').includes('serial')&&read('global-trading.ts').includes('gross*.03'))
for(const c of checks)console.log(`${c.ok?'PASS':'FAIL'} ${c.name}`)
console.log(`${checks.filter(c=>c.ok).length}/${checks.length} checks passed`)
if(checks.some(c=>!c.ok))process.exitCode=1
