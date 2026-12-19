const $=id=>document.getElementById(id),icon=k=>`<svg aria-hidden="true"><use href="icons.svg#${k}"/></svg>`,btn=(k,t,fn,c='')=>`<button class="${c}" onclick="${fn}">${icon(k)}${t}</button>`
$('help').insertAdjacentHTML('afterbegin',icon('Headset'))
$('theme').innerHTML=icon('Sun')
$('theme').onclick=()=>$('theme').innerHTML=icon(document.body.classList.toggle('light')?'Moon':'Sun')
const ua=navigator.userAgent,os=/Apple\s*TV/i.test(ua)?'Apple TV':/SmartTV|Android.*TV|Google\s*TV|BRAVIA/i.test(ua)?'Android TV':/Android/i.test(ua)?'Android':/iPhone|iPad|iPod/i.test(ua)||/Mac/.test(ua)&&navigator.maxTouchPoints>1?'iOS':/Win/.test(ua)?'Windows':/Mac/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':''

const appleRegionNote='Если App Store сообщает, что приложение недоступно, откройте инструкцию «Смена региона».'
const platforms={
 Windows:'Запустите установщик для Windows и откройте Happ.',
 iOS:'Установите Happ из App Store. При первом подключении разрешите добавление VPN-конфигурации.<br><br>'+appleRegionNote,
 Android:'Найдите Happ в Google Play или установите APK с сайта приложения.',
 macOS:'Установите Happ из App Store или откройте скачанный DMG и установите приложение.<br><br>'+appleRegionNote,
 Linux:'Выберите пакет для своей системы (.deb, .rpm или AppImage) и запустите FlClashX.'
}
const tvGuides={
 'Android TV':{
  install:'На Android TV или Google TV откройте раздел «Приложения», найдите Happ в Google Play и установите его. Если в магазине приложения нет, скачайте официальный APK, перенесите его на телевизор, например на флешке, и откройте через файловый менеджер. Если телевизор спросит разрешение на установку из этого источника, подтвердите его. Затем запустите Happ.',
  openImport:'Откройте Happ на телевизоре. При первом запуске появится экран добавления подписки. Если вы уже на главном экране Happ, нажмите «+».'
 },
 'Apple TV':{
  install:'На Apple TV откройте App Store, установите Happ – Proxy Utility for TV и запустите приложение.',
  openImport:'Запустите Happ – Proxy Utility for TV на Apple TV. При первом открытии приложение покажет экран импорта. Если вы уже на главном экране Happ, выберите «+» пультом.'
 }
}
const guide=$('guide')
const guideHelp=$('guideHelp')
let current
const pretty=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}).replace(' г.','')
const dayWord=n=>n%100>=11&&n%100<=14?'дней':n%10===1?'день':[2,3,4].includes(n%10)?'дня':'дней'
function setSubscription(data){current=data;render()}
function render(){
 const {premium,expiry,used,limit,status,devices,monthly}=current
 const {days,expired,blocked,exhausted,connect,renew,options}=subscriptionState(current)
 const amount=formatTraffic(used)
 const remaining=limit>used?limit-used:0n
 const trafficSummary=limit>0n?'Использовано '+amount+' из '+formatTraffic(limit):'Безлимит'
 const trafficDetail=limit>0n?'Осталось '+formatTraffic(remaining):(monthly?'За месяц · ':'Использовано ')+amount
 const title=premium===null?'Подписка':premium?'Premium':'Free'
 const deviceText=devices===1?'1 устройство':'До '+devices+' устройств'
 const statusLabel=blocked?(status==='ON_HOLD'?'На паузе':'Отключена'):expired?'Истекла':exhausted?'Лимит исчерпан':'Активна'
 $('info').innerHTML=`<div class="pair"><h1>${title}</h1><span class="status ${connect?'':'out'}">${statusLabel}</span></div>
 <div class="name">${icon("UserRound")}<span id="username"></span></div>
 <div class="stats"><div class="stat"><span class="cal">${icon('CalendarDays')}</span><div><b>${expiry.getUTCFullYear()===2099?'Бессрочно':'До '+pretty(expiry)}</b><small>${expired?'Срок действия истёк':expiry.getUTCFullYear()===2099?'Срок действия':'Истекает через '+days+' '+dayWord(days)}</small></div></div>
 <div class="stat">${icon('ArrowDownUp')}<div><b>${trafficSummary}</b><small>${trafficDetail}</small></div></div>
 ${devices?'<div class="stat devices">'+icon('MonitorSmartphone')+'<div><b>'+deviceText+'</b><small>Лимит тарифа</small></div></div>':''}</div>`
 $('username').textContent=current.username
 $('actions').innerHTML=btn('Power','Подключить','openGuide()',connect?'ready':'setupLink')
  +(renew?botLink('renew','Продлить подписку','RotateCw'):'')
  +(options?botLink('reset_traffic','Сбросить трафик','RotateCw')+botLink('premium','Перейти на Premium','Crown'):'')
 $('hint').hidden=!renew&&!options
 $('hint').innerHTML=(renew||options)?icon('Send')+(renew?'Продление в Telegram':'Сброс и смена тарифа в Telegram'):''
}
function botLink(action,label,glyph){
 return `<a href="https://t.me/BitcrazeBot?start=${action}" target="_blank" rel="noopener noreferrer" class="manage" title="Открыть в Telegram">${icon(glyph)}${label}</a>`
}
setInterval(()=>{if(current)render()},60000)
$('flipButton').innerHTML=icon('QrCode')
$('returnButton').insertAdjacentHTML('afterbegin',icon('CornerUpLeft'))
$('cardCopy').insertAdjacentHTML('afterbegin',icon('Copy'))
function flipCard(back,focus=true){
 if(back&&!sharing)return
 $('flip').classList.toggle('turned',back)
 $('front').inert=back
 $('reverse').inert=!back
 if(focus)$(back?'returnButton':'flipButton').focus({preventScroll:true})
}

async function copyLink(el,link){
 const label=el.innerHTML
 if(!sharing||el.dataset.busy)return
 el.dataset.busy='1'
 try{
  await navigator.clipboard.writeText(link)
  el.innerHTML=icon('Check')+'Скопировано'
 }catch{
  el.textContent=link
  const range=document.createRange()
  range.selectNodeContents(el)
  window.getSelection().removeAllRanges()
  window.getSelection().addRange(range)
 }
 setTimeout(()=>{el.innerHTML=label;delete el.dataset.busy},3000)
}
const base='https://github.com/Happ-proxy/happ-desktop/releases/latest/download/'
const android=[['Google Play','https://play.google.com/store/apps/details?id=com.happproxy'],['Скачать APK','https://github.com/Happ-proxy/happ-android/releases/latest/download/Happ.apk']]
const files={
 Windows:[['Windows · x64',base+'setup-Happ.x64.exe'],['Windows · ARM64',base+'setup-Happ.arm64.exe']],
 iOS:[['App Store · Россия','https://apps.apple.com/ru/app/happ-lite/id6799917773'],['App Store · Global','https://apps.apple.com/us/app/happ-proxy-utility/id6504287215']],
 Android:android,
 macOS:[['App Store','https://apps.apple.com/us/app/happ-proxy-utility/id6504287215?platform=mac'],['Скачать DMG',base+'Happ.macOS.universal.dmg']],
 Linux:[['Версии FlClashX','https://github.com/flclashx/FlClashX/releases']],
 'Apple TV':[['App Store · Apple TV','https://apps.apple.com/us/app/happ-proxy-utility-for-tv/id6748297274']],
 'Android TV':android
}
const symbols={'Windows':'Grid2X2',iOS:'Smartphone',Android:'Smartphone',macOS:'Laptop',Linux:'Monitor','Apple TV':'Tv','Android TV':'Tv'}
let device=os||'Windows',stage=0

function setRegionHelpMode(mode){
 const screenshots=mode==='screenshots',watch=mode==='video'
 const video=$('regionVideo')
 const steps=$('regionSteps')
 steps.hidden=watch
 $('regionVideoPanel').hidden=!watch
 $('regionMediaNote').hidden=device!=='macOS'||mode==='summary'
 $('regionScreensButton').setAttribute('aria-pressed',String(screenshots))
 $('regionVideoButton').setAttribute('aria-pressed',String(watch))
 for(const gallery of steps.querySelectorAll('.regionShots')){
  gallery.hidden=!screenshots
  if(screenshots){
   for(const image of gallery.querySelectorAll('img:not([src])'))image.src='https://happ.info/imgs/apple-region/'+image.dataset.src
  }
 }
 if(watch){
  if(!video.hasAttribute('src')||video.error){
   $('regionVideoError').hidden=true
   video.src=video.dataset.src
  }
  video.play().catch(()=>{})
 }else if(!video.paused)video.pause()
 if(mode==='summary')steps.querySelector('.regionShot[aria-expanded="true"]')?.setAttribute('aria-expanded','false')
 else {
  $('guideHelpTitle').focus({preventScroll:true})
  guideHelp.scrollTop=0
 }
}

function toggleRegionShot(button){
 const expanded=button.getAttribute('aria-expanded')==='true'
 $('regionSteps').querySelector('.regionShot[aria-expanded="true"]')?.setAttribute('aria-expanded','false')
 if(!expanded){
  button.setAttribute('aria-expanded','true')
  button.scrollIntoView({block:'nearest'})
 }
}

function showGuideHelp(kind){
 const isTv=kind==='tv'
 const title=$('guideHelpTitle')
 $('regionHelp').hidden=isTv
 $('tvHelp').hidden=!isTv
 $('closeGuideHelp').textContent=isTv?'Вернуться к вводу кода':'Вернуться к установке'
 if(isTv){
  title.textContent='Как найти код в Happ на '+device
  $('tvOpenImport').textContent=tvGuides[device].openImport
 }else{
  title.textContent='Смена региона App Store'
  $('regionAccountPath').textContent=device==='macOS'
   ?'Откройте Apple Music. В меню «Учётная запись» перейдите в настройки аккаунта и найдите пункт «Страна/регион».'
   :'Откройте App Store, нажмите значок профиля, затем имя аккаунта. Перейдите в раздел «Страна/регион».'
  setRegionHelpMode('summary')
 }
 guideHelp.showModal()
 title.focus({preventScroll:true})
 guideHelp.scrollTop=0
}

function openGuideHelp(kind){
 history.pushState({guide:true,help:{kind,device,step:stage}},'')
 showGuideHelp(kind)
}
guideHelp.onclose=()=>{
 setRegionHelpMode('summary')
 if(history.state?.help)history.back()
}

function openGuide(){
 history.pushState({guide:true},'','#setup')
 guide.showModal()
 wizard(0)
}
function leave(){
 if(history.state?.guide)history.back()
 else guide.close()
}
function previous(){
 if(stage===0)leave()
 else wizard(Math.max(0,stage-1))
}
guide.oncancel=e=>{e.preventDefault();previous()}
window.onpopstate=()=>{
 const state=history.state
 if(!state?.guide){
  if(guideHelp.open)guideHelp.close()
  guide.close()
  return
 }
 if(!guide.open){guide.showModal();wizard(0)}
 if(state.help){
  const {kind,device:helpDevice,step}=state.help
  if(device!==helpDevice||stage!==step){device=helpDevice;wizard(step)}
  if(!guideHelp.open)showGuideHelp(kind)
 }else if(guideHelp.open)guideHelp.close()
}
function selectDevice(key){device=key;wizard(0)}
function deviceScreen(){
 const keys=Object.keys(symbols).sort((a,b)=>Number(b===device)-Number(a===device))
 return `<div class="picker"><p>Выберите платформу</p><div class="choices">${keys.map(k=>`<button onclick="selectDevice('${k}')" aria-pressed="${k===device}">${icon(symbols[k])}${k}${k===device?icon('CircleCheck'):''}</button>`).join('')}</div>
 ${sharing?`<article><h3>Подключить Happ на другом устройстве</h3>
 ${btn('QrCode','QR-код',"showHappQr(this,'pickerQR','pickerHappStatus')")}
 <img id="pickerQR" class="qr" hidden alt="QR-код зашифрованной подписки Happ">
 ${btn('Share2','Поделиться',"shareHappLink(this)",'share')}
 ${btn('Copy','Скопировать ссылку Happ',"copyHappLink(this,'pickerHappStatus')")}
 <small role="status" id="pickerHappStatus" class="happLinkStatus"></small>
 <small>Не передавайте ссылку другим людям.</small></article>`:''}</div>`
}
function wizard(step){
 stage=step
 const tv=tvGuides[device],linux=device==='Linux'
 const {connect:available,blocked,expired}=subscriptionState(current)
 const titles=['Настройка на '+device,'Установка приложения','Добавление подписки','Если подписка не добавилась','Подключение и использование']
 const texts=[
 '4 шага для завершения настройки',
 tv?.install??platforms[device],
 linux?'Нажмите кнопку ниже и разрешите открыть FlClashX для импорта подписки.':'Добавьте подписку в Happ по зашифрованной ссылке.',
 linux?'Скопируйте ссылку. В FlClashX откройте «Профили», нажмите «+» и выберите URL. Вставьте ссылку и нажмите «Отправить».':'Скопируйте зашифрованную ссылку. В Happ нажмите «+» и вставьте её из буфера обмена.',
 linux?'Выберите профиль, включите подключение и режим TUN. Сервер можно сменить в разделе «Прокси».':'Откройте Happ, выберите сервер и нажмите кнопку включения. При первом запуске разрешите подключение.'
 ]
 if(tv){
  texts[2]='Введите код, который Happ показывает на телевизоре в разделе Web Import.'
  texts[3]='Заново откройте Web Import в Happ на телевизоре и оставьте экран импорта открытым. Вернитесь к форме на этой странице, введите новый код и снова нажмите «Подключить ТВ».'
  texts[4]='На главном экране Happ выберите сервер и нажмите кнопку подключения. Если появится запрос на разрешение VPN, подтвердите его.'
 }else if(!sharing){
  texts[3]='Убедитесь, что приложение установлено, и повторите импорт на предыдущем шаге. Если это не помогло, обратитесь в поддержку.'
 }
 const glyph=[symbols[device],'Download','CloudDownload','Settings','Check'][step]
 const back=`<div class="guideHead"><button aria-label="${step?'Назад':'К подписке'}" class="plain" onclick="previous()">${icon('ArrowLeft')}</button>${step===-1?'<h2>Выбор устройства</h2>':''}</div>`
 let controls=''
 if(step===0)controls=btn('ArrowRight','Начать настройку','wizard(1)','primary next')+btn('Monitor','Сменить устройство','wizard(-1)')
 if(step===1){
  controls=files[device].map(([t,url])=>{const a=document.createElement('a');a.className='primary';a.href=url;a.rel='noreferrer';a.target='_blank';a.innerHTML=icon('Download');a.append(t);return a.outerHTML}).join('')
  if(device==='iOS'||device==='macOS')controls+=btn('Settings','Смена региона',"openGuideHelp('region')")
 }
 if(step===2){
  controls=tv?`<button type="button" aria-haspopup="dialog" onclick="openGuideHelp('tv')">${icon('Tv')}Инструкция для ТВ</button>
  <form class="tvImport" onsubmit="submitTvImport(event)">
   <label for="tvCode">Код с экрана ТВ</label>
   <input id="tvCode" name="code" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" pattern="[A-Za-z0-9]{5}" maxlength="5" required placeholder="5 символов" aria-describedby="tvHint">
   <small id="tvHint">Подписка будет передана через сервис Happ.</small>
   <button type="submit" class="primary">${icon('Plus')}Подключить ТВ</button>
   <small role="status"></small>
  </form>`:btn('Plus','Добавить подписку','importProfile(this)','primary')+'<a id="openHapp" class="primary" hidden>Открыть Happ</a><small id="msg" role="status"></small>'
 }
 if(step===3){
  if(tv)controls=btn('ArrowLeft','Вернуться к вводу кода','wizard(2)')
  else if(sharing)controls=linux
   ?btn('Copy','Скопировать ссылку FlClashX','copyLink(this,sample)')
   :btn('Copy','Скопировать зашифрованную ссылку',"copyHappLink(this,'happCopyStatus')")
    +btn('QrCode','QR-код',"showHappQr(this,'quickQR','happCopyStatus')")+'<img id="quickQR" hidden alt="QR-код зашифрованной подписки Happ"><small id="happCopyStatus" role="status"></small>'
 }
 if(step>0)controls+=btn('ArrowRight',step===4?'Завершить':'Далее',step===4?'leave()':'wizard('+(step+1)+')',step>2?'next primary':'next')
 const ring=`<div class="pulse" style="--pct:${step*25}%"><div class="progressRing"><div>${icon(glyph)}</div></div></div>`
 const page=step===-1?deviceScreen():`<section class="slide stage${step}">${ring}${step?'<strong>'+step+' из 4</strong>':''}<h2>${titles[step]}</h2><p>${texts[step]}</p>
 ${!available&&step===0?'<p class="note">'+(blocked?'Подписка приостановлена. Обратитесь в поддержку.':expired?'Срок подписки истёк. Для подключения продлите подписку.':'Для подключения требуется доступный трафик.')+'</p>':''}
 <div class="buttons">${controls}</div></section>`
 guide.innerHTML='<div class="journey">'+back+page+'</div>'
 const heading=guide.querySelector('h2')
 heading.tabIndex=-1;heading.focus({preventScroll:true});guide.scrollTop=0
}
function toggleQr(el,img){
 img.hidden=!img.hidden
 el.innerHTML=icon('QrCode')+(img.hidden?'QR-код':'Скрыть QR-код')
 if(!img.hidden)img.scrollIntoView({block:'nearest'})
}
