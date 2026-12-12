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
