import {assets,other,isoDay} from './model.mjs'
import {ic,esc,iconButton,btn,shortDate,names} from './view.mjs'
const dialog=document.querySelector('#modal')
export const close=()=>dialog.close()
export const submit=(label)=>`<div class="footer">${btn('close','Cancel','secondary')}<button type="submit" class="primary">${label}</button></div>`
export function show(title,content,handler){
  dialog.innerHTML=`<form><div class="between"><h2 id="modal-title">${title}</h2>${iconButton('close','X','Close dialog')}</div>
    ${content}<div class="form-error" role="alert"></div></form>`
  dialog.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    try{ await handler?.(Object.fromEntries(new FormData(e.target))) }
    catch(error){dialog.querySelector('.form-error').textContent=error.message}
  }
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  dialog.querySelector('[autofocus]')?.focus()
}
export const confirmChange=(title,body,label,run)=>show(title,'<p>'+body+'</p>'+submit(label),run)
function options(values,value){
  return Object.entries(values).map(([id,text])=>`<option value="${id}" ${String(value)===id?'selected':''}>${text}</option>`).join('')
}
export function editor(s,id,save){
  const old=s.draft.actions.find(a=>a.id===id)
  const a=old||s.original.actions.find(a=>a.id===id)||{kind:'payment',label:'',token:s.asset,time:'10:00',day:s.day,repeat:'once'}
  const when=Array.from({length:14},(_,i)=>shortDate(s.original,i))
  show((old?'Edit':'Add')+' action',`
    <p>Changes go to <b>What if</b>. The original stays intact.${old&&old.repeat!=='once'?' Editing affects the entire series.':''}</p>
    <div class="kinds">${Object.entries(names).map(([k,v])=>`<label><input type="radio" name="kind" value="${k}" ${a.kind===k?'checked':''}><span>${v}</span></label>`).join('')}</div>
    <label>Action name<input name="label" maxlength="52" placeholder="e.g. Apartment rent" value="${esc(a.label)}" required autofocus></label>
    <div class="fields"><label>Amount<input name="amount" inputmode="decimal" placeholder="0.00" value="${a.amount||''}" required></label>
    <label>Token<select name="token">${options({USDC:'USDC',WETH:'WETH'},a.token)}</select></label></div>
    <div class="fields"><label>Date<select name="day">${options(when,a.day)}</select></label><label>Time (UTC)<input type="time" name="time" value="${a.time}" required></label></div>
    <div id="quote"><label>Receive (<span id="out-token"></span>)<input type="text" inputmode="decimal" name="output" value="${a.output||''}" placeholder="Exact quoted output"></label>
    <label>Quote expires (UTC)<input type="datetime-local" name="expiry" value="${a.expiry||isoDay(s.draft,13)+'T23:59'}"></label></div>
    <label>Repeat<select name="repeat">${options({once:'Once',daily:'Daily until '+when[13],weekly:'Weekly until '+when[13]},a.repeat)}</select></label>
    <p class="fine">Equal times run in creation order. Use synthetic data only.</p>
    ${old?btn('delete:'+id,ic('Trash2',16)+(old.repeat==='once'?'Delete action':'Delete series'),'inline red'):''}
    ${submit(old?'Save changes':'Add to what if')}`,f=>{
      const next={id:id||crypto.randomUUID(),kind:f.kind,day:Number(f.day),time:f.time,repeat:f.repeat,token:f.token,label:f.label.trim(),amount:f.amount.trim()}
      if(next.kind==='swap')Object.assign(next,{output:f.output.trim(),expiry:f.expiry})
      save(next)
    })
  const form=dialog.querySelector('form')
  function update(){
    const swap=form.elements.kind.value==='swap'
    dialog.querySelector('#quote').hidden=!swap
    for(const name of ['output','expiry'])form.elements[name].required=swap
    dialog.querySelector('#out-token').textContent=other(form.elements.token.value)
  }
  form.addEventListener('change',update)
  update()
}
export function settings(s){
  const item=(cmd,icon,title,desc)=>btn(cmd,ic(icon,20)+'<span><b>'+title+'</b><small>'+desc+'</small></span>'+ic('ChevronRight',16),'option')
  show('Plan settings',`<p>${shortDate(s.original,0)} – ${shortDate(s.original,13)} · UTC</p>
  ${item('balance','Wallet','Opening balances','Edit the starting assets in What if')}
  ${item('info','Info','Simulation assumptions','Time, fees, assets and execution')}
  ${item('reset','RotateCcw','Reset what if','Copy the original schedule back')}
  ${item('promote','Copy','Use what if as original','Replace the baseline with this version')}
  ${item('blank','CalendarPlus','Start empty','Choose a new Monday and balances')}
  ${item('sample','BookOpen','Load sample','Return to the freelance scenario')}
  ${item('import','FileUp','Import a backup','Open a local JSON file up to 64 KiB')}
  ${item('local','HardDrive','Local data','Storage details and cleanup')}`)
}
export const balances=(s,blank,save)=>show(blank?'Start empty':'Opening balances',`<p>${blank?'This replaces both futures. Export first to keep a backup.':'Update the first Monday in What if. Your original stays intact.'}</p>
  ${blank?'<label>First Monday (UTC)<input type="date" name="start" min="2000-01-03" max="2099-12-28" step="7" required value="'+s.original.start+'"></label>':''}
  ${assets.map(t=>'<label>'+t+'<input name="'+t+'" inputmode="decimal" required value="'+(blank?'0':s.draft.opening[t])+'"></label>').join('')}
  ${submit(blank?'Replace both futures':'Save balances')}`,f=>save({USDC:f.USDC,WETH:f.WETH},f.start))
export function assumptions(){
  show('Simulation assumptions',`<h3>Calendar</h3><p>Two Monday–Sunday weeks in UTC. Equal times follow creation order. Repeats end with this window. The schedule supplies Unix seconds to the contract for quote checks. Local block timestamps are independent.</p>
    <h3>Tokens and fees</h3><p>Synthetic USDC (6 decimals) and WETH (18). A separate test account pays gas, so no fee leaves either balance. Quotes specify a fixed output without slippage. Expiry is inclusive.</p>
    <h3>Local execution</h3><p>Each future runs on a new Tevm client. A test contract holds both balances. Every action is mined, including failures. The chart connects daily closing reads. A failed action moves nothing and is never retried automatically.</p>
    <p>Use fictional inputs only. No wallet, funds or live prices.</p>${btn('close','Got it','primary')}`)
}
