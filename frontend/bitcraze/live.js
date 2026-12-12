const platformKeys={Windows:'windows',iOS:'ios',Android:'android',macOS:'macos',Linux:'linux','Apple TV':'appleTV','Android TV':'androidTV'}
let sample='', qrData='', clientButtons={},sharing=false

function importProfile(){
 const b=clientButtons[device],msg=$('msg')
 if(!b){msg.textContent='Для этой платформы в панели не задан импорт.';return}
 try{
  const uri=Bridge.formatLink(b.link,sample,current.username)
  if(!/^(happ|flclashx):\/\//i.test(uri)||/unknown|\{\{|[\r\n]/.test(uri))throw Error()
  window.location.assign(uri)
 }catch{msg.textContent='Не удалось сформировать ссылку. Обратитесь в поддержку.'}
}
async function initialize(){
 const panel=$('sbpg')
 try{
  const bytes=Uint8Array.from(atob(panel.dataset.panel),c=>c.charCodeAt(0))
  const {response}=JSON.parse(new TextDecoder().decode(bytes))
  panel.remove()
  const user=response.user
  if(!response.isFound||!user||!user.shortUuid||!/^\d+$/.test(user.trafficLimitBytes)||!/^\d+$/.test(user.trafficUsedBytes)||!Number.isFinite(Date.parse(user.expiresAt)))throw Error()
  const cfg=await Bridge.getConfig()
  if(/^https:\/\//i.test(cfg.brandingSettings?.supportUrl)) $('help').href=cfg.brandingSettings.supportUrl
  sharing=cfg?.baseSettings?.hideGetLinkButton===false
  sample=Bridge.getLink(user.shortUuid)
  if(sharing){
   qrData=Bridge.qr(sample)
   $('cardQR').src=qrData
   $('flipButton').hidden=false
  }
  for(const [key,platform] of Object.entries(platformKeys)){
   const app=cfg.platforms?.[platform]?.apps?.find(a=>key==='Linux'?/^flclashx\b/i.test(a.name):/^happ\b/i.test(a.name))
   const buttons=app?.blocks.flatMap(block=>block.buttons)||[]
   const imports=buttons.filter(b=>b.type==='subscriptionLink')
   clientButtons[key]=imports.find(b=>/\{\{HAPP_CRYPT[34]_LINK\}\}/.test(b.link))||imports[0]
   const downloads=buttons.filter(b=>b.type==='external'&&/^https:\/\//i.test(b.link)).map(b=>[b.text.ru||b.text.en||app.name,b.link])
   if(downloads.length)files[key]=downloads
  }
  setSubscription({username:user.username,premium:isPremium(user,panel.dataset.plan),devices:null,expiry:new Date(user.expiresAt),used:BigInt(user.trafficUsedBytes),limit:BigInt(user.trafficLimitBytes),status:user.userStatus,monthly:['MONTH','MONTH_ROLLING'].includes(user.trafficLimitStrategy)})
  $('loading').remove()
  document.querySelector('main').hidden=false
 }catch{
  panel?.remove()
  $('loading').textContent='Не удалось загрузить подписку. Обновите страницу или обратитесь в поддержку.'
 }
}
initialize()
