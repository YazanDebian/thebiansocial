/* Connects the Studio page to Supabase: sign-in, live data, saving and downloads. */
(function () {
  const cfg = window.STUDIO_CONFIG || {};
  let client = null, ready;
  const listeners = {};           // collection -> [callbacks]
  const cache = {};               // collection -> docs

  function css() {
    const s = document.createElement('style');
    s.textContent = `.gate{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:#f4f6fa;padding:24px}
.gate form{width:100%;max-width:360px;background:#fff;border:1px solid #e2e7f0;border-radius:18px;padding:28px 24px;box-shadow:0 10px 30px rgba(10,26,51,.08);font:16px/1.5 Inter,system-ui,sans-serif;color:#0a1a33}
.gate img{width:190px;display:block;margin:0 auto 6px}.gate p{margin:0 0 20px;text-align:center;color:#66758f;font-size:14px}
.gate label{display:block;font-size:13px;font-weight:600;margin:12px 0 6px}
.gate input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px 14px;border:1px solid #d5dce8;border-radius:12px;background:#fff;color:#0a1a33}
.gate input:focus{outline:3px solid rgba(30,79,216,.25);border-color:#1e4fd8}
.gate button{width:100%;margin-top:20px;min-height:48px;border:0;border-radius:12px;background:#1e4fd8;color:#fff;font:inherit;font-weight:600;cursor:pointer}
.gate .err{color:#d9363e;font-size:14px;margin-top:12px;text-align:center;min-height:1em}`;
    document.head.appendChild(s);
  }

  function gate(msg) {
    return new Promise(resolve => {
      css();
      const g = document.createElement('div'); g.className = 'gate';
      g.innerHTML = `<form><img src="media/logo.png" alt="Thebian Oils"><p>Marketing Studio</p>
        <label for="ge">Email</label><input id="ge" type="email" autocomplete="username" required>
        <label for="gp">Password</label><input id="gp" type="password" autocomplete="current-password" required>
        <button type="submit">Sign in</button><div class="err"></div></form>`;
      document.body.appendChild(g);
      const f = g.querySelector('form'), err = g.querySelector('.err');
      if (msg) err.textContent = msg;
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.textContent = '';
        const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Signing in…';
        const { error } = await client.auth.signInWithPassword({ email: f.ge.value.trim(), password: f.gp.value });
        b.disabled = false; b.textContent = 'Sign in';
        if (error) { err.textContent = 'Wrong email or password'; return; }
        g.remove(); resolve(true);
      });
    });
  }

  // Content (posts, captions, videos, plan) comes from data/studio.json in the repo.
  // Supabase only keeps what you do on the site: approvals, ticks, decisions and notes.
  const STATE = ['status', 'done', 'decision', 'updated', 'notes', 'date', 'time', 'dateISO', 'schedAt'];
  const SCHED = ['date', 'time', 'dateISO', 'schedAt'];
  let base = null;
  async function getBase() {
    if (!base) base = fetch('data/studio.json?v=' + Date.now(), { cache: 'no-store' }).then(r => r.json());
    return base;
  }
  function mergeNotes(a, b) {
    const seen = new Set(), out = [];
    [...(a || []), ...(b || [])].forEach(n => { const k = n.at + '|' + n.text; if (!seen.has(k)) { seen.add(k); out.push(n); } });
    return out.sort((x, y) => String(x.at).localeCompare(String(y.at)));
  }
  async function load(col) {
    const [b, res] = await Promise.all([getBase(), client.from('studio_docs').select('id,data').eq('collection', col)]);
    if (res.error) { showErr(res.error); throw res.error; }
    const state = {}; res.data.forEach(r => { state[r.id] = r.data || {}; });
    const docs = (b[col] || []).map(d => {
      const st = state[d.id] || {}, out = Object.assign({}, d);
      const siteNewer = (st.schedAt || '') >= (d.schedAt || '');   // a later change wins, from the site or from Claude
      STATE.forEach(k => { if (k === 'notes') { if (st.notes) out.notes = mergeNotes(d.notes, st.notes); } else if (SCHED.includes(k)) { if (siteNewer && k in st) out[k] = st[k]; } else if (k in st) out[k] = st[k]; });
      return out;
    });
    cache[col] = docs.map(d => { const { id, ...rest } = d; return { id, data: () => rest }; });
    (listeners[col] || []).forEach(fn => fn({ docs: cache[col] }));
    const n = document.getElementById('studio-notice'); if (n) n.remove();
  }

  function showErr(e) {
        const msg = String(e && (e.message || e.code) || '');
    let t = 'Could not load the studio: ' + msg;
    if (msg === 'empty') t = 'You are signed in, but there is no data yet. Run studio.sql in this Supabase project (SQL Editor), then refresh.';
    else if (/does not exist|42P01|schema cache/i.test(msg)) t = 'The studio table is missing. Run studio.sql in this Supabase project (SQL Editor), then refresh.';
    else if (/api key|apikey|JWT|401/i.test(msg)) t = 'Supabase rejected the key. Check the key in config.js.';
    let d = document.getElementById('studio-notice');
    if (!d) { d = document.createElement('div'); d.id = 'studio-notice';
      d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;background:#fff;border:1px solid #e2e7f0;border-left:4px solid #d9363e;border-radius:12px;padding:14px 16px;font:15px/1.45 Inter,system-ui,sans-serif;color:#0a1a33;box-shadow:0 8px 24px rgba(10,26,51,.12)';
      document.body.appendChild(d); }
    d.textContent = t;
  }

  async function init() {
    if (!window.supabase || !cfg.url || !cfg.anonKey) {
      document.addEventListener('DOMContentLoaded', () => {});
      setTimeout(() => { const m = document.getElementById('main'); if (m) m.innerHTML = '<div class="box empty">Add your Supabase URL and anon key in config.js.</div>'; }, 0);
      return null;
    }
    client = window.supabase.createClient(cfg.url, cfg.anonKey);
    const { data: { session } } = await client.auth.getSession();
    if (!session) await gate();
    // live updates from other devices
    client.channel('studio').on('postgres_changes', { event: '*', schema: 'public', table: 'studio_docs' },
      p => { const col = (p.new && p.new.collection) || (p.old && p.old.collection); if (col && listeners[col]) load(col).catch(() => {}); }).subscribe();
    setInterval(() => Object.keys(listeners).forEach(c => load(c).catch(() => {})), 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) base = null; if (!document.hidden) Object.keys(listeners).forEach(c => load(c).catch(() => {})); });
    return db;
  }

  const db = {
    collection(col) {
      return {
        onSnapshot(fn, onErr) {
          (listeners[col] = listeners[col] || []).push(fn);
          load(col).catch(e => onErr && onErr(e));
          return () => { listeners[col] = listeners[col].filter(f => f !== fn); };
        }
      };
    },
    doc(path) {
      const [col, id] = path.split('/');
      return {
        async update(patch) {
          const { data: rows, error: e1 } = await client.from('studio_docs').select('data').eq('collection', col).eq('id', id);
          if (e1) throw e1;
          const cur = (rows[0] && rows[0].data) || {}, next = {};
          STATE.forEach(k => { if (k in cur) next[k] = cur[k]; if (k in patch) next[k] = patch[k]; });
          const { error } = await client.from('studio_docs').upsert({ collection: col, id, data: next, updated_at: new Date().toISOString() });
          if (error) throw error;
          load(col).catch(() => {});
        }
      };
    }
  };

  const downloads = {
    async save({ filename, data }) {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
      const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return { status: 'saved' };
    }
  };

  window.claude = {
    use(name) {
      if (name === 'db') return ready || (ready = init());
      if (name === 'downloads') return Promise.resolve(downloads);
      return Promise.resolve(null);
    }
  };
  window.studioSignOut = async () => { if (client) { await client.auth.signOut(); location.reload(); } };
})();
