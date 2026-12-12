const $=id=>document.getElementById(id),icon=k=>`<svg aria-hidden="true"><use href="icons.svg#${k}"/></svg>`,btn=(k,t,fn,c='')=>`<button class="${c}" onclick="${fn}">${icon(k)}${t}</button>`
$('help').insertAdjacentHTML('afterbegin',icon('Headset'))
$('theme').innerHTML=icon('Sun')
$('theme').onclick=()=>$('theme').innerHTML=icon(document.body.classList.toggle('light')?'Moon':'Sun')
const ua=navigator.userAgent,os=/AppleTV/i.test(ua)?'Apple TV':/SmartTV|Android.*TV|GoogleTV|BRAVIA/i.test(ua)?'Android TV':/Android/i.test(ua)?'Android':/iPhone|iPad|iPod/i.test(ua)||/Mac/.test(ua)&&navigator.maxTouchPoints>1?'iOS':/Win/.test(ua)?'Windows':/Mac/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':''

const platforms={'Windows':'Запустите установщик для Windows и откройте Happ.','iOS':'Установите Happ из App Store своего региона. При первом подключении разрешите добавление VPN-конфигурации.','Android':'Найдите Happ в Google Play или установите APK с сайта приложения.','macOS':'Установите Happ из App Store и откройте приложение.','Linux':'Выберите пакет для своей системы (.deb, .rpm или AppImage) и запустите FlClashX.','Android TV':'На телевизоре откройте Google Play, найдите Happ и установите приложение.','Apple TV':'На Apple TV откройте App Store, найдите Happ и установите приложение.'}
const guide=$('guide')
let current
const pretty=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}).replace(' г.','')
const dayWord=n=>n%100>=11&&n%100<=14?'дней':n%10===1?'день':[2,3,4].includes(n%10)?'дня':'дней'
const displayBytes=n=>(Number(n)/2**30).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ГиБ'
function setSubscription(data){current=data;render()}
function render(){
 const {premium,expiry,used,limit,status,devices,monthly}=current
 const {days,expired,blocked,exhausted,connect,renew,options}=subscriptionState(current)
 const amount=displayBytes(used)
 const remaining=BigInt(limit)-BigInt(used)
 const title=premium===null?'Подписка':premium?'Premium':'Free'
 const deviceText=devices===1?'1 устройство':'До '+devices+' устройств'
 const statusLabel=blocked?(status==='ON_HOLD'?'На паузе':'Отключена'):expired?'Истекла':exhausted?'Лимит исчерпан':'Активна'
 $('info').innerHTML=`<div class="pair"><h1>${title}</h1><span class="status ${connect?'':'out'}">${statusLabel}</span></div>
 <div class="name">${icon("UserRound")}<span id="username"></span></div>
 <div class="stats"><div class="stat"><span class="cal">${icon('CalendarDays')}</span><div><b>${expiry.getUTCFullYear()===2099?'Бессрочно':'До '+pretty(expiry)}</b><small>${expired?'Срок действия истёк':expiry.getUTCFullYear()===2099?'Срок действия':'Истекает через '+days+' '+dayWord(days)}</small></div></div>
 <div class="stat">${icon('ArrowDownUp')}<div><b>${limit>0?amount+' из '+displayBytes(limit):'Безлимит'}</b><small>${limit>0?'Осталось '+displayBytes(remaining>0n?remaining:0n):(monthly?'За месяц · ':'Расход · ')+amount}</small></div></div>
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

async function copyTest(el){
 const label=el.innerHTML
 if(!sharing||el.dataset.busy)return
 el.dataset.busy='1'
 try{
  await navigator.clipboard.writeText(sample)
  el.innerHTML=icon('Check')+'Скопировано'
 }catch{
  el.textContent=sample
  const range=document.createRange()
  range.selectNodeContents(el)
  window.getSelection().removeAllRanges()
  window.getSelection().addRange(range)
 }
 setTimeout(()=>{el.innerHTML=label;delete el.dataset.busy},3000)
}
async function shareTest(el){
 if(!sharing)return
 if(navigator.share){
  try{await navigator.share({title:'BitCraze Network',url:sample});return}
  catch(e){if(e.name==='AbortError')return}
 }
 await copyTest(el)
}
const base='https://github.com/Happ-proxy/happ-desktop/releases/latest/download/'
const android=[['Google Play','https://play.google.com/store/apps/details?id=com.happproxy'],['Скачать APK','https://github.com/Happ-proxy/happ-android/releases/latest/download/Happ.apk']]
const files={
 Windows:[['Windows · x64',base+'setup-Happ.x64.exe'],['Windows · ARM64',base+'setup-Happ.arm64.exe']],
 iOS:[['App Store · Россия','https://apps.apple.com/ru/app/happ-lite/id6799917773'],['App Store · Global','https://apps.apple.com/us/app/happ-proxy-utility/id6504287215']],
 Android:android,macOS:[['Скачать для macOS',base+'Happ.macOS.universal.dmg']],
 Linux:[['Версии FlClashX','https://github.com/flclashx/FlClashX/releases']],
 'Apple TV':[['App Store · Apple TV','https://apps.apple.com/us/app/happ-proxy-utility-for-tv/id6748297274']],
 'Android TV':android
}
const symbols={'Windows':'Grid2X2',iOS:'Smartphone',Android:'Smartphone',macOS:'Laptop',Linux:'Monitor','Apple TV':'Tv','Android TV':'Tv'}
let device=os||'Windows',stage=0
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
 if(history.state?.guide){if(!guide.open)guide.showModal();wizard(0)}
 else guide.close()
}
function selectDevice(key){device=key;wizard(0)}
function deviceScreen(){
 const keys=Object.keys(symbols).sort((a,b)=>Number(b===device)-Number(a===device))
 return `<div class="picker"><p>Выберите платформу</p><div class="choices">${keys.map(k=>`<button onclick="selectDevice('${k}')" aria-pressed="${k===device}">${icon(symbols[k])}${k}${k===device?icon('CircleCheck'):''}</button>`).join('')}</div>
 ${sharing?`<article><h3>Установить на другом устройстве</h3>
 <img class="qr" src="${qrData}" alt="QR-код подписки">
 ${btn('Share2','Поделиться','shareTest(this)','share')}
 ${btn('Copy','Скопировать ссылку подписки','copyTest(this)')}
 <small>Не передавайте ссылку другим людям.</small></article>`:''}</div>`
}
function wizard(step){
 stage=step
 const tv=device.endsWith('TV'),linux=device==='Linux',app=linux?'FlClashX':'Happ'
 const {connect:available,blocked,expired}=subscriptionState(current)
 const titles=['Настройка на '+device,'Установка приложения','Добавление подписки','Если подписка не добавилась','Подключение и использование']
 const texts=[
 '4 шага для завершения настройки',
 platforms[device],
 tv?'Откройте страницу на телевизоре и нажмите «Добавить подписку». Если вы на другом устройстве, перейдите к ручной настройке.':'Нажмите кнопку ниже и разрешите открыть '+app+' для импорта подписки.',
 linux?'Скопируйте ссылку. В FlClashX откройте «Профили», нажмите «+» и выберите URL. Вставьте ссылку и нажмите «Отправить».':tv?'Скопируйте ссылку на телефоне. В приложении на телевизоре выберите добавление профиля по ссылке и вставьте её с помощью пульта телефона.':'Скопируйте ссылку и откройте Happ. Нажмите «+» и выберите добавление из буфера обмена. Если подписка уже есть в списке, переходите дальше.',
 linux?'Выберите профиль, включите подключение и режим TUN. Сервер можно сменить в разделе «Прокси».':'Откройте Happ, выберите сервер и нажмите кнопку включения. При первом запуске разрешите подключение.'
 ]
 if(!sharing){
  texts[2]='Откройте страницу на нужном устройстве и нажмите «Добавить подписку».'
  texts[3]='Убедитесь, что приложение установлено, и повторите импорт на предыдущем шаге. Если это не помогло, обратитесь в поддержку.'
 }
 const glyph=[symbols[device],'Download','CloudDownload','Settings','Check'][step]
 const back=`<div class="guideHead"><button aria-label="${step?'Назад':'К подписке'}" class="plain" onclick="previous()">${icon('ArrowLeft')}</button>${step===-1?'<h2>Выбор устройства</h2>':''}</div>`
 let controls=''
 if(step===0)controls=btn('ArrowRight','Начать настройку','wizard(1)','primary next')+btn('Monitor','Сменить устройство','wizard(-1)')
 if(step===1)controls=files[device].map(([t,url])=>{const a=document.createElement('a');a.className='primary';a.href=url;a.rel='noreferrer';a.target='_blank';a.innerHTML=icon('Download');a.append(t);return a.outerHTML}).join('')
 if(step===2)controls=btn('Plus','Добавить подписку','importProfile()','primary')+'<small id="msg" role="status"></small>'
 if(step===3&&sharing)controls=btn('Copy','Скопировать ссылку','copyTest(this)')+btn('QrCode','QR-код','showQR(this)')+'<img id="quickQR" hidden src="'+qrData+'" alt="QR-код подписки">'
 if(step>0)controls+=btn('ArrowRight',step===4?'Завершить':'Далее',step===4?'leave()':'wizard('+(step+1)+')',step>2?'next primary':'next')
 const ring=`<div class="pulse" style="--pct:${step*25}%"><div class="progressRing"><div>${icon(glyph)}</div></div></div>`
 const page=step===-1?deviceScreen():`<section class="slide stage${step}">${ring}${step?'<strong>'+step+' из 4</strong>':''}<h2>${titles[step]}</h2><p>${texts[step]}</p>
 ${!available&&step===0?'<p class="note">'+(blocked?'Подписка приостановлена. Обратитесь в поддержку.':expired?'Срок подписки истёк. Для подключения продлите подписку.':'Для подключения требуется доступный трафик.')+'</p>':''}
 <div class="buttons">${controls}</div></section>`
 guide.innerHTML='<div class="journey">'+back+page+'</div>'
 const heading=guide.querySelector('h2')
 heading.tabIndex=-1;heading.focus({preventScroll:true});guide.scrollTop=0
}
function showQR(el){
 const img=$('quickQR');img.hidden=!img.hidden
 el.innerHTML=icon('QrCode')+(img.hidden?'QR-код':'Скрыть QR-код')
 if(!img.hidden)img.scrollIntoView({block:'nearest'})
}
