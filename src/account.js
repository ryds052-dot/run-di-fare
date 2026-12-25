// Player accounts, kept in Supabase. Setup steps are in accounts/README.md.
// Everything here is off until ACCOUNTS.URL and ACCOUNTS.KEY are filled in in src/config.js.
import { CONFIG } from './config.js';

const AUTH = 'yr-auth',
  PKCE = 'yr-pkce';
const authStore = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
let session = authStore.get(AUTH),
  renewing = null;
const keepSession = (s) => {
  session = s?.access_token
    ? { access: s.access_token, refresh: s.refresh_token, until: Date.now() + (s.expires_in - 60) * 1000 }
    : null;
  authStore.set(AUTH, session);
};
/** Resolves to { status, data }. Status 0 means it never arrived. */
async function supa(path, body, token) {
  const stop = new AbortController(),
    t = setTimeout(() => stop.abort(), 10000);
  try {
    const r = await fetch(CONFIG.ACCOUNTS.URL + path, {
      method: 'POST',
      signal: stop.signal,
      headers: {
        apikey: CONFIG.ACCOUNTS.KEY,
        'content-type': 'application/json',
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body ?? {}),
    });
    return { status: r.status, data: await r.json().catch(() => null) };
  } catch {
    return { status: 0, data: null };
  } finally {
    clearTimeout(t);
  }
}
async function freshToken() {
  if (!session) return null;
  if (Date.now() < session.until) return session.access;
  renewing ??= supa('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh }).then((r) => {
    renewing = null;
    if (r.status === 200) keepSession(r.data);
    else if (r.status >= 400 && r.status < 500 && r.status !== 429) keepSession(null); // signed out elsewhere
  });
  await renewing;
  return session && Date.now() < session.until ? session.access : null;
}
const rpc = async (name, args, open) => {
  const token = await freshToken();
  if (!token && !open) return null;
  const r = await supa('/rest/v1/rpc/' + name, args, token);
  return r.status === 200 ? r.data : null;
};
const b64url = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export const account = {
  on: !!(CONFIG.ACCOUNTS.URL && CONFIG.ACCOUNTS.KEY),
  me: null, // { nickname, place, news_since, offers_since } once signed up
  email: '',
  get signedIn() {
    return this.on && !!session;
  },
  /** Emails a code. Returns '' or what went wrong. */
  async sendCode(email) {
    const r = await supa('/auth/v1/otp', { email, create_user: true });
    return r.status === 200 ? '' : r.status === 429 ? 'wait' : r.status === 0 ? 'offline' : 'email';
  },
  async useCode(email, token) {
    const r = await supa('/auth/v1/verify', { type: 'email', email, token });
    if (r.status !== 200 || !r.data?.access_token)
      return r.status === 0 ? 'offline' : r.status === 429 ? 'wait' : 'code';
    keepSession(r.data);
    return '';
  },
  /** Leaves for Google, which comes back to this page with ?code= in the address. */
  async google() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    authStore.set(PKCE, verifier);
    location.href = `${CONFIG.ACCOUNTS.URL}/auth/v1/authorize?${new URLSearchParams({
      provider: 'google',
      redirect_to: location.origin + location.pathname,
      code_challenge: b64url(new Uint8Array(hash)),
      code_challenge_method: 's256',
    })}`;
  },
  /** Finishes a Google sign-in. Returns null if this page load isn't one, or whether it worked. */
  async returning() {
    const verifier = this.on && authStore.get(PKCE),
      q = new URLSearchParams(location.search);
    if (!verifier || !(q.has('code') || q.has('error'))) return null;
    authStore.set(PKCE, null);
    history.replaceState(null, '', location.pathname);
    if (!q.has('code')) return false;
    const r = await supa('/auth/v1/token?grant_type=pkce', { auth_code: q.get('code'), code_verifier: verifier });
    if (r.status === 200) keepSession(r.data);
    return r.status === 200;
  },
  /** Loads the player's details. False if they couldn't be reached. */
  async load() {
    const d = await rpc('my_data');
    if (!d) return false;
    this.me = d.profile;
    this.email = d.email;
    return true;
  },
  saveProfile: (p) => rpc('save_profile', p),
  savePlay: (day, score, stamps) => rpc('save_play', { day, score, stamps }),
  board: (day) => rpc('board', { day }, true),
  everything: () => rpc('my_data'),
  async signOut() {
    const token = session?.access;
    keepSession(null);
    this.me = null;
    this.email = '';
    if (token) await supa('/auth/v1/logout?scope=local', {}, token);
  },
  async remove() {
    const r = await rpc('delete_me');
    if (!r?.ok) return false;
    keepSession(null);
    this.me = null;
    this.email = '';
    return true;
  },
};
