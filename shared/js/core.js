/* core.js — API client, cache SWR, router "halaman hidup", UI kit, shell, offline queue.
   Global tunggal: window.App. Konfigurasi: window.APP_CONFIG = { API_URL, PORTAL } (dari config.js + halaman portal). */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const App = window.App = { cfg: CFG, portal: CFG.PORTAL || 'siswa', views: {}, state: {}, VER: 'v1' };
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  App.$ = $; App.$$ = $$;

  /* ---------- util ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  App.esc = esc;
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  App.hari = HARI; App.bulan = BLN;
  App.tgl = (s, pendek) => { if (!s) return '–'; const p = String(s).slice(0, 10).split('-'); if (p.length < 3) return s; return pendek ? `${+p[2]} ${BLN[+p[1] - 1].slice(0, 3)} ${p[0]}` : `${+p[2]} ${BLN[+p[1] - 1]} ${p[0]}`; };
  App.tglHari = s => { if (!s) return '–'; const d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return `${HARI[d.getDay()]}, ${App.tgl(s)}`; };
  App.jam = s => { s = String(s || ''); const m = s.match(/(\d{2}):(\d{2})/); return m ? m[1] + ':' + m[2] : '–'; };
  App.today = () => new Date(Date.now() + (App.state.offsetMs || 0) + 7 * 3600e3).toISOString().slice(0, 10);
  App.nowWib = () => new Date(Date.now() + (App.state.offsetMs || 0) + 7 * 3600e3).toISOString().slice(11, 16);
  App.pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0;
  App.fmtNum = (n, d) => (n == null || n === '' || isNaN(n)) ? '–' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: d == null ? 1 : d });
  App.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 200); }; };
  App.uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  App.hash = o => { const s = typeof o === 'string' ? o : JSON.stringify(o); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };

  /* ---------- storage (namespace per portal + pengguna + versi skema) ---------- */
  const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
  App.LS = LS;
  const ns = () => `ptj:${App.portal}:${App.VER}:${(App.state.user && App.state.user.id) || '_'}:`;
  App.store = { get(k, d) { const v = LS.get(ns() + k); try { return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { LS.set(ns() + k, JSON.stringify(v)); }, del(k) { LS.del(ns() + k); } };
  const tokKey = () => `ptj:${App.portal}:token`;
  App.token = () => LS.get(tokKey());
  App.setToken = t => t ? LS.set(tokKey(), t) : LS.del(tokKey());
  App.deviceId = () => { let d = LS.get('ptj:device'); if (!d) { d = App.uuid(); LS.set('ptj:device', d); } return d; };
  App.deviceName = () => { const u = navigator.userAgent; const os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'macOS' : 'Perangkat'; const b = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : /Firefox\//.test(u) ? 'Firefox' : 'Peramban'; return `${os} · ${b}`; };

  /* ---------- API ---------- */
  let inflight = 0; const bar = () => $('.syncbar');
  function progress(on) { const b = bar(); if (!b) return; if (on) { b.style.opacity = 1; b.style.width = '70%'; } else { b.style.width = '100%'; setTimeout(() => { b.style.opacity = 0; b.style.width = 0; }, 250); } }
  const online = () => navigator.onLine !== false;
  const waitOnline = () => online() ? Promise.resolve() : new Promise(r => addEventListener('online', r, { once: true }));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function rawPost(body, timeout) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), timeout || 30000);
    try {
      const r = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ac.signal, redirect: 'follow' });
      return await r.json();
    } finally { clearTimeout(to); }
  }
  /** api(action, data, {reqId, quiet, retry}) → respons {success,data,message,ms}. Tidak pernah melempar. */
  App.api = async function (action, data, o) {
    o = o || {}; const body = { action, data: data || {}, token: App.token(), reqId: o.reqId }; let lastErr;
    if (!o.quiet) { if (!inflight++) progress(true); }
    try {
      for (let i = 0; i <= (o.retry == null ? 2 : o.retry); i++) {
        try {
          await waitOnline();
          const t0 = performance.now(), res = await rawPost(body, o.timeout);
          res.rtt = Math.round(performance.now() - t0);
          if (res.code === 'AUTH') { App.onAuthLost && App.onAuthLost(res); return res; }
          if (res.code === 'BUSY' && i < 2) { await sleep(400 * (i + 1)); continue; }
          return res;
        } catch (e) { lastErr = e; await sleep(500 * (i + 1)); }
      }
      return { success: false, message: online() ? 'Server tidak merespons. Coba lagi.' : 'Tidak ada koneksi internet.', code: 'NET', data: null };
    } finally { if (!o.quiet && !--inflight) progress(false); }
  };
  /** Panggilan tulis: reqId tetap → aman diulang. Offline → masuk antrean (jika o.queue). */
  App.write = async function (action, data, o) {
    o = o || {}; const reqId = o.reqId || App.uuid();
    if (!online() && o.queue) { Queue.add({ action, data, reqId, label: o.label || action }); App.toast('Disimpan di antrean. Dikirim saat online.', 'warn'); return { success: true, queued: true, data: null }; }
    const r = await App.api(action, data, { reqId, retry: 2 });
    if (!r.success && r.code === 'NET' && o.queue) { Queue.add({ action, data, reqId, label: o.label || action }); App.toast('Koneksi terputus — masuk antrean.', 'warn'); return { success: true, queued: true, data: null }; }
    if (r.success) { App.invalidate(o.invalidate); softAt = Date.now() + 1; }   // data di menu lain mungkin ikut berubah → segarkan di latar
    return r;
  };
  App.batch = async function (calls) {
    const r = await rawBatch(calls); return r;
  };
  async function rawBatch(calls) {
    try { await waitOnline(); const r = await rawPost({ action: 'batch', token: App.token(), calls: calls.map(c => ({ action: c[0], data: c[1] || {} })) }, 30000); if (r.success) return r.data; } catch (e) { }
    return calls.map(() => ({ success: false, code: 'NET' }));
  }

  /* ---------- Antrean offline ---------- */
  const Queue = App.queue = {
    key: () => 'queue', list() { return App.store.get(this.key(), []); },
    add(it) { const l = this.list(); l.push(it); App.store.set(this.key(), l); this.badge(); },
    badge() { const n = this.list().length; $$('[data-queue-count]').forEach(e => { e.textContent = n; e.classList.toggle('hide', !n); }); },
    async flush() {
      if (this.busy || !online() || !App.token()) return; this.busy = true;
      try { let l = this.list(), sisa = [];
        for (const it of l) { const r = await App.api(it.action, it.data, { reqId: it.reqId, quiet: true, retry: 1 }); if (!r.success && r.code === 'NET') sisa.push(it); else if (!r.success && r.code !== 'AUTH') App.toast(`Gagal mengirim "${it.label}": ${r.message}`, 'bad'); }
        App.store.set(this.key(), sisa); this.badge(); if (l.length && sisa.length < l.length) { App.toast('Antrean terkirim.', 'ok'); App.refresh(); }
      } finally { this.busy = false; }
    }
  };
  addEventListener('online', () => { offlineBar(); Queue.flush(); });
  addEventListener('offline', offlineBar);
  function offlineBar() { let b = $('.offline-pill'); if (!online()) { if (!b) { b = document.createElement('div'); b.className = 'offline-pill'; b.textContent = 'Offline — data tersimpan akan dikirim saat tersambung'; document.body.prepend(b); } } else if (b) b.remove(); }

  /* ---------- SWR cache ---------- */
  let softAt = 0; const mem = {}, pend = {}, inv = [];   // inv: penanda "basi sejak" per awalan kunci — memaksa muat ulang walau salinan tersimpan (localStorage) masih dalam TTL
  /** swr(key, fetcher, {ttl detik, onData(data,fromCache), force}) — tampil dari cache instan, segarkan di latar bila lewat TTL. */
  App.swr = function (key, fetcher, o) {
    o = o || {}; const ttl = (o.ttl == null ? 60 : o.ttl) * 1000, sk = 'c:' + key;
    let ent = mem[key] || (mem[key] = App.store.get(sk, null)), basi = null;
    const staleAt = inv.reduce((m, x) => key.indexOf(x.p) === 0 ? Math.max(m, x.t) : m, 0);
    if (ent && ent.t <= staleAt) { basi = ent; ent = null; delete mem[key]; }   // diinvalidasi oleh penulisan: jangan tampilkan salinan lama
    const lunak = ent && !/^(master\.meta|ref\.|config\.publik|laporan\.daftar)/.test(key) && ent.t <= softAt;   // ada penulisan sejak salinan ini: tampilkan dulu, segarkan di latar
    const fresh = ent && !lunak && (Date.now() - ent.t) < ttl && !o.force;
    if (ent && o.onData) o.onData(ent.d, true);
    if (fresh) return Promise.resolve(ent.d);
    if (pend[key]) return pend[key];
    return pend[key] = Promise.resolve(fetcher()).then(res => {
      delete pend[key];
      if (res && res.success === false) { if (!ent && basi && o.onData) o.onData(basi.d, true); else if (!ent && o.onError) o.onError(res); return ent ? ent.d : null; }
      const d = res && res.success !== undefined ? res.data : res, same = ent && App.hash(ent.d) === App.hash(d);
      mem[key] = { t: Date.now(), d }; try { App.store.set(sk, mem[key]); } catch (e) { }
      if (o.onData && !same) o.onData(d, false);
      return d;
    }).catch(e => { delete pend[key]; if (!ent && basi && o.onData) { o.onData(basi.d, true); return basi.d; } return ent ? ent.d : null; });
  };
  /** Ambil data endpoint dengan SWR: App.get('jadwal.hari_ini', {tgl}, {ttl, onData}). */
  App.get = (action, data, o) => App.swr(action + ':' + JSON.stringify(data || {}), () => App.api(action, data, { quiet: !!(o && o.quiet) }), o);
  App.invalidate = pref => { const t = Date.now() + 1; if (!pref) { inv.push({ p: '', t }); Object.keys(mem).forEach(k => delete mem[k]); } else [].concat(pref).forEach(p => { inv.push({ p, t }); Object.keys(mem).forEach(k => { if (k.indexOf(p) === 0) delete mem[k]; }); }); if (inv.length > 200) inv.splice(0, 100); };
  App.purgeCache = () => { inv.push({ p: '', t: Date.now() + 1 }); Object.keys(mem).forEach(k => delete mem[k]); };

  /* ---------- Ikon (sprite inline hasil build) ---------- */
  App.hasRole = (...r) => !!(App.state.user && r.some(x => App.state.user.role.indexOf(x) >= 0));
  App.ic = (n, c) => `<svg class="i ${c || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  /* ---------- DOM helper & UI kit ---------- */
  App.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(k => { const v = attrs[k]; if (v == null || v === false) return; if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v); });
    kids.flat().forEach(c => c != null && el.append(c.nodeType ? c : document.createTextNode(c)));
    return el;
  };
  App.html = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
  App.toast = function (msg, tipe) { let w = $('#toasts'); if (!w) { w = App.h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.append(w); } const t = App.h('div', { class: 'toast ' + (tipe || '') }, msg); w.append(t); setTimeout(() => t.remove(), tipe === 'bad' ? 5000 : 2800); };
  App.badge = function (status) {
    const m = { Hadir: 'ok', Selesai: 'ok', Final: 'ok', Disetujui: 'ok', Aktif: 'ok', Terverifikasi: 'ok', Lunas: 'ok', Tuntas: 'ok', Terlambat: 'warn', Menunggu: 'warn', Draf: 'warn', Proses: 'info', Diproses: 'info', Izin: 'info', Sakit: 'info', Dispensasi: 'info', Alpa: 'bad', Ditolak: 'bad', Mendesak: 'bad', Dibatalkan: 'bad', 'Belum Tuntas': 'bad', Dicabut: 'bad' };
    return `<span class="badge b-${m[status] || 'mute'}">${esc(status)}</span>`;
  };
  App.skeleton = (n, h) => Array.from({ length: n || 3 }, () => `<div class="sk" style="height:${h || 56}px;margin-bottom:10px"></div>`).join('');
  App.empty = (ikon, judul, teks, aksi) => `<div class="empty"><div class="ico">${App.ic(ikon || 'inbox', 's24')}</div><h3>${esc(judul)}</h3><p class="sm">${esc(teks || '')}</p>${aksi || ''}</div>`;
  App.modal = function (html, o) {
    o = o || {}; const ovl = App.h('div', { class: 'ovl', role: 'dialog', 'aria-modal': 'true' }), box = App.h('div', { class: 'modal ' + (o.wide ? 'wide' : '') });
    if (typeof html === 'string') box.innerHTML = html; else box.append(html); ovl.append(box); document.body.append(ovl);
    const close = v => { ovl.remove(); document.removeEventListener('keydown', kd); o.onClose && o.onClose(v); }; const kd = e => e.key === 'Escape' && close();
    ovl.addEventListener('mousedown', e => { if (e.target === ovl && !o.sticky) close(); }); document.addEventListener('keydown', kd);
    box.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => close(b.dataset.close)));
    ovl.close = close; return ovl;
  };
  App.confirm = (judul, teks, o) => new Promise(res => { o = o || {}; const m = App.modal(`<h2>${esc(judul)}</h2><p class="muted mt8">${esc(teks || '')}</p><div class="row mt16" style="justify-content:flex-end"><button class="btn" data-close="0">${esc(o.batal || 'Batal')}</button><button class="btn ${o.bahaya ? 'bad' : 'pri'}" data-close="1">${esc(o.ya || 'Ya, lanjutkan')}</button></div>`, { onClose: v => res(v === '1') }); });
  /** Tombol dengan status memuat: await App.busy(btn, async()=>...) */
  App.busy = async (btn, fn) => { if (!btn) return fn(); if (btn.disabled) return; const t = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="sk" style="width:60px;height:14px;display:inline-block"></span>'; try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = t; } };
  App.field = (id, label, o) => { o = o || {}; return `<div class="fld"><label for="${id}">${esc(label)}</label>${o.area ? `<textarea class="inp" id="${id}" name="${id}" placeholder="${esc(o.ph || '')}" ${o.req ? 'required' : ''}>${esc(o.val || '')}</textarea>` : o.select ? `<select class="inp" id="${id}" name="${id}">${o.select.map(x => `<option value="${esc(x[0])}" ${String(x[0]) === String(o.val) ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select>` : `<input class="inp" id="${id}" name="${id}" type="${o.type || 'text'}" inputmode="${o.mode || ''}" placeholder="${esc(o.ph || '')}" value="${esc(o.val || '')}" autocomplete="${o.ac || 'off'}" ${o.req ? 'required' : ''} ${o.attr || ''}>`}<span class="err" data-err="${id}"></span></div>`; };
  App.formData = f => { const o = {}; new FormData(f).forEach((v, k) => o[k] = v); return o; };
  /** Tabel cepat: App.table(kolom[{k,t,r,fmt}], baris, {empty}) */
  App.table = (cols, rows, o) => { o = o || {}; if (!rows.length) return App.empty('table_rows', o.emptyTitle || 'Belum ada data', o.emptyText || ''); return `<div class="tbl-wrap"><table class="tbl ${o.dense ? 'dense' : ''}"><thead><tr>${cols.map(c => `<th class="${c.r ? 'r' : c.c ? 'c' : ''}">${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr data-i="${i}" ${o.click ? 'style="cursor:pointer"' : ''}>${cols.map(c => `<td class="${c.r ? 'r tnum' : c.c ? 'c' : ''}">${c.fmt ? c.fmt(r[c.k], r) : esc(r[c.k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };

  /* ---------- Router "halaman hidup" ---------- */
  /** App.route(nama,{title, nav?, render(el,ctx), show?(el,ctx), keep:true}); ctx = {args:[...], q:{...}} */
  App.route = (name, def) => { App.views[name] = def; };
  App.go = (path, replace) => { const h = '#/' + path.replace(/^#?\/?/, ''); if (location.hash === h) { App.refresh(); return; } if (replace) location.replace(h); else location.hash = h; };
  App.back = fb => { if (history.length > 1) history.back(); else App.go(fb || 'beranda'); };
  function parseHash() { const h = location.hash.replace(/^#\/?/, ''), [p, q] = h.split('?'), seg = p.split('/').filter(Boolean).map(decodeURIComponent); const qs = {}; (q || '').split('&').forEach(x => { if (x) { const [k, v] = x.split('='); qs[decodeURIComponent(k)] = decodeURIComponent(v || ''); } }); return { name: seg[0] || '', args: seg.slice(1), q: qs }; }
  let cur = null;
  App.refresh = () => { if (cur && cur.def.show) cur.def.show(cur.el, cur.ctx, true); };
  async function navigate() {
    const r = parseHash(); let name = r.name || App.state.home || 'beranda';
    if (!App.state.user) return;
    if (r.args.length) { const k = Object.keys(App.views).filter(x => x.indexOf(name + '/:') === 0)[0]; if (k) name = k; }
    const def = App.views[name]; if (!def) { name = App.state.home || 'beranda'; if (!App.views[name]) return; return App.go(name, true); }
    const root = $('#views'); if (!root) return;
    let el = root.querySelector(`[data-view="${name}"]`), first = false;
    const key = r.name + '/' + r.args.join('/');
    if (!el || (def.keep === false)) { if (el) el.remove(); el = App.h('section', { class: 'view', 'data-view': name }); root.append(el); first = true; }
    if (cur && cur.el !== el) { cur.def.hide && cur.def.hide(cur.el); cur.el.classList.remove('on'); }
    const ctx = { args: r.args, q: r.q, key, name }; cur = { el, def, ctx };
    el.classList.add('on');
    if (def.perKey && el.dataset.key !== key) { first = true; el.dataset.key = key; el.innerHTML = ''; }
    if (first) { try { def.render(el, ctx); } catch (e) { console.error(e); el.innerHTML = App.empty('error', 'Halaman gagal dimuat', e.message); } }
    def.show && def.show(el, ctx, first);
    const t = typeof def.title === 'function' ? def.title(ctx) : def.title; App.setTitle(t || name, def);
    $$('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === (def.nav || name)));
    window.scrollTo(0, 0); App.prefetchNeighbors && App.prefetchNeighbors(name);
    document.dispatchEvent(new CustomEvent('viewchange', { detail: { name } }));
  }
  addEventListener('hashchange', navigate);
  App.setTitle = (t, def) => { const el = $('#top-title'); if (el) el.textContent = t; document.title = t + ' · ' + (CFG.APP_NAME || 'Presensi SMAN 1 Kamal'); const bk = $('#top-back'); if (bk) bk.classList.toggle('hide', !(def && def.back)); };
  App.render = navigate;

  /* ---------- Tema ---------- */
  App.theme = { get() { return LS.get('ptj:theme') || 'auto'; }, apply() { const t = this.get(), dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.documentElement.dataset.portal = App.portal; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--card').trim() || '#fff'; }, set(t) { LS.set('ptj:theme', t); this.apply(); } };
  App.theme.apply(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => App.theme.apply());

  /* ---------- Shell ---------- */
  /** App.shell({brand, nav:[{id,t,ic,grp?,bottom?}], home}) membangun sidebar + topbar + bottom nav. */
  App.shell = function (o) {
    const nav = o.nav, side = nav.map((n, i) => (n.grp && (i === 0 || nav[i - 1].grp !== n.grp) ? `<div class="nav-grp">${esc(n.grp)}</div>` : '') + `<button class="nav-i" data-nav="${n.id}" data-go="${n.go || n.id}">${App.ic(n.ic)}<span>${esc(n.t)}</span><span class="badge b-bad cnt hide" data-cnt="${n.id}"></span></button>`).join('');
    const bott = nav.filter(n => n.bottom).slice(0, 5).map(n => `<button data-nav="${n.id}" data-go="${n.go || n.id}">${App.ic(n.ic, 's24')}<span>${esc(n.bt || n.t)}</span><span class="dot hide" data-cnt="${n.id}"></span></button>`).join('');
    document.body.innerHTML = `<div class="syncbar"></div><div id="app"><aside class="side"><div class="brand"><img src="${CFG.BASE || '../'}shared/img/logo.png" alt=""><div><b style="font-family:var(--font-head)">SMAN 1 Kamal</b><div class="sm muted">${esc(o.brand)}</div></div></div>${side}<div class="grow"></div><button class="nav-i" id="btn-theme">${App.ic('contrast')}<span>Tema</span></button><button class="nav-i" id="btn-install" hidden>${App.ic('download')}<span>Pasang aplikasi</span></button><button class="nav-i" id="btn-out">${App.ic('logout')}<span>Keluar</span></button></aside><div class="main"><header class="top"><button class="btn ghost icon hide" id="top-back" aria-label="Kembali">${App.ic('arrow_back')}</button><h2 id="top-title"></h2><span class="badge b-warn hide" data-queue-count title="Antrean kirim"></span><button class="btn ghost icon" id="btn-bell" aria-label="Notifikasi" style="position:relative">${App.ic('notifications')}<span class="badge b-bad hide" data-cnt="notif" style="position:absolute;top:2px;right:0;height:18px;padding:0 5px;font-size:10px"></span></button><button class="btn ghost icon menu-btn" id="btn-theme2" aria-label="Tema">${App.ic('contrast')}</button><button class="btn ghost icon menu-btn" id="btn-out2" aria-label="Keluar">${App.ic('logout')}</button></header><main class="page" id="views"></main></div><nav class="bnav" aria-label="Menu utama">${bott}</nav></div>`;
    document.body.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) App.go(b.dataset.go); });
    const th = () => App.theme.set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    $('#btn-theme').onclick = th; $('#btn-theme2').onclick = th; $('#top-back').onclick = () => App.back();
    $('#btn-bell').onclick = () => App.go('notifikasi');
    const out = async () => { if (await App.confirm('Keluar dari aplikasi?', 'Anda perlu masuk lagi untuk melanjutkan.', { ya: 'Keluar' })) App.logout(); };
    $('#btn-out').onclick = out; $('#btn-out2').onclick = out;
    App.state.home = o.home || 'beranda'; Queue.badge(); offlineBar();
    App.pwa && App.pwa.bindInstall();
  };
  App.setCount = (id, n) => $$(`[data-cnt="${id}"]`).forEach(e => { e.textContent = n > 99 ? '99+' : n; e.classList.toggle('hide', !n); });
  App.logout = function () { App.setToken(null); App.purgeCache(); App.state.user = null; location.hash = ''; location.reload(); };
  App.onAuthLost = () => { if (App.state.user) { App.toast('Sesi berakhir. Silakan masuk kembali.', 'bad'); setTimeout(() => { App.setToken(null); location.hash = ''; location.reload(); }, 600); } };

  /* ---------- Login & boot ---------- */
  /** App.start({portal, nama, idLabel, idPh, loginKhusus?, onBoot(boot), shell:{...}}) */
  App.start = async function (o) {
    App.opt = o; document.title = o.nama;
    const tok = App.token();
    if (tok) {
      const cached = App.store.get('boot', null);                      // tampilkan segera dari cache bila ada
      const r = await bootCall();
      if (r.success) return enter(r.data);
      if (r.code === 'NET' && cached) return enter(cached);
      App.setToken(null);
    }
    loginScreen();
  };
  async function bootCall() { const t0 = performance.now(); const r = await App.api('boot', {}, { quiet: true, retry: 1 }); if (r.success && r.data.waktu) { const srv = new Date(r.data.waktu.tanggal + 'T' + r.data.waktu.jam + ':00+07:00').getTime(); App.state.offsetMs = srv - Date.now(); } return r; }
  function enter(boot) {
    App.state.user = boot.user; App.state.boot = boot; App.state.config = boot.config; App.state.kop = boot.kop;
    try { App.store.set('boot', boot); } catch (e) { }
    App.shell(App.opt.shell); App.setCount('notif', boot.inboxBaru || 0);
    App.opt.onBoot && App.opt.onBoot(boot);
    if (boot.mustChangePin) App.pinWajib && App.pinWajib();
    App.render(); Queue.flush(); App.pollInbox && App.pollInbox();
  }
  App.enter = enter; App.bootCall = bootCall;
  function loginScreen() {
    const o = App.opt; document.body.innerHTML = `<div class="syncbar"></div><div class="login-wrap"><form class="card login-card" id="lf" autocomplete="on"><img class="logo" src="${CFG.BASE || '../'}shared/img/logo.png" alt="Logo SMAN 1 Kamal"><div class="center"><h1>${esc(o.nama)}</h1><p class="muted sm mt8">${esc(o.sub || 'SMA Negeri 1 Kamal')}</p></div>${App.field('id', o.idLabel || 'NIP', { ph: o.idPh || '', mode: 'numeric', req: true, ac: 'username' })}${App.field('pin', 'PIN', { type: 'password', ph: 'Masukkan PIN', req: true, ac: 'current-password' })}<div class="err" id="lerr" role="alert"></div><button class="btn pri block" type="submit">Masuk</button>${o.loginInfo ? `<p class="sm muted center">${o.loginInfo}</p>` : ''}<div class="row between sm"><a href="${CFG.BASE || '../'}">Pilih portal lain</a><a href="#" id="lt">Ganti tema</a></div></form></div>`;
    $('#lt').onclick = e => { e.preventDefault(); App.theme.set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); };
    $('#lf').onsubmit = async e => {
      e.preventDefault(); const f = App.formData(e.target), b = e.target.querySelector('button'); $('#lerr').textContent = '';
      await App.busy(b, async () => {
        const r = await App.api('auth.login', { portal: App.portal, id: f.id, pin: f.pin, deviceId: App.deviceId(), deviceName: App.deviceName() }, { retry: 1 });
        if (r.success) { App.setToken(r.data.token); App.state.user = r.data.user; const bt = await bootCall(); if (bt.success) { enter(bt.data); } else $('#lerr').textContent = bt.message; return; }
        if (r.code === 'DEVICE_NEW' && App.opt.onDeviceNew) return App.opt.onDeviceNew(r);
        $('#lerr').textContent = r.message || 'Gagal masuk.';
      });
    };
  }
  App.loginScreen = loginScreen;

  /* ---------- Inbox polling adaptif ---------- */
  App.pollInbox = function () {
    let iv = 60000; const tick = async () => { if (document.hidden || !online() || !App.state.user) return; const r = await App.api('inbox.daftar', {}, { quiet: true, retry: 0 }); if (r.success) App.setCount('notif', r.data.belum); };
    setInterval(tick, iv); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  };

  /* ---------- Warm-up & prefetch ---------- */
  fetch(CFG.API_URL + (CFG.API_URL.indexOf('?') > 0 ? '&' : '?') + 'action=warm', { mode: 'no-cors' }).catch(() => { });
  App.prefetchNeighbors = name => { const p = App.opt && App.opt.prefetch && App.opt.prefetch[name]; if (!p) return; (window.requestIdleCallback || setTimeout)(() => p.forEach(f => f())); };

  /* ---------- PWA ---------- */
  let deferred; addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; const b = $('#btn-install'); if (b) b.hidden = false; });
  App.pwa = { bindInstall() { const b = $('#btn-install'); if (!b) return; if (deferred) b.hidden = false; b.onclick = async () => { if (!deferred) return App.toast('Gunakan menu peramban → "Tambahkan ke Layar Utama".'); deferred.prompt(); await deferred.userChoice; deferred = null; b.hidden = true; }; } };
  if ('serviceWorker' in navigator && CFG.SW !== false) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));
})();
