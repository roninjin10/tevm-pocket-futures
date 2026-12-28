import {chromium} from 'playwright'
import {serve} from './serve.mjs'
const server=serve()
const b=await chromium.launch({args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:Number(process.argv[2])||1440,height:990}})
p.on('console',m=>console.log(m.type(),m.text().slice(0,350)))
p.on('pageerror',e=>console.error(e))
await p.goto('http://127.0.0.1:4173/')
await p.waitForFunction(()=>document.body.innerText.includes('1250000000')||document.querySelector('.schedule')||document.body.innerText.includes('could not'),null,{timeout:45000}).catch(()=>console.log('timeout'))
console.log((await p.locator('body').innerText()).slice(0,900))
console.log('cold',await p.evaluate(()=>performance.now()))
await p.screenshot({path:'review.png',fullPage:true})
}finally{await b.close();server.close()}
