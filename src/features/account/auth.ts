export const accountReturnUrl = new URL('./', window.location.href).href

export const isAuthReturn = (() => {
  const url = new URL(window.location.href)
  const fragment = new URLSearchParams(url.hash.slice(1))
  return url.searchParams.has('code') || url.searchParams.has('error_code') ||
    fragment.has('error_code') || fragment.has('access_token')
})()

export function openAccountAfterAuth() {
  const url = new URL(window.location.href)
  for (const name of ['code', 'sb_flow_id', 'error', 'error_code', 'error_description']) url.searchParams.delete(name)
  // Route to Account without retaining any auth response parameters in the address.
  url.hash = 'account'
  window.history.replaceState(window.history.state, '', url)
}

export function authErrorMessage(reason: unknown) {
  if (!(reason instanceof Error)) return 'Something went wrong. Please try again.'
  const code = 'code' in reason ? reason.code : undefined
  switch (code) {
    case 'invalid_credentials': return 'Check your email and password, or reset your password.'
    case 'email_not_confirmed': return 'Confirm your email using the link in your inbox, then sign in.'
    case 'over_email_send_rate_limit': return 'Too many emails requested. Wait a little before trying again.'
    case 'email_address_not_authorized': return 'This email address can’t receive account links from this app yet.'
    case 'weak_password': return reason.message
    default: return reason.message
  }
}
