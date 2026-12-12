import {execFileSync} from "node:child_process"
import {build} from 'vite'
import {readFileSync as read, writeFileSync as write,copyFileSync as copy,mkdirSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const base='../dist'
rmSync(base,{recursive:true,force:true})
mkdirSync(base+'/assets',{recursive:true})
const source=['style.css','rules.js','settings.js','app.js','live.js','icons.svg','symbol.webp','Manrope_400Regular.ttf','Manrope_700Bold.ttf','OFL.txt','lucide.txt']
const hash=createHash('sha256')
for(const f of [...source,'bridge.ts','../package-lock.json','build.mjs'])hash.update(read(f))
const prefix='/assets/bc-'+hash.digest('hex').slice(0,12)+'/'
const dir=base+prefix
mkdirSync(dir,{recursive:true})
await build({configFile:false,publicDir:false,build:{outDir:dir,emptyOutDir:false,lib:{entry:'bridge.ts',name:'Bridge',formats:['iife'],fileName:()=> 'bridge.js'}}})
for(const f of source){
 if(f==='app.js')write(dir+f,read(f,'utf8').replace('href="icons.svg#','href="'+prefix+'icons.svg#'))
 else copy(f,dir+f)
}
write(base+'/index.html',read('index.html','utf8').replaceAll('@ASSETS@',prefix))
// Bundle only reviewed source files. Never crawl the server, .env, or build outputs.
const manifest=JSON.parse(read('source-files.json','utf8'))
execFileSync('zip',['-q','-X','frontend/dist/assets/bitcraze-source.zip','-@'],{
 cwd:new URL('../../',import.meta.url),input:manifest.join('\n')+'\n'
})
