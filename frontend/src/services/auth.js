// Staff sign-in with Supabase Auth. The password goes straight to Supabase and
// never to our own server.

// Both values are public by design. The publishable key only identifies the
// project: our API still checks every request against the staff list.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://rfodbifzewofxbhtzzkp.supabase.co'
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_QK03cqTY86Q95omIftHy-A_5LRdgOHx'

// sessionStorage survives a refresh but is cleared when the tab closes.
const KEY = 'dw.staffSession'

export class SignInError extends Error {
  constructor(code) {
    super(code)
    this.code = code // 'invalid' | 'too_many' | 'unreachable'
  }
}

async function call(path, body, accessToken) {
  let response
  try {
    response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
      method: 'POST',
      signal: AbortSignal.timeout(20_000),
      headers: {
        apikey: PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: JSON.stringify(body ?? {}),
    })
  } catch {
    throw new SignInError('unreachable')
  }
  if (response.status === 429) throw new SignInError('too_many')
  if (response.status >= 500 || response.status === 401) throw new SignInError('unreachable')
  if (!response.ok) throw new SignInError('invalid')
  return response.status === 204 ? null : response.json()
}

function load() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY))
  } catch {
    return null
  }
}

let session = load()
let refreshing = null

function keep(tokens) {
  session = tokens && {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: Date.now() + tokens.expires_in * 1000,
  }
  try {
    if (session) sessionStorage.setItem(KEY, JSON.stringify(session))
    else sessionStorage.removeItem(KEY)
  } catch {
    /* storage unavailable: signed in until the page is refreshed */
  }
}

export const isSignedIn = () => session !== null

export async function signIn(email, password) {
  keep(await call('token?grant_type=password', { email, password }))
}

export async function signOut() {
  const token = session?.accessToken
  keep(null)
  // Also ends the session at Supabase. Signing out here works even if that fails.
  if (token) await call('logout?scope=local', null, token).catch(() => {})
}

// A valid token, renewed shortly before it expires. Null when signed out.
export async function getAccessToken() {
  if (!session) return null
  if (session.expiresAt - Date.now() > 60_000) return session.accessToken
  // Several requests may need a new token at once, but it can be renewed only once.
  const renewing = session
  refreshing ??= call('token?grant_type=refresh_token', { refresh_token: renewing.refreshToken })
    .then((tokens) => {
      // Ignore the answer if the person signed out while waiting.
      if (session === renewing) keep(tokens)
    })
    .catch((error) => {
      if (error.code !== 'invalid') throw error
      if (session === renewing) keep(null)
    })
    .finally(() => {
      refreshing = null
    })
  await refreshing
  return session?.accessToken ?? null
}
