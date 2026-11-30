/* Portal Waka — pemantauan nilai & kunci periode. */
(function () {
  const { ic, esc } = App;
  App.route('nilai', {
    title: 'Penilaian', nav: 'nilai',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:1000px;margin:auto"><h1>Pemantauan Penilaian</h1><div id="nw-k">${App.skeleton(1, 110)}</div><div id="nw-p">${App.skeleton(4, 56)}</div></div>`; },
    show(el) {
      const kunci = () => App.get('nilai.kunci.daftar', {}, { ttl: 10, onData: d => {
        const per = ['UH', 'Tugas', 'ASTS', 'ASAS', 'ASAT']; const m = {}; d.kunci.forEach(k => m[k.periode] = k);
        el.querySelector('#nw-k').innerHTML = `<div class="card"><div class="card-h"><div class="row">${ic('lock')}<h3>Kunci Periode · ${esc(d.sm)} ${esc(d.ta)}</h3></div></div><div class="grid g4 keep">${per.map(p => { const t = m[p] && m[p].terkunci; return `<div class="stat center"><b>${p}</b><button class="btn sm ${t ? 'bad' : ''} mt8" data-p="${p}" data-k="${t ? 0 : 1}">${ic(t ? 'lock' : 'lock_open', 's16')} ${t ? 'Terkunci' : 'Terbuka'}</button></div>`; }).join('')}</div></div>`;
        el.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { const k = b.dataset.k === '1'; if (!await App.confirm(k ? 'Kunci periode ' + b.dataset.p + '?' : 'Buka kunci ' + b.dataset.p + '?', k ? 'Guru tidak dapat mengubah nilai jenis ini.' : 'Guru dapat kembali mengubah nilai.', { ya: k ? 'Kunci' : 'Buka' })) return; App.busy(b, async () => { const r = await App.write('nilai.kunci.set', { periode: b.dataset.p, terkunci: k }, { invalidate: ['nilai.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.toast(r.message, 'ok'); kunci(); }); });
      } });
      kunci();
      App.get('nilai.pantau', {}, { ttl: 60, onData: d => {
        el.querySelector('#nw-p').innerHTML = `<div class="card flush mt16">${App.table([{ k: 'kelas', t: 'Kelas' }, { k: 'mapel', t: 'Mapel', fmt: (v, r) => `<b>${esc(v)}</b><div class="sm muted">${esc(r.guru || '')}</div>` }, { k: 'terisi', t: 'Terisi', r: 1, fmt: (v, r) => v + '/' + r.n }, { k: 'rata', t: 'Rata', r: 1, fmt: v => App.fmtNum(v) }, { k: 'n', t: 'Status', c: 1, fmt: (v, r) => r.terisi >= r.n ? '<span class="badge b-ok">Lengkap</span>' : r.terisi ? '<span class="badge b-warn">Sebagian</span>' : '<span class="badge b-bad">Kosong</span>' }], d.item, { dense: 1 })}</div>`;
      } });
    }
  });
})();
