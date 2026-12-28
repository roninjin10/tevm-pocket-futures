import {createMemoryClient} from '@tevm/memory-client'
import {encodeFunctionData,decodeFunctionData,decodeFunctionResult,decodeEventLog,decodeErrorResult} from 'viem'
import {abi,deployedBytecode} from './fixture.mjs'
import {expand, timestamp, validate, units, other, limits, check, isoDay} from './model.mjs'
export const from='0x000000000000000000000000000000000000a111'
export const to='0x000000000000000000000000000000000000b222'
const functionName='balances'
const readData=encodeFunctionData({abi,functionName})
const same=(a,b)=>a.USDC===b.USDC&&a.WETH===b.WETH
export async function readBalances(client){
  const data=await client.request({method:'eth_call',params:[{to,data:readData},'latest']})
  const [USDC,WETH]=decodeFunctionResult({abi,functionName,data})
  return {USDC,WETH}
}
export function callFor(plan,a){
  const args=[a.token==='USDC'?0:1,units(a.amount,a.token)]
  if(a.kind==='swap')args.push(units(a.output,other(a.token)),timestamp(plan,a),BigInt(Date.parse(a.expiry+'Z')/1000))
  return encodeFunctionData({abi,functionName:({swap:'convert',payment:'pay',income:'receiveFunds'})[a.kind],args})
}
export async function execute(client,data){
  const result=await client.tevmCall({from,to,data,gas:500000n,addToBlockchain:'always',throwOnFail:false})
  check(result.txHash,'No mined hash returned by Tevm.')
  const {status,transactionHash,gasUsed,blockNumber,logs}=await client.getTransactionReceipt({hash:result.txHash})
  const after=await readBalances(client)
  const record={after,data,decoded:decodeFunctionData({abi,data}),status,transactionHash,blockNumber,gasUsed}
  if(status==='reverted'){
    const error=decodeErrorResult({abi,data:result.rawData})
    check(logs.length===0,'Reverted event persisted.')
    return {...record,reason:error.errorName,reasonArgs:error.args,rawError:result.rawData}
  }
  check(status==='success'&&logs.length===1,'Unexpected Pocket receipt.')
  const {args}=decodeEventLog({abi,...logs[0]})
  check(same(after,{USDC:args.usdc,WETH:args.weth}),'Balance differs from the mined event.')
  return {...record,event:args}
}
export async function prepare(plan){
  const client=createMemoryClient()
  await client.tevmSetAccount({address:to,deployedBytecode})
  await client.tevmSetAccount({address:from,balance:10n**22n})
  const opening=await execute(client,encodeFunctionData({abi,functionName:'seed',args:[units(plan.opening.USDC,'USDC'),units(plan.opening.WETH,'WETH')]}))
  check(opening.status==='success','Could not seed pocket.')
  return {client,opening}
}
export async function replay(input){
  const plan=validate(structuredClone(input))
  const schedule=expand(plan)
  const {client,opening}=await prepare(plan)
  const days=[]
  let before=opening.after
  for(let i=0;i<limits.days;i++){
    const day={date:isoDay(plan,i),opening:before,receipts:[]}
    for(const action of schedule.filter(a=>a.day===i)){
      const result=await execute(client,callFor(plan,action))
      if(result.status==='reverted')check(same(result.after,before),'Revert changed balances.')
      day.receipts.push({action,before,...result})
      before=result.after
    }
    day.balances=await readBalances(client)
    check(same(day.balances,before),'Calendar balance differs from the closing read.')
    days.push(day)
  }
  return {days,opening}
}
