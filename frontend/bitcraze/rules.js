const trafficUnits=['Б','КБ','МБ','ГБ','ТБ','ПБ','ЭБ']
const trafficNumberFormat=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2})

function formatTraffic(bytes){
 // Keep Remnawave's 1024-based quotas when choosing the display unit.
 let amount=Number(bytes)
 let unit=0
 while(amount>=1024&&unit<trafficUnits.length-1){
  amount/=1024
  unit++
 }
 return trafficNumberFormat.format(amount)+'\u00a0'+trafficUnits[unit]
}

function subscriptionState({premium,expiry,used,limit,status},now=Date.now()){
 const left=expiry-now
 const expired=left<=0||status==='EXPIRED'
 const blocked=status==='DISABLED'||status==='ON_HOLD'
 const capped=limit>0
 const exhausted=status==='LIMITED'||(capped&&used>=limit)
 const nearLimit=capped && BigInt(used)*5n>=BigInt(limit)*4n
 return {
  expired,blocked,exhausted,
  days:Math.max(0,Math.ceil(left/86400000)),
  connect:!blocked&&!expired&&!exhausted,
  renew:!blocked&&premium===true&&(expired||left<=3*86400000),
  options:!blocked&&premium===false&&(nearLimit||exhausted)
 }
}
