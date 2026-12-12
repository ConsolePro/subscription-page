// Set baseSettings.metaTitle independently for each page config in Remnawave.
// Uses the same HTML response as the subscription, even if another tab changes the cookie.
const allowTrafficFallback = true
function isPremium(user, metaTitle) {
 const title = String(metaTitle || '').trim().toLowerCase()
 if(title === 'bitcraze premium') return true
 if(title === 'bitcraze free') return false
 return allowTrafficFallback ? BigInt(user.trafficLimitBytes) === 0n : null
}
