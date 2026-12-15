/* Founder walkthrough: sign-in sheet and online sync. Runs BEFORE the page script.
   Flow: signed in -> fetch the saved bundle -> if it is newer than this device's copy, put it in place and reload once.
   Every save on the page also goes online (the assembler patches save() to call FWSync.push). */
(() => {
  const KEY = 'fw.design02', STAMP = 'fw.stamp', SKIP = 'fw.skipSignin';
  const S = window.FWSync;
  if (!S) return;                                         // no config yet: the page works exactly as before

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
  .fw-note{font:15px var(--sans);color:var(--pen-2);margin-top:18px}
  .fw-who{position:fixed;top:52px;right:var(--m);z-index:60;font:14px var(--sans);color:var(--dim)}
  .fw-who button{font:inherit;color:var(--dim);background:none;border:0;text-decoration:underline;cursor:pointer;margin-left:8px}`;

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

  function badge(user) {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const b = document.createElement('div'); b.className = 'fw-who';
    b.innerHTML = `Saved online as ${user.email.replace(/</g, '')}<button type="button">Sign out</button>`;
    b.querySelector('button').addEventListener('click', async () => { await S.signOut(); location.reload(); });
    document.body.appendChild(b);
  }

  window.FWStamp = () => { try { localStorage.setItem(STAMP, new Date().toISOString()); } catch (e) {} };

  document.addEventListener('DOMContentLoaded', async () => {
    const user = await S.session();
    if (!user) { if (!sessionStorage.getItem(SKIP)) sheet(); return; }
    badge(user);
    const remote = await S.pull();
    const localAt = localStorage.getItem(STAMP) || '';
    if (remote && remote.updated_at > localAt && !sessionStorage.getItem('fw.pulled')) {
      localStorage.setItem(KEY, JSON.stringify(remote.state));
      localStorage.setItem(STAMP, remote.updated_at);
      sessionStorage.setItem('fw.pulled', '1');
      location.reload();
    } else if (!remote) {
      try { S.push(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
    }
  });
})();
