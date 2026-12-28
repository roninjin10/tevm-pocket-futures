import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const types={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',txt:'text/plain'}
export function serve(port=4173){
  return createServer(async(req,res)=>{
    let file=req.url.split('?')[0].slice(1)||'index.html'
    try{
      if(!/^[a-zA-Z0-9.-]+$/.test(file))throw Error()
      const data=await readFile('dist/'+file)
      res.writeHead(200,{'content-type':types[file.split('.').at(-1)]||'application/octet-stream','cache-control':'no-cache',
        'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"}).end(data)
    }catch{res.writeHead(404).end('Not found')}
  }).listen(port,'127.0.0.1')
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=Number(process.env.PORT||4173)
  serve(port)
  console.log('Pocket Futures on http://127.0.0.1:'+port)
}
