import http from 'node:http'
import {spawn} from 'node:child_process'
import {mkdtempSync, symlinkSync, rmSync, readFileSync, writeFileSync, realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'

// Standalone local test. No production settings, subscription links or Telegram calls.
const file = p=>fileURLToPath(new URL(p,import.meta.url))
const uuid='00000000-0000-0000-0000-000000000000'
const translations='installationGuideHeader connectionKeysHeader getLink scanQrCode copyLink linkCopied linkCopiedToClipboard name status bandwidth expired active inactive expires expiresIn indefinitely unknown scanToImport scanQrCodeDescription connectionKeysHeader linkCopiedDescription'.split(' ')
const config={
 version:'1', locales:['ru'], svgLibrary:{}, platforms:{},
 brandingSettings:{title:'Test',logoUrl:'',supportUrl:'https://example.org/'},
 uiConfig:{subscriptionInfoBlockType:'cards',installationGuidesBlockType:'cards'},
 baseSettings:{metaTitle:'BitCraze Free',showConnectionKeys:false,hideGetLinkButton:false},
 baseTranslations:Object.fromEntries(translations.map(k=>[k,{ru:k}]))
}
const user={shortUuid:'testOnly12345678',username:'Тест',trafficUsed:'8',trafficLimit:'10',
 trafficUsedBytes:'8589934592',trafficLimitBytes:'10737418240',trafficLimitStrategy:'MONTH',
 lifetimeTrafficUsed:'8',lifetimeTrafficUsedBytes:'8589934592',daysLeft:1,
 expiresAt:new Date(Date.now()+86400000).toISOString(),userStatus:'ACTIVE',isActive:true}
const routes={
 '/api/system/metadata':{version:'3.1.1',build:{time:'0',number:'1'},git:{backend:{commitSha:'test',branch:'test',commitUrl:''},frontend:{commitSha:'test',commitUrl:''}}},
 '/api/subscription-page-configs/':{total:1,configs:[{uuid,name:'default',config:null,viewPosition:0}]},
 ['/api/subscription-page-configs/'+uuid]:{config},
 ['/api/sub/'+user.shortUuid+'/info']:{isFound:true,user,links:['hidden-test-string'],ssConfLinks:{},subscriptionUrl:'https://example.org/'+user.shortUuid},
 ['/api/subscriptions/subpage-config/'+user.shortUuid]:{webpageAllowed:true,subpageConfigUuid:uuid}
}
const panel=http.createServer((req,res)=>{
 if(req.url==='/api/sub/'+user.shortUuid){
  res.setHeader('content-type','text/plain')
  res.setHeader('subscription-userinfo','download=8; total=10')
  return res.end('client-config-test')
 }
 if(!Object.hasOwn(routes,req.url)){res.writeHead(404);res.end();return}
 res.setHeader('content-type','application/json')
 res.end(JSON.stringify({response:routes[req.url]}))
})
const temp=mkdtempSync(tmpdir()+'/bc-sub-')
let child,log=''
try{
 const binary=file('../../backend/dist/main.js')
 let entry=binary
 // The production build embeds /opt/app/frontend. Only relocate that path for host tests.
 if(!process.argv.includes('--container')){
  symlinkSync(file('../../backend/dist/node_modules'),temp+'/node_modules',process.platform==='win32'?'junction':'dir')
  entry=temp+'/main.cjs'
  const assetsPath=JSON.stringify(file('../dist')).slice(1,-1)
  writeFileSync(entry,readFileSync(binary,'utf8').replaceAll('/opt/app/frontend',()=>assetsPath))
 }else assert.equal(realpathSync('/opt/app/frontend'),realpathSync(file('../dist')))
 const request=(url,options={})=>fetch(url,{headers:{'x-forwarded-proto':'https','x-forwarded-for':'192.0.2.1',...options.headers}})
 panel.listen(0,'127.0.0.1');await once(panel,'listening')
 const reserve=http.createServer().listen(0,'127.0.0.1')
 await once(reserve,'listening')
 const port=reserve.address().port
 await new Promise(resolve=>reserve.close(resolve))
 const base='http://127.0.0.1:'+port
 child=spawn(process.execPath,[entry],{cwd:temp,env:{
  NODE_ENV:'production',APP_PORT:String(port),NO_PROXY:'127.0.0.1,localhost',
  REMNAWAVE_PANEL_URL:'http://127.0.0.1:'+panel.address().port,
  REMNAWAVE_API_TOKEN:'local-test-only',INTERNAL_JWT_SECRET:randomBytes(32).toString('hex')
 }})
 child.stdout.on('data',d=>log+=d)
 child.stderr.on('data',d=>log+=d)
 let ready=false
 for(let i=0;i<120 && child.exitCode===null;i++){
  try{if((await fetch(base+'/internal/health')).ok){ready=true;break}}catch{}
  await delay(150)
 }
 assert.ok(ready,'Backend startup failed')
 const page=await request(base+'/'+user.shortUuid,{headers:{'user-agent':'Mozilla/5.0'}})
 assert.equal(page.status,200)
 const cookie=page.headers.get('set-cookie').split(';')[0]
 const html=await page.text()
 assert.ok(html.includes('data-plan="BitCraze Free"'))
 const data=JSON.parse(Buffer.from(html.match(/data-panel="([^"]+)"/)[1],'base64').toString('utf8'))
 assert.equal(data.response.user.username,user.username)
 assert.deepEqual(data.response.links,[])
 const settings=await request(base+'/assets/.app-config-v2.json?v=1',{headers:{cookie}})
 assert.equal((await settings.json()).baseSettings.metaTitle,'BitCraze Free')
 for(const [,path] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)){
  const resource=await request(base+path,{headers:{cookie}})
  assert.equal(resource.status,200,path)
  assert.ok((await resource.arrayBuffer()).byteLength>0,path)
 }
 const app=await request(base+'/'+user.shortUuid,{headers:{'user-agent':'Happ/1.0'}})
 assert.equal(await app.text(),'client-config-test')
 assert.equal(app.headers.get('subscription-userinfo'),'download=8; total=10')
 console.log('OK: health, browser HTML, UTF-8, hidden keys, session, panel config, assets, native client response')
}catch(e){console.error(log.slice(-2600));throw e}
finally{
 if(child && child.exitCode===null){child.kill('SIGTERM');await Promise.race([once(child,'exit'),delay(1200)]);if(child.exitCode===null)child.kill('SIGKILL')}
 panel.closeAllConnections();panel.close()
 rmSync(temp,{recursive:true,force:true})
}
