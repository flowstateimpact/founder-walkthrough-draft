/* Founder walkthrough: online saving layer.
   Needs the supabase-js UMD file loaded first (to be copied into the site, not linked from a CDN).
   Only the public anon key ever goes in the page; the service key never leaves the Mac. */
(() => {
  const CFG = window.FW_CONNECT || {};            // { url, anonKey }
  if (!CFG.url || !CFG.anonKey || !window.supabase) { window.FWSync = null; return; }
  const sb = window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, detectSessionInUrl: true } });
  let timer = null, user = null;

  async function session() {
    const { data } = await sb.auth.getSession();
    user = data.session ? data.session.user : null;
    return user;
  }

  async function signIn(email) {                  // emails a one-tap sign-in link
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    return error ? error.message : null;
  }

  async function signOut() { await sb.auth.signOut(); user = null; }

  async function pull() {                         // the saved bundle, or null
    if (!user) return null;
    const { data, error } = await sb.from('answers').select('state,updated_at').eq('user_id', user.id).maybeSingle();
    if (error) { console.warn('pull', error.message); return null; }
    return data;
  }

  function push(state) {                          // debounced; localStorage stays the offline copy
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const { error } = await sb.from('answers').upsert({ user_id: user.id, email: user.email, state, updated_at: new Date().toISOString() });
      if (error) console.warn('push', error.message);
    }, 800);
  }

  async function allForTeam() {                   // team page only; RLS returns nothing to a client
    const { data, error } = await sb.from('answers').select('user_id,email,state,updated_at').order('updated_at', { ascending: false });
    return error ? [] : data;
  }

  function pushNow(state) {                       // immediate save, for leaving the page (chapter eight done); resolves either way
    if (!user) return Promise.resolve();
    clearTimeout(timer);
    return sb.from('answers').upsert({ user_id: user.id, email: user.email, state, updated_at: new Date().toISOString() })
      .then(({ error }) => { if (error) console.warn('push', error.message); }, () => {});
  }

  async function pullFor(userId) {                // one founder's row, read only: RLS returns it to that founder or to the team
    if (!user || !userId) return null;
    const { data, error } = await sb.from('answers').select('user_id,email,state,updated_at').eq('user_id', userId).maybeSingle();
    if (error) { console.warn('pullFor', error.message); return null; }
    return data;
  }

  async function amTeam() {                       // the "team self read" rule lets a member see their own team row
    if (!user) return false;
    const { data, error } = await sb.from('team').select('user_id').eq('user_id', user.id).maybeSingle();
    return !error && !!data;
  }

  window.FWSync = { session, signIn, signOut, pull, push, pushNow, pullFor, amTeam, allForTeam, client: sb };
})();
