import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {limits,expand,units,decimal,sample,validate,backup,restore,newState,shiftInvoice,isoDay} from '../src/model.mjs'

test('strict base-unit conversion preserves one wei and six decimal micros',()=>{
  assert.equal(units('0.000000000000000001','WETH'),1n)
  assert.equal(units('0.000001','USDC'),1n)
  assert.equal(decimal(999999999123456789123456789n,'WETH'),'999999999.123456789123456789')
  for(const bad of [' 1','1e2','-0','01','+1','1.',0,'0.0000001','1,000','1000000000',null])assert.throws(()=>units(bad,'USDC'))
  assert.throws(()=>units('1','USD'))
})
test('two weeks, stable time ties, no mutation and finite occurrence cap',()=>{
  const p=sample()
  p.actions=[{...p.actions[0],repeat:'daily'},{...p.actions[0],id:'second',repeat:'weekly'}]
  assert.equal(expand(validate(p)).length,16)
  assert.deepEqual(expand(p).slice(0,2).map(a=>a.id),['deposit','second'])
  assert.equal(isoDay(p,13),'2027-06-27')
  for(let i=0;i<4;i++)p.actions.push({...p.actions[0],id:'daily'+i})
  assert.throws(()=>validate(p),/64/)
  assert.equal(p.actions.length,6)
})
test('import rejects malformed shapes, oversized input and invalid dates before replay',()=>{
  for(const raw of ['{','null','x'.repeat(limits.bytes+1),'🔥'.repeat(17000),'{"version":3}','{"__proto__":{}}'])assert.throws(()=>restore(raw))
  for(const changes of [{day:14},{day:-1},{kind:'unknown'},{amount:'0'},{repeat:'hourly'},{time:'25:00'},{expiry:'2027-02-30T11:00'}, {output:'0'},{token:'constructor'},{id:'invoice'}, {id:'x" onclick="'},{label:'a'.repeat(53)}]){
    const p=sample()
    Object.assign(p.actions[2],changes)
    assert.throws(()=>validate(p))
  }
  assert.throws(()=>validate({...sample(),start:'2027-06-15'}))
  assert.throws(()=>validate({...sample(),actions:Array(33).fill(sample().actions[0])}))
})
test('v1 upgrade forks isolated copies and v2 reload leaves original intact',()=>{
  const old=readFileSync('fixtures/v1.json','utf8')
  const state=restore(old)
  assert.equal(state.version,2)
  state.draft.actions[0].amount='40'
  assert.equal(state.original.actions[0].amount,'1.2')
  assert.deepEqual(restore(backup(state,false)),state)
})
test('redaction replaces names and IDs consistently and keeps numeric inputs',()=>{
  const state=newState()
  state.draft=shiftInvoice(state.draft)
  const raw=backup(state)
  assert.doesNotMatch(raw,/invoice|rent|Design|studio/i)
  const after=restore(raw)
  assert.equal(after.draft.actions[3].id,after.original.actions[3].id)
  assert.equal(after.draft.actions[3].day,7)
  assert.equal(after.original.actions[3].day,4)
  assert.equal(after.original.actions[3].amount,'1800')
})
