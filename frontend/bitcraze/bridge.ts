import { renderSVG } from 'uqr'
import { APP_CONFIG_ROUTE_LEADING_PATH } from '@remnawave/subscription-page-types'
import { constructSubscriptionUrl } from '../src/shared/utils/construct-subscription-url'
import { TemplateEngine } from '../src/shared/utils/template-engine'

export function getLink(shortUuid:string) {
 return constructSubscriptionUrl(window.location.href,shortUuid)
}
export function qr(link:string) {
 if (!isHappCryptoLink(link)) throw new Error('Expected an encrypted Happ subscription link')
 // One intrinsic SVG pixel per module lets the page display whole-pixel modules at every size.
 const svg = renderSVG(link,{border:6,pixelSize:1})
  .replace(/viewBox="0 0 (\d+) (\d+)"/,'$& width="$1" height="$2" shape-rendering="crispEdges"')
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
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

export function isHappCryptoLink(value: unknown): value is string {
 return typeof value === 'string' && /^happ:\/\/crypt[345]\/+[A-Za-z0-9+_=-][A-Za-z0-9+/_=-]*$/.test(value)
}

export async function encryptHappLink(subscriptionUrl: string): Promise<string> {
 if (new URL(subscriptionUrl).protocol !== 'https:') throw new Error('Expected an HTTPS subscription URL')

 const response = await fetch('https://crypto.happ.su/api-v2.php', {
  method: 'POST',
  // The API accepts a JSON body but does not support the application/json CORS preflight.
  headers: { 'Content-Type': 'text/plain' },
  body: JSON.stringify({ url: subscriptionUrl }),
  credentials: 'omit',
  redirect: 'error',
  referrerPolicy: 'no-referrer',
  signal: AbortSignal.timeout(12000)
 })
 if (!response.ok) throw new Error('Happ link encryption failed')

 const { encrypted_link: link } = await response.json()
 if (!isHappCryptoLink(link)) throw new Error('Unexpected Happ link format')
 return link
}

export async function sendHappLinkToTv(code: string, link: string): Promise<void> {
 if (!/^[A-Z0-9]{5}$/.test(code) || !isHappCryptoLink(link)) throw new Error('Invalid TV import')

 const response = await fetch('https://check.happ.su/sendtv/' + code, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ data: btoa(link) }),
  credentials: 'omit',
  redirect: 'error',
  referrerPolicy: 'no-referrer',
  signal: AbortSignal.timeout(12000)
 })
 if (!response.ok) throw new Error('Happ TV import failed')

 const result = await response.json().catch(() => null)
 if (result === false || result?.success === false || result?.error) throw new Error('Happ TV import was rejected')
}
