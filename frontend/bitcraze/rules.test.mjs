import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {test} from 'node:test'
const fn=runInNewContext(readFileSync(new URL('./rules.js',import.meta.url),'utf8')+';subscriptionState')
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
