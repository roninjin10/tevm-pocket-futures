import {replay} from './replay.mjs'
self.onmessage=async ({data})=>{
  try{
    const original=data.original?await replay(data.original):null
    const draft=await replay(data.draft)
    self.postMessage({original,draft})
  }catch(e){
    console.error(e)
    self.postMessage({error:'Tevm could not finish this run. Check your plan and retry.'})
  }
}
