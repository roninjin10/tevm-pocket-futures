// Decimal strings are the only accepted representation of stored amounts.
export const decimals = {USDC:6, WETH:18}
export const assets = Object.keys(decimals)
export const other = t => t==='USDC'?'WETH':'USDC'
export const limits = {bytes:65536,actions:32,occurrences:64,days:14,time:45000}
export function check(ok,message) { if (!ok) throw new Error(message) }
export function units(value, token){
  const places=decimals[token]
  check(assets.includes(token) && typeof value==='string' && new RegExp('^(0|[1-9][0-9]{0,8})(\\.[0-9]{1,'+places+'})?$').test(value),
    'Use a non-negative '+token+' amount with up to 9 whole digits and '+places+' decimals.')
  const [n,f='']=value.split('.')
  return BigInt(n+f.padEnd(places,'0'))
}
export function decimal(n,token,min=0){
  const places=decimals[token], raw=(n<0n?-n:n).toString().padStart(places+1,'0')
  const f=raw.slice(-places).replace(/0+$/,'').padEnd(min,'0')
  return (n<0n?'-':'')+raw.slice(0,-places)+(f?'.'+f:'')
}
export function amount(n,token='USDC',min=2){
  const [whole,f]=decimal(n,token,min).split('.')
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(f?'.'+f:'')
}
export function sample(){
  return { start:'2027-06-14', opening:{USDC:'1000',WETH:'0.35'}, actions:[
    {id:'deposit',label:'Project deposit',kind:'income',day:0,time:'11:00',token:'USDC',amount:'380',repeat:'once'},
    {id:'hosting',label:'Hosting plan',kind:'payment',day:1,time:'08:00',token:'USDC',amount:'30',repeat:'weekly'},
    {id:'swap',label:'Token conversion',kind:'swap',day:2,time:'14:00',token:'USDC',amount:'500',output:'0.2',expiry:'2027-06-16T15:00',repeat:'once'},
    {id:'invoice',label:'Design invoice',kind:'income',day:4,time:'09:00',token:'USDC',amount:'1800',repeat:'once'},
    {id:'rent',label:'Apartment rent',kind:'payment',day:4,time:'12:00',token:'USDC',amount:'1400',repeat:'once'},
    {id:'studio',label:'Studio subscription',kind:'payment',day:4,time:'16:00',token:'WETH',amount:'0.008',repeat:'weekly'}
  ]}
}
export function shiftInvoice(plan){
  return {...plan,actions:plan.actions.map(a=>a.id==='invoice'?{...a,day:7}:a)}
}
export function newState(plan=sample()){
  return {version:2,original:structuredClone(plan),draft:structuredClone(plan),active:'original',day:4,asset:'USDC'}
}
export const isoDay = (plan,i)=>new Date(Date.parse(plan.start+'T00:00Z')+i*86400000).toISOString().slice(0,10)
export const timestamp = (plan,a)=>BigInt(Date.parse(isoDay(plan,a.day)+'T'+a.time+'Z')/1000)
export function expand(plan){
  const list=[]
  for (const a of plan.actions){
    for(let day=a.day;day<limits.days;day+=({once:14,daily:1,weekly:7})[a.repeat]){
      list.push({...a,day})
      check(list.length<=limits.occurrences,'Reduce repeats to fit 64 executions per future.')
    }
  }
  return list.sort((a,b)=>a.day-b.day || a.time.localeCompare(b.time))
}
const validDate = s => typeof s==='string' && /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && isoDay({start:s},0)===s
const time = s=>typeof s==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
const validDay=d=>Number.isInteger(d)&&d>=0&&d<limits.days
function keys(obj,names){
  check(obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).every(k=>names.includes(k)), 'Unexpected data in plan. Use a Pocket Futures backup.')
}
export function validate(plan){
  keys(plan,['start','opening','actions'])
  check(validDate(plan.start) && new Date(plan.start).getUTCDay()===1,'Choose a Monday in 2000–2099.')
  keys(plan.opening,assets)
  for(const t of assets)units(plan.opening[t],t)
  check(Array.isArray(plan.actions)&&plan.actions.length<=limits.actions,'Use at most 32 actions per future.')
  const ids=new Set()
  for(const a of plan.actions){
    const swap=a?.kind==='swap'
    keys(a,['id','label','kind','day','time','token','amount','repeat',...(swap?['expiry','output']:[])])
    check(typeof a.id==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(a.id)&&!ids.has(a.id),'Each action needs a unique ID.')
    ids.add(a.id)
    check(typeof a.label==='string'&&a.label.trim()&&a.label.length<=52&&!/[\u0000-\u001f\u202a-\u202e]/.test(a.label),'Give each action a name of 1–52 characters.')
    check(['income','payment','swap'].includes(a.kind)&&['once','weekly','daily'].includes(a.repeat),'Unknown action or repeat interval.')
    check(validDay(a.day)&&time(a.time),'Select a date and time within the two weeks.')
    check(units(a.amount,a.token)>0n,'Enter an amount above zero.')
    if(swap){
      check(units(a.output,other(a.token))>0n,'Enter a quote above zero.')
      check(typeof a.expiry==='string'&&a.expiry.length===16&&a.expiry[10]==='T'&&validDate(a.expiry.slice(0,10))&&time(a.expiry.slice(11)), 'Choose a valid quote expiry in UTC.')
    }
  }
  expand(plan)
  return plan
}
export function validateState(s){
  keys(s,['version','original','draft','active','day','asset'])
  check(s.version===2,'Unsupported backup version.')
  validate(s.original); validate(s.draft)
  check(s.original.start===s.draft.start && validDay(s.day)&&assets.includes(s.asset)&&['original','draft'].includes(s.active),'Invalid calendar settings.')
  return s
}
export function restore(raw){
  check(typeof raw==='string'&&new TextEncoder().encode(raw).length<=limits.bytes,'Backup exceeds 64 KiB.')
  let s
  try{s=JSON.parse(raw)}catch{throw Error('Unreadable JSON. Choose a Pocket Futures backup.')}
  if(s?.version===1) {
    keys(s,['version','plan'])
    s=newState(validate(s.plan))
  }
  return validateState(s)
}
export function backup(state,redact=true){
  const s=structuredClone(validateState(state))
  if(redact){
    const ids=new Map()
    for(const plan of [s.original,s.draft])for(const a of plan.actions){
      if(!ids.has(a.id))ids.set(a.id,ids.size+1)
      a.label='Action '+ids.get(a.id)
      a.id='item'+ids.get(a.id)
    }
  }
  return JSON.stringify(s,null,2)
}
