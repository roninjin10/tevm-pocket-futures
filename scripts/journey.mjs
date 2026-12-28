import {chromium} from 'playwright'
import {serve} from './serve.mjs'
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {once} from 'node:events'
import {restore,sample,newState} from '../src/model.mjs'

const server=serve(0)
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({args:['--no-sandbox']})
const evidence=process.argv.includes('--illustrate')
const errors=[]
async function open(width,raw){
  const page=await browser.newPage({viewport:{width,height:width<600?844:960},isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'})
  page.setDefaultTimeout(50000)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('request',req=>{if(!req.url().startsWith(url)&&!req.url().startsWith('blob:'))errors.push(req.url())})
  if(raw)await page.addInitScript(s=>{if(!localStorage.getItem('pocket-futures'))localStorage.setItem('pocket-futures',s)},raw)
  await page.goto(url)
  await ready(page)
  console.log('Initial calendar',width,Math.round(await page.evaluate(()=>performance.now()))+' ms')
  return page
}
const ready=async p=>{
  await p.waitForSelector('#app:not([inert]) main :is(.columns,.pairs,.ledger),dialog[open] [role=alert]:not(:empty)')
  if(await p.locator('dialog[open] [role=alert]:not(:empty)').count())throw Error(await p.locator('dialog').innerText())
  await p.evaluate(()=>document.fonts.ready)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal page overflow')
}
async function click(p,cmd){
  const scope=await p.locator('dialog[open]').count()?'dialog[open] ':''
  await p.locator(scope+'[data-cmd="'+cmd+'"]:visible').first().click()
}
const submit=p=>p.locator('dialog[open] [type=submit]').click()
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('pocket-futures')))
const snap=async(p,name)=>{
  if(!evidence)return
  await mkdir('docs',{recursive:true})
  await p.locator('#toast:empty').waitFor({state:'attached'})
  await p.screenshot({path:'docs/'+name+'.png',fullPage:true})
}
async function journey(width){
  const p=await open(width)
  const desktop=width>600
  assert.equal(await p.locator('.big strong').innerText(),'1,250.00')
  assert.equal(await p.locator('.schedule .action').count(),3)
  await snap(p,desktop?'week':'phone')
  const initial=await read(p)
  assert.deepEqual(initial.original,sample())
  await click(p,'receipt:original-1')
  await p.locator('details.abi summary').click()
  assert.match(await p.locator('.abi').innerText(),/pay\(0, 1400000000\)/)
  await click(p,'receipt:original-1')
  if(desktop){
    await p.locator('.day[aria-pressed=true]').focus()
    await p.keyboard.press('ArrowLeft')
    assert.equal((await read(p)).day,3)
    assert.equal(await p.locator('.day:focus').getAttribute('data-cmd'),'day:3')
    await p.keyboard.press('ArrowRight')
    assert.equal((await read(p)).day,4)
    await p.locator('#token').selectOption('WETH')
    assert.equal(await p.locator('.big strong').innerText(),'0.542')
    await p.locator('#token').selectOption('USDC')
    await click(p,'edit:invoice')
    await p.locator('select[name=day]').selectOption('7')
    await p.keyboard.press('Escape')
    assert.deepEqual(await read(p),initial)
    await click(p,'late')
    await click(p,'cancel')
    assert.deepEqual(await read(p),initial)
    await click(p,'late')
  }else{
    await click(p,'edit:invoice')
    await p.locator('select[name=day]').selectOption('7')
    await submit(p);await ready(p)
    await p.getByRole('link',{name:'Compare'}).click()
    assert.equal((await read(p)).day,7)
    await p.getByRole('button',{name:/Review first new failure/}).click()
    assert.equal((await read(p)).day,4)
  }
  await p.waitForSelector('.pairs');await ready(p)
  assert.match(await p.locator('.diff').innerText(),/Apartment rent no longer clears/)
  assert.match(await p.locator('.diff').innerText(),/550.00 USDC/)
  assert.equal(await p.locator('.failed').count(),1)
  await snap(p,desktop?'comparison':'phone-compare')
  await click(p,'receipt:draft-0')
  await p.locator('.failed summary').click()
  assert.match(await p.locator('.failed').innerText(),/InsufficientBalance\(850000000, 1400000000\)/)
  await p.reload();await ready(p)
  const edited=await read(p)
  assert.deepEqual(edited.original,initial.original)
  assert.equal(edited.draft.actions[3].day,7)
  await click(p,'open:draft')
  await click(p,'next');await click(p,'day:7')
  assert.equal(await p.locator('.big strong').innerText(),'2,650.00')
  await p.getByRole('link',{name:'Ledger'}).click()
  await p.waitForSelector('.book')
  assert.equal(await p.locator('.book>details').count(),14)
  await ready(p)
  await click(p,'plan:7')
  if(desktop){
    await click(p,'export')
    const download=p.waitForEvent('download')
    await submit(p)
    const raw=await readFile(await (await download).path(),'utf8')
    assert.doesNotMatch(raw,/Design invoice/)
    assert.equal(restore(raw).draft.actions[3].day,7)
    await click(p,'add')
    await p.locator('input[name=label]').fill('Tiny debit')
    await p.locator('input[name=amount]').fill('0.0000001')
    await submit(p)
    assert.match(await p.locator('.form-error').innerText(),/decimals/)
    await p.locator('select[name=token]').selectOption('WETH')
    await p.locator('select[name=repeat]').selectOption('daily')
    await submit(p);await ready(p)
    assert.equal((await read(p)).draft.actions.length,7)
    await click(p,'day:13')
    assert.match(await p.locator('.schedule').innerText(),/Tiny debit/)
    await click(p,'settings');await click(p,'reset');await submit(p);await ready(p)
    assert.deepEqual((await read(p)).draft,initial.original)
    await click(p,'settings');await click(p,'blank');await submit(p);await ready(p)
    assert.equal(await p.locator('.empty').count(),1)
    await click(p,'sample');await submit(p);await ready(p)
    assert.deepEqual(await read(p),initial)
    await click(p,'settings');await click(p,'import')
    const file=p.locator('input[type=file]')
    await file.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{')})
    await submit(p)
    await p.locator('.form-error').filter({hasText:'Unreadable'}).waitFor()
    assert.match(await p.locator('.form-error').innerText(),/Unreadable/)
    await file.setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(raw)})
    await submit(p)
    await p.locator('dialog').waitFor({state:'hidden'})
    await ready(p)
    assert.deepEqual(await read(p),restore(raw))
  }
  console.log('Passed',width,'invoice, mined revert, comparison, reload, Monday, ledger',desktop?'and export, recurrence, reset, empty, sample, import':'')
  await p.context().close()
}
async function recover(){
  const old=await readFile('fixtures/v1.json','utf8')
  const p=await open(1024,old)
  assert.deepEqual(await read(p),restore(old))
  await p.reload();await ready(p)
  assert.equal(await p.locator('.big strong').innerText(),'50.923456')
  await p.evaluate(()=>localStorage.setItem('pocket-futures','bad data'))
  await p.reload();await p.waitForSelector('dialog[open]')
  assert.equal(await p.evaluate(()=>localStorage.getItem('pocket-futures')),'bad data')
  await click(p,'sample');await submit(p);await ready(p)
  assert.deepEqual(await read(p),newState())
  console.log('Passed v1 migration, reload and corrupt save recovery')
  await p.context().close()
}
async function benchmark(){
  const plan=sample()
  plan.actions=Array.from({length:32},(_,i)=>({...plan.actions[0],id:'max'+i,repeat:i<2?'daily':i<8?'weekly':'once',amount:'0.000001'}))
  const p=await open(1280,JSON.stringify(newState(plan)))
  await click(p,'day:0')
  assert.equal(await p.locator('.schedule .action').count(),32)
  await click(p,'next');await click(p,'day:13')
  assert.equal(await p.locator('.big strong').innerText(),'1,000.000064')
  console.log('Passed 32 templates × 2 futures, 128 actions, 28 daily reads')
}
try{
  console.log('Chromium',browser.version(),'Node',process.version,process.platform,process.arch)
  if(process.argv.includes('--max'))await benchmark()
  else{await journey(1360);await journey(390);await recover()}
  assert.deepEqual(errors,[])
} catch(e){
  for(const ctx of browser.contexts())for(const page of ctx.pages())console.error((await page.locator('body').innerText()).slice(-1000))
  throw e
}finally{await browser.close();server.close()}
