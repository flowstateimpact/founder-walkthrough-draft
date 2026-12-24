/* Founder walkthrough: sign-in sheet and online sync. Runs BEFORE the page script.
   Flow: signed in -> fetch the saved bundle -> if it is newer than this device's copy, put it in place and reload once.
   Every save on the page also goes online (the assembler patches save() to call FWSync.push). */
(() => {
  const KEY = 'fw.design02', STAMP = 'fw.stamp', SKIP = 'fw.skipSignin';
  const S = window.FWSync;

  // "Your plan so far": always on the page, signed in or not, connected or not. The signed-in line joins it.
  const barCss = `
  .fw-who{position:fixed;top:52px;right:var(--m);z-index:60;display:flex;align-items:baseline;gap:18px;flex-wrap:wrap;justify-content:flex-end;font:14px var(--sans);color:var(--dim)}
  .fw-who button{font:inherit;color:var(--dim);background:none;border:0;text-decoration:underline;cursor:pointer;margin-left:8px}
  .fw-plan{font:500 15px var(--sans);color:var(--white);text-decoration:none;border-bottom:1px solid var(--hair);padding-bottom:2px;transition:border-color .2s}
  .fw-plan:hover,.fw-plan:focus-visible{border-bottom-color:var(--white)}
  @media (max-width:760px){.fw-who{top:auto;bottom:calc(64px + env(safe-area-inset-bottom));right:var(--m);gap:12px}.fw-who .fw-mail{display:none}}`;
  let bar = null;
  function planBar() {
    if (bar) return bar;
    const st = document.createElement('style'); st.textContent = barCss; document.head.appendChild(st);
    bar = document.createElement('div'); bar.className = 'fw-who';
    const a = document.createElement('a'); a.className = 'fw-plan'; a.href = 'your-firm.html';
    a.textContent = ((window.FWReportLines || {}).walkthrough || {}).plan_link || '';
    bar.appendChild(a); document.body.appendChild(bar);
    return bar;
  }
  document.addEventListener('DOMContentLoaded', planBar);
  // Saves made while the page starts (opening on a step link counts the visit and saves) must not stamp this device
  // as newer or go online before the saved copy is checked: on a fresh device that wiped the founder's saved row.
  // Until the check below has run, saves stay on this device only.
  let ready = !S;
  window.FWStamp = () => { if (!ready) return; try { localStorage.setItem(STAMP, new Date().toISOString()); } catch (e) {} };
  if (!S) return;
  const rawPush = S.push, rawPushNow = S.pushNow;
  S.push = st => { if (ready) rawPush(st); };
  if (rawPushNow) S.pushNow = st => ready ? rawPushNow(st) : Promise.resolve();
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };                                         // no config yet: the page works exactly as before, plan link included

  const css = `
  .fw-veil{position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:rgba(11,11,11,.82);backdrop-filter:blur(3px)}
  .fw-card{box-sizing:border-box;width:min(520px,calc(100vw - 32px));background:var(--bone);color:var(--pen);padding:clamp(28px,5vw,48px);
    box-shadow:0 30px 60px rgba(0,0,0,.55),0 2px 0 var(--bone-3);transform:rotate(-.6deg);
    background-image:repeating-linear-gradient(transparent 0 37px,var(--pen-hair) 37px 38px);background-position:0 92px}
  .fw-card h2{font-family:var(--serif);font-size:clamp(30px,4.4vw,44px);line-height:1.05;margin:0 0 14px}
  .fw-card p{font-family:var(--sans);font-size:18px;line-height:1.5;margin:0 0 22px;color:var(--pen-2)}
  .fw-card input{width:100%;font:19px var(--sans);padding:12px 0;border:0;border-bottom:2px solid var(--pen);background:transparent;color:var(--pen);outline:none}
  .fw-card input:focus{border-bottom-color:var(--accent)}
  .fw-row{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-top:26px}
  .fw-go{font:600 17px var(--sans);background:var(--accent);color:var(--ink);border:0;padding:14px 22px;cursor:pointer}
  .fw-go:hover{background:var(--accent-deep);color:var(--white)}
  .fw-skip{font:16px var(--sans);background:none;border:0;color:var(--pen-2);text-decoration:underline;cursor:pointer;padding:0}
  .fw-note{font:15px var(--sans);color:var(--pen-2);margin-top:18px}`;

  function sheet() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const v = document.createElement('div'); v.className = 'fw-veil';
    v.innerHTML = `<form class="fw-card" novalidate>
      <h2>Your work, kept for you</h2>
      <p>Sign in with your email and your answers follow you to any phone or laptop. We send a link; tap it and you are in. No password.</p>
      <label for="fw-mail" class="fw-note" style="display:block;margin:0">Email</label>
      <input id="fw-mail" type="email" autocomplete="email" required>
      <div class="fw-row"><button class="fw-go" type="submit">Send my link</button>
      <button class="fw-skip" type="button">Look around first</button></div>
      <div class="fw-note" aria-live="polite">Your answers are stored securely and read only by you and the FlowStãte team working with you.</div>
    </form>`;
    const f = v.querySelector('form'), note = v.querySelector('[aria-live]');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const mail = f.querySelector('input').value.trim();
      if (!/^\S+@\S+\.\S+$/.test(mail)) { note.textContent = 'That email does not look complete.'; return; }
      note.textContent = 'Sending...';
      const err = await S.signIn(mail);
      note.textContent = err ? 'It did not send: ' + err : 'Sent. Open the email on this device and tap the link.';
    });
    v.querySelector('.fw-skip').addEventListener('click', () => { sessionStorage.setItem(SKIP, '1'); v.remove(); });
    document.body.appendChild(v);
  }

  window.FWSignIn = () => { if (!document.querySelector('.fw-veil')) sheet(); };   // the refused page's sign-in button

  function badge(user) {
    const b = document.createElement('span'); b.className = 'fw-mail';
    b.innerHTML = `Saved online as ${user.email.replace(/</g, '')}<button type="button">Sign out</button>`;
    b.querySelector('button').addEventListener('click', async () => { await S.signOut(); location.reload(); });
    planBar().prepend(b);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const user = await S.session();
    if (!user) { ready = true; if (!sessionStorage.getItem(SKIP)) sheet(); return; }
    badge(user);
    const remote = await S.pull();
    const localAt = localStorage.getItem(STAMP) || '';
    if (remote && remote.updated_at > localAt && !sessionStorage.getItem('fw.pulled')) {
      localStorage.setItem(KEY, JSON.stringify(remote.state));
      localStorage.setItem(STAMP, remote.updated_at);
      sessionStorage.setItem('fw.pulled', '1');
      location.reload();
      return;
    }
    ready = true;
    if (!remote) rawPush(local());                       // first save of this founder's row
    else if (localAt && localAt > remote.updated_at) rawPush(local());   // this device really was newer (stamped only by real saves)
  });
})();
