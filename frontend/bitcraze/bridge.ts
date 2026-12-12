import { renderSVG } from 'uqr'
import { APP_CONFIG_ROUTE_LEADING_PATH } from '@remnawave/subscription-page-types'
import { constructSubscriptionUrl } from '../src/shared/utils/construct-subscription-url'
import { TemplateEngine } from '../src/shared/utils/template-engine'

export function getLink(shortUuid:string) {
 return constructSubscriptionUrl(window.location.href,shortUuid)
}
export function qr(link:string) {
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderSVG(link,{border:4}))
}
export function getConfig(){
 return fetch(APP_CONFIG_ROUTE_LEADING_PATH+'?v='+Date.now(),{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(12000)}).then(r=>{
   if(!r.ok) throw Error()
   return r.json()
 })
}
export function formatLink(template:string, subscriptionUrl:string, username:string) {
 return TemplateEngine.formatWithMetaInfo(template,{subscriptionUrl,username})
}
