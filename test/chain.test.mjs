import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../src/model.mjs'
import {replay,prepare,execute,from,to,readBalances,callFor} from '../src/replay.mjs'

test('daily calendar matches independent six- and eighteen-place closing balances',async()=>{
  const {days}=await replay(sample())
  const dollars=[1380,1350,850,850,1250,1250,1250,1250,1220,1220,1220,1220,1220,1220]
  const milliEther=[350,350,550,550,542,542,542,542,542,542,542,534,534,534]
  let block=1n
  for(const [i,d] of days.entries()){
    assert.deepEqual(d.balances,{USDC:BigInt(dollars[i])*1000000n,WETH:BigInt(milliEther[i])*1000000000000000n})
    for(const r of d.receipts){
      assert.equal(r.status,'success')
      assert.match(r.transactionHash,/^0x[a-f0-9]{64}$/)
      assert.ok(r.gasUsed>21000n)
      assert.equal(r.blockNumber,++block)
      assert.equal(r.event.usdc,r.after.USDC)
      assert.equal(r.event.weth,r.after.WETH)
    }
    if(i)assert.deepEqual(d.opening,days[i-1].balances)
  }
  assert.equal(block,9n)
})
test('quote expiry enforced in contract, exact deadline clears, revert leaves next action viable',async()=>{
  const p=sample()
  p.opening={USDC:'0',WETH:'0.000000000000000001'}
  const a={...p.actions[2],token:'WETH',amount:'0.000000000000000001',output:'0.000001',expiry:'2027-06-16T13:59'}
  p.actions=[a,{...a,id:'valid',expiry:'2027-06-16T14:00'},{...p.actions[4],day:2,time:'14:00',amount:'0.000001'}]
  const [expired,valid,payment]=(await replay(p)).days[2].receipts
  assert.equal(expired.status,'reverted')
  assert.equal(expired.reason,'QuoteExpired')
  assert.equal(expired.reasonArgs[1]-expired.reasonArgs[0],60n)
  assert.deepEqual(expired.after,{USDC:0n,WETH:1n})
  assert.equal(valid.decoded.functionName,'convert')
  assert.deepEqual(valid.decoded.args.slice(0,3),[1,1n,1n])
  assert.deepEqual(valid.after,{USDC:1n,WETH:0n})
  assert.deepEqual(payment.after,{USDC:0n,WETH:0n})
})
test('a mutating eth_call is discarded, a mined write persists, clients and fresh runs are independent',async()=>{
  const plan=sample(),a=await prepare(plan),b=await prepare(plan)
  const data=callFor(plan,plan.actions[3])
  await a.client.request({method:'eth_call',params:[{to,from,data},'latest']})
  assert.equal((await readBalances(a.client)).USDC,1000000000n)
  await execute(a.client,data)
  assert.equal((await readBalances(a.client)).USDC,2800000000n)
  assert.equal((await readBalances(b.client)).USDC,1000000000n)
  const fresh=await replay({...plan,actions:[]})
  assert.equal(fresh.days.length,14)
  assert.ok(fresh.days.every(d=>d.receipts.length===0&&d.balances.USDC===1000000000n))
})
