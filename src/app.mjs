import './guide.mjs'
import {restore,validateState,newState,shiftInvoice,backup,limits,check} from './model.mjs'
import {header,heading,planner,ledger,compare,ic,btn,esc} from './view.mjs'
import {show,close,submit,confirmChange,settings,assumptions,editor,balances} from './dialogs.mjs'
const $=q=>document.querySelector(q)
const app=$('#app'),key='pocket-futures',modal=$('#modal')
let state=newState(),results,opened='',saved=false,toastTimer,worker,timeout,undo,broken,storageEnabled=true
const view=()=>['compare','ledger'].includes(location.hash.slice(1))?location.hash.slice(1):'planner'
function notify(message){
  clearTimeout(toastTimer)
  $('#toast').textContent=message
  toastTimer=setTimeout(()=>$('#toast').textContent='',3200)
}
function persist(){
  if(!storageEnabled||broken)return
  try{localStorage.setItem(key,JSON.stringify(state));saved=true}
  catch{saved=false;notify('Local save unavailable. Export a backup to keep this plan.')}
}
function focusCmd(cmd){
  if(cmd)Array.from(app.querySelectorAll('button:not([aria-hidden=true])')).find(b=>b.dataset.cmd===cmd)?.focus({preventScroll:true})
}
function render(focus){
  if(!results)return
  const v=view(), data=results[state.active]
  const content=v==='planner'?planner(state,results,opened):v==='compare'?compare(state,results,opened):ledger(state,data,opened)
  app.innerHTML=header(v,saved)+`<main class="wrap">${heading(state,v)}${content}
  <footer>${btn('info',ic('ShieldCheck',16)+'Local Tevm simulation · No real funds','inline')}
    <div class="row">${undo?btn('undo',ic('Undo2',15)+'Undo last edit','inline'):''}${btn('sample','Load sample','inline')}</div></footer></main>`
  document.title='Pocket Futures · '+v[0].toUpperCase()+v.slice(1)
  focusCmd(focus)
}
function go(v,focus){
  if(view()!==v){history.pushState(null,'','#'+v);window.scrollTo(0,0)}
  opened='';render(focus)
}
function stop(){
  clearTimeout(timeout);worker?.terminate();worker=null
  app.inert=false;app.removeAttribute('aria-busy');$('#busy')?.remove()
}
function run(next,target=view(),message='',options={}){
  validateState(next);close();stop()
  const prev=state
  if(!results)app.innerHTML=header('planner',false)+`<main class="wrap">${heading(next,'planner')}<section class="calendar"><div class="scene loading"><img src="hills.svg" class="landscape" alt=""><div class="total"><h2>Simulating both futures…</h2><p>Reading 14 daily balances on each local client.</p></div></div></section></main>`
  app.inert=true;app.setAttribute('aria-busy','true')
  const busy=document.createElement('div')
  busy.id='busy'
  busy.innerHTML=`<span class="spinner"></span><span role="status">Running locally in Tevm…</span>${results?btn('cancel','Cancel','inline'):''}`
  document.body.append(busy)
  function fail(error){
    stop()
    if(!results)app.inert=true
    show('Simulation interrupted',`<p role="alert">${esc(error)} No results were saved.</p><div class="row">${btn('retry','Retry','primary')}${results?btn('close','Keep last plan','secondary'):btn('recover','Try sample','secondary')}</div>`)
    $('[data-cmd=retry]').onclick=()=>run(next,target,message,options)
    if(!results){modal.oncancel=e=>e.preventDefault();modal.querySelector('[data-cmd=close]').remove()}
  }
  try{
    const reuse=results&&JSON.stringify(next.original)===JSON.stringify(state.original)
    worker=new Worker('worker.js',{type:'module'})
    timeout=setTimeout(()=>fail('The 45-second execution limit was reached.'),limits.time)
    worker.onerror=e=>{console.error(e.message);fail('The local simulation worker stopped.')}
    worker.onmessage=({data})=>{
      if(data.error){fail(data.error);return}
      stop();modal.oncancel=null
      if(results&&!options.skipUndo)undo=prev
      if(options.skipUndo)undo=null
      results={original:reuse?results.original:data.original,draft:data.draft};state=next
      if(options.replace){broken=null;storageEnabled=true}
      persist();go(target)
      if(message)notify(message)
      if(broken)recovery()
    }
    worker.postMessage({original:reuse?null:next.original,draft:next.draft})
  }catch{fail('Could not start the browser worker.')}
}
function updateDraft(edit,message,target='planner',day=state.day){
  const next=structuredClone(state)
  edit(next.draft);next.active='draft';next.day=day
  run(next,target,message)
}
function download(raw,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function recovery(){
  show('Saved plan needs attention',`<p>We couldn’t open the stored data. It remains untouched. Download it for recovery or replace it with the sample.</p>
  <div class="stack">${btn('raw','Download unreadable file','secondary')}${btn('import','Import backup','secondary')}${btn('sample','Replace with sample','primary')}${btn('close','Use sample without saving','inline')}</div>`)
}
function changeDay(i,focus){
  state.day=i;opened='';persist();render(focus?'day:'+i:null)
}
function edit(id){
  editor(state,id,a=>updateDraft(p=>{
    const index=p.actions.findIndex(x=>x.id===a.id)
    if(index<0)p.actions.push(a)
    else p.actions[index]=a
  },'Saved to What if','planner',a.day))
}
function handle(command){
  const [cmd,arg]=command.split(':')
  switch(cmd){
    case 'day':return changeDay(Number(arg),true)
    case 'prev':case 'next':return changeDay(state.day+(cmd==='prev'?-7:7),true)
    case 'cancel':stop();return notify('Simulation cancelled. Your plan is unchanged.')
    case 'close':return close()
    case 'add':return edit()
    case 'edit':return edit(arg)
    case 'delete':return confirmChange('Delete this action?','This removes the action and all its repeats from What if.','Delete',()=>updateDraft(p=>p.actions=p.actions.filter(a=>a.id!==arg),'Removed from What if'))
    case 'future':case 'open':
      state.active=arg;persist()
      return go(cmd==='open'?'planner':view(),command)
    case 'plan':case 'compare':
      state.day=Number(arg);persist()
      return go(cmd==='plan'?'planner':'compare')
    case 'ledger':return go('ledger')
    case 'receipt':{
      const expanded=[...app.querySelectorAll('.book>details')].map(d=>d.open)
      opened=opened===arg?'':arg
      render()
      if(view()==='ledger')app.querySelectorAll('.book>details').forEach((d,i)=>d.open=expanded[i])
      focusCmd(command)
      return
    }
    case 'late':return run({...state,draft:shiftInvoice(state.draft),active:'draft',day:4},'compare','Invoice moved to Monday in What if')
    case 'settings':return settings(state)
    case 'balance':case 'blank':
      return balances(state,cmd==='blank',(opening,start)=>start?
        run({...newState({start,opening,actions:[]}),day:0},'planner','Empty schedule created',{replace:true}):
        updateDraft(p=>p.opening=opening,'Starting balances updated',view()))
    case 'info':return assumptions()
    case 'reset':return confirmChange('Reset what if?','Replace edits in What if with your original schedule and balances.','Reset',()=>run({...state,draft:structuredClone(state.original),active:'original'},'planner','What if reset'))
    case 'promote':return confirmChange('Replace your original?','Both futures will start from the current What if schedule. Export to keep an older copy.','Replace original',()=>run({...newState(state.draft),day:state.day,asset:state.asset},'planner','Original replaced'))
    case 'sample':return confirmChange('Load the sample?','Both futures will be replaced with the freelance plan. Export first to keep a backup.','Load sample',()=>run(newState(),'planner','Sample loaded',{replace:true}))
    case 'recover':close();storageEnabled=false;return run(newState(),'planner')
    case 'undo':if(undo)return run(undo,'planner','Edit undone',{skipUndo:true});return
    case 'export':return show('Export futures',`<p>Download a JSON backup of both schedules, starting balances and dates. Results are recalculated on import.</p>
       <label class="checkbox"><input type="checkbox" name="redact" checked>Replace action names and IDs</label><p class="fine">Redaction keeps amounts, tokens, times and quotes. Use fictional data only.</p>${submit('Download JSON')}`,
       f=>{download(backup(state,!!f.redact),'pocket-futures.json');close()})
    case 'import':return show('Import backup',`<p>Choose a Pocket Futures JSON file up to 64 KiB. A valid backup replaces both schedules after replay.</p>
       <input aria-label="Backup file" name="file" type="file" accept=".json,application/json" required>${submit('Import and replay')}`,
       async f=>{check(f.file.size<=limits.bytes,'Choose a file no larger than 64 KiB.');const next=restore(await f.file.text());if(modal.open)run(next,'planner','Backup imported',{replace:true})})
    case 'raw':return download(broken,'pocket-recovery.json')
    case 'local':if(broken)return recovery()
      return show('Local data',`<p>${saved?'Your plan is stored in this browser on this origin.':'Your plan is in memory only.'} Anyone using this browser profile can read local data. It is unencrypted. Last saved tab wins.</p>
        <p>Clearing storage removes the plan and turns off saving until you reload or start a new plan.</p>
        <div class="row">${btn('export','Export backup','secondary')}${btn('clear','Clear local data','inline red')}</div>`)
    case 'clear':return confirmChange('Clear local data?','This deletes your saved plan from this browser.','Clear data',()=>{
      localStorage.removeItem(key);saved=false;storageEnabled=false
      run(newState(),'planner','Local data cleared',{skipUndo:true})
    })
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-cmd]')
  if(!b||b.disabled)return
  try{handle(b.dataset.cmd)}catch(err){notify(err.message)}
})
app.addEventListener('change',e=>{
  if(e.target.id==='token'){state.asset=e.target.value;persist();render();$('#token').focus({preventScroll:true})}
})
app.addEventListener('keydown',e=>{
  if(!e.target.matches('.day'))return
  const i=state.day
  const n={ArrowRight:i+1,ArrowLeft:i-1,Home:i-i%7,End:i-i%7+6}[e.key]
  if(n!==undefined){e.preventDefault();changeDay(Math.min(13,Math.max(0,n)),true)}
})
window.addEventListener('hashchange',()=>{opened='';render()})
try{
  const raw=localStorage.getItem(key)
  if(raw!==null){try{state=restore(raw)}catch{broken=raw||' '}}
}catch{storageEnabled=false}
run(state)
