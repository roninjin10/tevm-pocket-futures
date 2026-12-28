import { CalendarDays, ArrowLeftRight, Layers3, GitCompareArrows, ArrowUpRight, ArrowDownLeft, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, CloudCheck, Settings2, Settings, Download, Plus, CircleCheck, Check, Repeat2, House, ArrowUp, ArrowDown, CircleAlert, CircleHelp, Info, ReceiptText, GitBranch, Pencil, Trash2, X, Clock, Wallet, Undo2, Copy, ShieldCheck, RotateCcw, FileUp, LockKeyhole, CalendarPlus, Split, CornerDownRight, ArrowRightLeft, BookOpen, LaptopMinimalCheck, HardDrive, Ellipsis, CircleDashed } from 'lucide'
import {amount,units,assets,other,isoDay,decimal} from './model.mjs'
const icons={CalendarDays,ArrowLeftRight,Layers3,GitCompareArrows,ArrowUpRight,ArrowDownLeft,ArrowRight,ChevronDown,ChevronLeft,ChevronRight,CloudCheck,Settings2,Settings,Download,Plus,CircleCheck,Check,Repeat2,House,ArrowUp,ArrowDown,CircleAlert,CircleHelp,Info,ReceiptText,GitBranch,Pencil,Trash2,X,Clock,Wallet,Undo2,Copy,ShieldCheck,RotateCcw,FileUp,LockKeyhole,CalendarPlus,Split,CornerDownRight,ArrowRightLeft,BookOpen,LaptopMinimalCheck,HardDrive,Ellipsis,CircleDashed}
export const ic=(name,size=18)=>`<svg width="${size}" height="${size}" class="icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round">${icons[name].map(([tag,props])=>`<${tag} ${Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')}/>`).join('')}</svg>`
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const btn=(cmd,label,cls='',attrs='')=>`<button type="button" data-cmd="${cmd}" class="${cls}" ${attrs}>${label}</button>`
export const iconButton=(cmd,name,label,cls='plain',attrs='')=>btn(cmd,ic(name,19),cls,`aria-label="${esc(label)}" title="${esc(label)}" ${attrs}`)
export const date=(p,i,style={weekday:'long',month:'long',day:'numeric'})=>new Date(isoDay(p,i)).toLocaleDateString('en-US',{...style,timeZone:'UTC'})
export const shortDate=(p,i)=>date(p,i,{weekday:'short',month:'short',day:'numeric'})
export const weekday=(p,i)=>date(p,i,{weekday:'long'})
export const timeLabel=s=>(+s.slice(0,2)%12||12)+s.slice(2)+(+s.slice(0,2)<12?' AM':' PM')
export const tokens=t=>t==='USDC'?'<span class="coin usd" aria-hidden="true">$</span>':'<span class="coin eth" aria-hidden="true"><svg width="14" height="18" viewBox="0 0 20 28" fill="white"><path d="M10 1 2 14l8 5 8-5ZM2 16l8 11 8-11-8 5Z"/></svg></span>'
export const fail=r=>r.status==='reverted'
export const reason=r=>r.reason==='QuoteExpired'?'Quote expired before this swap. Set a later expiry or move the swap earlier.':`Short by ${amount(r.reasonArgs[1]-r.reasonArgs[0],r.action.token)} ${r.action.token}. Only ${amount(r.reasonArgs[0],r.action.token)} available.`
export const badge=r=>fail(r)?`<span class="status error">${ic('CircleAlert',14)} Reverted</span>`:`<span class="status">${ic('Check',15)} Cleared</span>`
export const delta=a=>`${a.kind==='income'?'+':'−'}${amount(units(a.amount,a.token),a.token)} <small>${a.token}</small>`
export const names={income:'Income',payment:'Payment',swap:'Swap'}
export const futures={original:'Original',draft:'What if'}
export function header(view,saved){
  return `<header><div class="wrap bar">
    <a class="brand" href="#planner"><img src="mark.svg" width="37" height="37" alt="">Pocket Futures</a>
    <nav aria-label="Main">${[['planner','Planner','CalendarDays'],['compare','Compare','GitCompareArrows'],['ledger','Ledger','Layers3']].map(([id,title,icon])=>`<a href="#${id}" ${view===id?'aria-current="page"':''}>${ic(icon)}${title}</a>`).join('')}</nav>
    <div class="tools">${btn('local',ic(saved?'LaptopMinimalCheck':'CircleAlert',17)+'<span>'+(saved?'Saved locally':'Unsaved')+'</span>','local '+(saved?'':'warn'),'aria-label="Local save details"')}
    ${btn('export',ic('Download',17)+'<span>Export</span>','secondary export','aria-label="Export"')}
    ${iconButton('settings','Settings','Plan settings')}</div></div></header>`
}
export const futureTabs=state=>`<div class="switch" role="group" aria-label="Future">${Object.entries(futures).map(([k,v])=>btn('future:'+k,ic(k==='original'?'CircleCheck':'GitBranch',16)+v,'','aria-pressed="'+(state.active===k)+'"')).join('')}</div>`
export function heading(s,view){
  const i=s.day<7?0:7,p=s.original
  const period=date(p,i,{month:'long',day:'numeric'})+' – '+(isoDay(p,i).slice(0,7)===isoDay(p,i+6).slice(0,7)?date(p,i+6,{day:'numeric'}):date(p,i+6,{month:'long',day:'numeric'}))+', '+isoDay(p,i+6).slice(0,4)
  return `<div class="titlebar"><div class="row headline"><h1>${view==='planner'?period:view==='compare'?'Compare futures':'Asset ledger'}</h1>
    ${view==='planner'?`<div class="arrows">${iconButton('prev','ChevronLeft','Previous week','circle',i?'':'disabled')}${iconButton('next','ChevronRight','Next week','circle',i?'disabled':'')}</div>`:''}</div>
    <div class="row heading-tools">${view==='compare'?btn('reset',ic('RotateCcw',16)+'Reset what if','secondary'):futureTabs(s)}${btn('add',ic('Plus',20)+'Add action','primary')}</div></div>`
}
function lineChart(week,t,index){
  const points=week.map(d=>d.balances[t])
  const initial=week[0].opening[t], all=[initial,...points], low=all.reduce((a,b)=>b<a?b:a), high=all.reduce((a,b)=>b>a?b:a)
  const y=v=>high===low?56:90-Number((v-low)*68n/(high-low))
  const xx=i=>50+100*i
  let last=y(initial),prev=0
  let d='M0 '+last
  points.forEach((n,i)=>{
    const x=xx(i),v=y(n),w=(x-prev)*.48
    d+=' C'+(prev+w)+' '+last+' '+(x-w)+' '+v+' '+x+' '+v
    last=v;prev=x
  })
  d+=' L700 '+last
  return `<div class="graph" aria-hidden="true"><svg class="plot" preserveAspectRatio="none" viewBox="0 0 700 130">
  <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#42b193" stop-opacity=".43"/><stop offset="1" stop-color="#83cdb0" stop-opacity=".09"/></linearGradient></defs>
  <path d="${d} L700 130 H0Z" fill="url(#area)"/>
  <path d="${d}" fill="none" stroke="#09735f" stroke-width="3.2" vector-effect="non-scaling-stroke"/>
  </svg>${points.map((v,i)=>`<div class="guide ${i===index?'focus':''}" style="left:${xx(i)/7}%;top:${y(v)/1.3}%"><i></i></div>`).join('')}</div>`
}
export function days(s,data,compare=false){
  const start=s.day<7?0:7, p=s.original
  return `<div class="days" role="group" aria-label="Days of the week">${data.days.slice(start,start+7).map((d,i)=>{
    const chosen=i+start===s.day
    const label=date(p,i+start)+', '+d.receipts.length+' actions, closing '+amount(d.balances[s.asset],s.asset)+' '+s.asset
    const dots=d.receipts.slice(0,4)
    if(d.receipts.some(fail)&&!dots.some(fail))dots[3]=d.receipts.find(fail)
    return btn('day:'+(start+i),`<span class="day-label"><span>${date(p,start+i,{weekday:'short'})}</span> <b>${date(p,start+i,{day:'numeric'})}</b></span><span class="dots">${dots.map(r=>'<i class="'+(fail(r)?'bad':r.action.kind)+'"></i>').join('')}</span>`,'day','aria-pressed="'+chosen+'" title="'+label+'" aria-label="'+label+'"')
  }).join('')}</div>`
}
export function calendar(s,data){
  const t=s.asset, i=s.day, start=i<7?0:7, week=data.days.slice(start,start+7)
  const value=data.days[i].balances[t], change=value-week[0].opening[t]
  const num=amount(value,t)
  return `<section class="calendar"><div class="scene"><img src="hills.svg" class="landscape" alt="">
    <div class="total"><div class="muted row">${weekday(s.original,i)} closing balance ${iconButton('info','Info','Simulation assumptions')}</div>
    <div class="row big"><strong class="${num.length>12?'long':''}">${num}</strong><label class="asset">${tokens(t)}${t}${ic('ChevronDown',15)}<select aria-label="Chart token" id="token">${assets.map(a=>'<option '+(a===t?'selected':'')+'>'+a+'</option>').join('')}</select></label></div>
    <span class="change ${change<0n?'minus':''}">${ic(change<0n?'ArrowDown':'ArrowUp',15)}${amount(change<0n?-change:change,t)}</span> <span class="since">since Monday open</span></div>
    ${lineChart(week,t,i-start)}
    <div class="chart-hits">${week.map((d,k)=>`<button tabindex="-1" aria-hidden="true" data-cmd="day:${k+start}"><span>${amount(d.balances[t],t)} ${t}</span></button>`).join('')}</div>
    </div>${days(s,data)}</section>`
}
export const actionIcon=a=>`<span class="tile ${a.repeat==="once"?a.kind:"repeat"}">${ic(a.kind==='income'?'ArrowDownLeft':a.kind==='swap'?'ArrowLeftRight':a.repeat!=='once'?'Repeat2':/rent|home|mortgage/i.test(a.label)?'House':'ArrowUpRight',22)}</span>`
export function ledgerGrid(day){
  return `<div class="balancegrid"><span>Asset</span><span>Before</span><span>After</span>${assets.map(t=>`<b>${tokens(t)}${t}</b><span>${amount(day.opening[t],t)}</span><strong>${amount(day.balances[t],t)}</strong>`).join('')}</div>`
}
export function receipt(r){
  const a=r.action
  return `<div class="receipt">${fail(r)?`<p class="failure">${reason(r)} No tokens moved.</p>`:`<p>${a.kind==='income'?'Received':a.kind==='payment'?'Paid':'Converted'} <b>${a.amount} ${a.token}</b>${a.kind==='swap'?' to <b>'+a.output+' '+other(a.token)+'</b>':''}.</p>`}
    ${ledgerGrid({opening:r.before,balances:r.after})}
    <details class="abi"><summary>Decoded call &amp; receipt</summary><div>
    <b>Schedule inputs</b><p>${a.time} UTC · ${a.repeat} · fees sponsored${a.kind==='swap'?'<br>Fixed quote expires '+a.expiry.replace('T',' ')+' UTC':''}</p>
    <b>Pocket contract · ABI</b><code>${r.decoded.functionName}(${r.decoded.args.join(', ')})</code>
    <p>First argument is asset ID (0 USDC, 1 WETH). Amounts are base units.${a.kind==='swap'?' Then output, schedule and expiry in Unix seconds.':''}</p>
    <b>Tevm receipt</b><p>Block ${r.blockNumber} · ${r.gasUsed} gas used · ${r.status}</p>
    ${fail(r)?'<code>'+r.reason+'('+r.reasonArgs.join(', ')+')</code>':'<code>Changed('+r.event.usdc+', '+r.event.weth+')</code>'}
    <b>Transaction hash</b><code>${r.transactionHash}</code><b>Calldata</b><code>${r.data}</code>
    </div></details></div>`
}
export function row(r,key,opened,edit=true){
  const a=r.action
  return `<article class="action ${fail(r)?'failed':''}">
    <div class="actiontop">${btn('receipt:'+key,`${actionIcon(a)}<span class="description"><strong>${esc(a.label)}</strong><span>${timeLabel(a.time)} <i>·</i> ${a.repeat==='once'?names[a.kind]:a.repeat==='weekly'?'Weekly':'Daily'}${a.repeat!=='once'?ic('Repeat2',13):''}</span></span>
    <span class="action-amt ${a.kind}">${delta(a)}${a.kind==='swap'?'<small>+'+a.output+' '+other(a.token)+'</small>':''}</span>${badge(r)}${ic('ChevronDown')}`,'open','aria-expanded="'+opened+'"')}
    ${edit?iconButton('edit:'+a.id,'Pencil','Edit '+a.label,'edit'):''}</div>${opened?receipt(r):''}</article>`
}
export const empty=()=>`<div class="empty">${ic('CalendarPlus',28)}<h3>No actions scheduled</h3><p>Add an action to see how your balances change.</p>${btn('add','Add an action','secondary')}</div>`
export function planner(s,results,opened){
  const data=results[s.active],day=data.days[s.day]
  const changed=JSON.stringify(s.original)!==JSON.stringify(s.draft)
  const invoice=s.draft.actions.find(a=>a.id==='invoice'&&a.kind==='income'&&a.day===4&&a.repeat==='once')
  const firstBad=data.days.findIndex(d=>d.receipts.some(fail))
  const bad=day.receipts.find(fail)
  const prompt=invoice?'What if your invoice is late?':changed?'What changed?':'Try a different future'
  const note=invoice?'Move '+esc(invoice.label)+' to Monday and check if Friday’s payments still clear.':changed?'Compare your edited plan with the original, day by day.':'Add an action or edit an existing one. Your original stays intact.'
  const n=day.receipts.length
  return `${calendar(s,data)}
  <div class="columns"><section class="schedule">
    <div class="sectiontop"><h2>${date(s.original,s.day)}</h2><span class="count">${n} action${n===1?'':'s'}</span></div>
    <div class="list">${day.receipts.map((r,i)=>row(r,s.active+'-'+i,opened===s.active+'-'+i)).join('')||empty()}</div>
    ${n?btn('add',ic('Plus',17)+'Add action','inline add-inline'):''}
    </section><aside>
    ${firstBad!==-1?`<div class="tip danger"><div class="row"><span class="tip-icon">${ic('CircleAlert',19)}</span><h3>${esc((bad||data.days[firstBad].receipts.find(fail)).action.label)} reverted</h3></div><p>${reason(bad||data.days[firstBad].receipts.find(fail))}</p>${btn('compare:'+(bad?s.day:firstBad),'Compare this day '+ic('ArrowRight',16),'inline')}</div>`:''}
    ${firstBad===-1||invoice?`<div class="tip"><div class="row"><span class="tip-icon">${ic('GitBranch',19)}</span><h3>${prompt}</h3></div><p>${note}</p>${btn(invoice?'late':changed?'compare:'+s.day:'future:draft', (invoice?'Move to Monday':changed?'Compare futures':'Open what if')+ic('ArrowRight',17),'inline')}</div>`:''}
    <div class="summary"><div class="between"><h3>Day summary</h3>${btn('ledger','View ledger '+ic('ArrowUpRight',15),'inline')}</div>${ledgerGrid(day)}</div>
    </aside></div>`
}
export function compare(s,results,opened){
  const i=s.day,p=s.original,L=results.original.days[i],R=results.draft.days[i]
  const moved=L.receipts.filter(l=>!R.receipts.some(r=>r.action.id===l.action.id))
  const additions=R.receipts.filter(r=>!L.receipts.some(l=>r.action.id===l.action.id))
  const changes=R.receipts.filter(r=>L.receipts.some(l=>r.action.id===l.action.id&&JSON.stringify(l.action)!==JSON.stringify(r.action)))
  const bad=R.receipts.filter(fail)
  const newBad=bad.filter(r=>!L.receipts.some(l=>l.action.id===r.action.id&&fail(l)))
  // A rescheduled deposit may clear on its new date while an earlier payment now fails.
  const lostDay=results.draft.days.findIndex((day,k)=>day.receipts.some(r=>fail(r)&&
    !results.original.days[k].receipts.some(l=>l.action.id===r.action.id&&fail(l))))
  const diff=(t)=>R.balances[t]-L.balances[t]
  const title=newBad.length?esc(newBad[0].action.label)+' no longer clears':bad.length?'Payment issue':(moved.length||additions.length||changes.length||assets.some(t=>diff(t)))?'Your day changed':'Same closing balances'
  const notes=[...moved.map(l=>{
    const a=s.draft.actions.find(z=>z.id===l.action.id)
    return esc(l.action.label)+(a?' moved to '+shortDate(p,a.day):' was removed')+'.'
  }),...additions.map(r=>esc(r.action.label)+' added.'),...changes.map(r=>esc(r.action.label)+' updated.'),...bad.map(r=>esc(r.action.label)+' — '+reason(r))]
  const changesByDay=results.draft.days.map((day,k)=>JSON.stringify([day.receipts.map(r=>[r.action,r.status]),String(day.balances.USDC),String(day.balances.WETH)])!==JSON.stringify([results.original.days[k].receipts.map(r=>[r.action,r.status]),String(results.original.days[k].balances.USDC),String(results.original.days[k].balances.WETH)])?k:-1).filter(k=>k!==-1)
  return `<section class="compare-days"><div class="between"><h2>${date(p,i)}</h2>${btn(i<7?'next':'prev',(i<7?'Next week':'Previous week')+ic(i<7?'ChevronRight':'ChevronLeft',16),'inline')}</div>${days(s,results.draft,true)}</section>
    <section class="tip diff ${bad.length?'danger':''}"><h2>${title}</h2><p>${notes.join(' ')||(!changesByDay.length?'The two schedules match. Edit an action to explore another outcome.':'Compare both closing balances below.')}</p>
    <div class="row">${assets.map(t=>`<b>${diff(t)>0n?'+':''}${amount(diff(t),t)} ${t}</b>`).join('')} <span>change at close</span></div>
    ${lostDay>=0&&lostDay!==i?btn('day:'+lostDay,'Review first new failure · '+shortDate(p,lostDay),'inline') : ''}
    ${changesByDay.length?`<div class="changed">Changed dates ${changesByDay.map(k=>btn('day:'+k,shortDate(p,k),'inline')).join('')}</div>`:''}
    </section><div class="pairs">${['original','draft'].map(k=>{
      const day=results[k].days[i]
      return `<section><div class="between"><h2>${futures[k]}</h2>${btn('open:'+k,'Open in planner '+ic('ArrowUpRight',16),'inline')}</div>
      <div class="summary">${ledgerGrid(day)}</div><div class="list compact">${day.receipts.map((r,j)=>row(r,k+'-'+j,opened===k+'-'+j,k==='draft')).join('')||'<p>No actions scheduled.</p>'}</div></section>`
    }).join('')}</div>`
}
export function ledger(s,data,opened){
  return `<section class="ledger"><div class="between"><h2>${futures[s.active]} · 14 days</h2>${btn('balance','Opening balances '+ic('Pencil',15),'inline')}</div>
    <p>Closing balances from Tevm. Expand a day to see each movement.</p>
    <div class="book"><div class="ledgerline topline"><span>Date</span>${assets.map(t=>'<b>'+tokens(t)+t+'</b>').join('')}<span></span></div>
    <div class="ledgerline seed"><span>Opening</span>${assets.map(t=>'<span>'+amount(data.opening.after[t],t)+'</span>').join('')}</div>
    ${data.days.map((day,i)=>`<details ${s.day===i?'open':''}><summary class="ledgerline"><span>${shortDate(s.original,i)} ${day.receipts.some(fail)?ic('CircleAlert',15):''}</span>${assets.map(t=>'<strong>'+amount(day.balances[t],t)+'</strong>').join('')}${ic('ChevronDown',16)}</summary>
    <div class="list">${day.receipts.map((r,j)=>row(r,i+'-'+j,opened===i+'-'+j)).join('')||'<p>No actions. Both balances carried over.</p>'}${btn('plan:'+i,'Open this day '+ic('ArrowUpRight',16),'inline')}</div></details>`).join('')}</div></section>`
}
