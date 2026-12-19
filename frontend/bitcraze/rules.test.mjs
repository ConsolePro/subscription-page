import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {test} from 'node:test'
const {subscriptionState:fn,formatTraffic}=runInNewContext(
 readFileSync(new URL('./rules.js',import.meta.url),'utf8')+';({subscriptionState,formatTraffic})'
)
const day=86400000
for (const [premium,ms,used,status,expected] of [
 [true,4*day,0,'ACTIVE','C'],[true,3*day+1,0,'ACTIVE','C'],
 [true,3*day,0,'ACTIVE','CR'],[true,1,0,'ACTIVE','CR'],
 [true,0,0,'ACTIVE','R'],[true,-1,0,'EXPIRED','R'],
 [false,day,7999,'ACTIVE','C'],[false,day,8000,'ACTIVE','CF'],
 [false,day,9999,'ACTIVE','CF'],[false,day,10000,'LIMITED','F'],
 [false,day,10001,'ACTIVE','F'],[true,day,0,'DISABLED',''],
 [false,day,9000,'ON_HOLD',''],[null,day,9000,'ACTIVE','C'],
 [false,day,0,'LIMITED','F']
]){
 test([premium,ms,used,status].join('/'),()=>{
  const r=fn({premium,expiry:new Date(ms),used:BigInt(used),limit:premium?0n:10000n,status},0)
  assert.equal((r.connect?'C':'')+(r.renew?'R':'')+(r.options?'F':''),expected)
 })
}
const classify=runInNewContext(readFileSync(new URL('./settings.js',import.meta.url),'utf8')+';isPremium')
for (const [title,limit,expected] of [
 ['BitCraze Premium','500',true],['BitCraze Free','0',false],
 ['Subscription','0',true],['Subscription','500',false]
])test('plan '+title+' '+limit,()=>assert.equal(classify({trafficLimitBytes:limit},title),expected))

const kibibyte=1024n
for(const [bytes,expected] of [
 [0n,'0\u00a0Б'],
 [1023n,'1\u00a0023\u00a0Б'],
 [450n*kibibyte,'450\u00a0КБ'],
 [1536n,'1,5\u00a0КБ'],
 [3n*kibibyte**2n,'3\u00a0МБ'],
 [300n*kibibyte**3n,'300\u00a0ГБ'],
 [kibibyte**4n,'1\u00a0ТБ'],
 [2n*kibibyte**5n,'2\u00a0ПБ'],
 [kibibyte**6n,'1\u00a0ЭБ']
])test('format traffic '+bytes,()=>assert.equal(formatTraffic(bytes),expected))
