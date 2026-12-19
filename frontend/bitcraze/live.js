const platformKeys={Windows:'windows',iOS:'ios',Android:'android',macOS:'macos',Linux:'linux','Apple TV':'appleTV','Android TV':'androidTV'}
let sample='', clientButtons={},sharing=false
let happLinkRequest, tvSending=false
const happQrImage=$('happQrImage')
let happQrTrigger

function getHappLink(){
 happLinkRequest ??= Bridge.encryptHappLink(sample).catch(error=>{
  happLinkRequest=undefined
  throw error
 })
 return happLinkRequest
}

async function importProfile(button){
 const configured=clientButtons[device],msg=$('msg')
 if(device==='Linux'&&!configured){msg.textContent='Для FlClashX в панели не задан импорт.';return}

 button.disabled=true
 msg.textContent=''
 try{
  if(device==='Linux'){
   const uri=Bridge.formatLink(configured.link,sample,current.username)
   if(!/^flclashx:\/\//i.test(uri)||/unknown|\{\{|[\r\n]/.test(uri))throw new Error('Invalid FlClashX link')
   window.location.assign(uri)
   return
  }
  if(configured&&/\{\{HAPP_CRYPT[34]_LINK\}\}/.test(configured.link)){
   const uri=Bridge.formatLink(configured.link,sample,current.username)
   if(Bridge.isHappCryptoLink(uri)){
    window.location.assign(uri)
    return
   }
  }

  const openHapp=$('openHapp')
  msg.textContent='Готовим зашифрованную ссылку…'
  const link=await getHappLink()
  if(!guide.open||!button.isConnected)return
  openHapp.href=link
  openHapp.hidden=false
  button.hidden=true
  msg.textContent=''
  openHapp.focus()
 }catch{
  msg.textContent='Не удалось подготовить ссылку. Попробуйте ещё раз.'
 }finally{
  button.disabled=false
 }
}

async function useHappLink(button,msg,useLink){
 if(!sharing||button.disabled)return
 button.disabled=true
 msg.textContent='Готовим зашифрованную ссылку…'
 try{
  const link=await getHappLink()
  if(!button.isConnected||button.closest('dialog')?.open===false)return
  await useLink(link)
  msg.textContent=''
 }catch{
  msg.textContent='Не удалось подготовить ссылку. Попробуйте ещё раз.'
 }finally{
  button.disabled=false
 }
}

function fitHappQr(){
 if(!happQrDialog.open||!happQrImage.naturalWidth)return
 const available=$('happQrFrame').clientWidth
 const moduleCount=happQrImage.naturalWidth
 const pixelSize=Math.floor(available/moduleCount)
 happQrImage.style.width=pixelSize>0?pixelSize*moduleCount+'px':'100%'
}
happQrImage.addEventListener('load',fitHappQr)
window.addEventListener('resize',fitHappQr)
happQrDialog.addEventListener('close',()=>{
 if(happQrTrigger?.isConnected&&happQrTrigger.closest('dialog')?.open!==false){
  happQrTrigger.focus({preventScroll:true})
 }
})

function openHappQr(button){
 if(happQrDialog.open)return
 happQrTrigger=button
 happQrDialog.showModal()
 fitHappQr()
}

function showHappQr(button,statusId){
 if(!sharing)return
 if(happQrImage.hasAttribute('src')){
  openHappQr(button)
  return
 }
 return useHappLink(button,$(statusId),link=>{
  happQrImage.src=Bridge.qr(link)
  openHappQr(button)
 })
}

function copyHappLink(button,statusId){
 return useHappLink(button,$(statusId),link=>copyLink(button,link))
}

function shareHappLink(button){
 return useHappLink(button,$('pickerHappStatus'),async link=>{
  if(navigator.share){
   try{await navigator.share({title:'BitCraze Network',text:link});return}
   catch(error){if(error.name==='AbortError')return}
  }
  await copyLink(button,link)
 })
}

async function submitTvImport(event){
 event.preventDefault()
 const form=event.currentTarget
 const code=form.elements.namedItem('code').value.trim().toUpperCase()
 const button=form.querySelector('button')
 const status=form.querySelector('[role=status]')
 if(!/^[A-Z0-9]{5}$/.test(code)){
  status.textContent='Введите пять букв или цифр с экрана телевизора.'
  return
 }
 if(tvSending){
  status.textContent='Предыдущая отправка ещё выполняется.'
  return
 }

 tvSending=true
 button.disabled=true
 status.textContent='Отправляем подписку…'
 try{
  await Bridge.sendHappLinkToTv(code,await getHappLink())
  status.textContent='Happ принял запрос. Проверьте, появилась ли подписка на телевизоре.'
 }catch{
  status.textContent='Не удалось отправить подписку. Откройте Web Import на телевизоре, проверьте код и попробуйте ещё раз.'
 }finally{
  tvSending=false
  button.disabled=false
 }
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
  $('qrButton').hidden=!sharing
  for(const [key,platform] of Object.entries(platformKeys)){
   const app=cfg.platforms?.[platform]?.apps?.find(a=>key==='Linux'?/^flclashx\b/i.test(a.name):/^happ\b/i.test(a.name))
   const buttons=app?.blocks.flatMap(block=>block.buttons??[])||[]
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
