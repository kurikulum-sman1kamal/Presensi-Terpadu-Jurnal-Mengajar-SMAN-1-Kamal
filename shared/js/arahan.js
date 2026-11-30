/* Alur Arahan Kepala Sekolah → Waka. App.arahanRoutes('kepsek'|'waka') mendaftarkan view `arahan` & `arahan/:id`. */
(function () {
  const { ic, esc } = App;
  const KAT = ['Kehadiran', 'Akademik', 'Disiplin', 'Administrasi', 'Sarpras', 'Lainnya'];
  const pr = p => `<span class="badge ${p === 'Mendesak' ? 'b-bad' : p === 'Rendah' ? 'b-mute' : 'b-acc'}">${esc(p)}</span>`;
  const st = s => `<span class="badge ${s === 'Selesai' ? 'b-ok' : s === 'Dibatalkan' ? 'b-mute' : s === 'Terkirim' ? 'b-bad' : s === 'Diproses' ? 'b-info' : 'b-warn'}">${esc(s)}</span>`;
  App.arahanRoutes = function (peran) {
    const kepsek = peran === 'kepsek';
    App.route('arahan', {
      title: 'Arahan', nav: 'arahan',
      render(el) { this.f = 'aktif'; el.innerHTML = `<div class="sec" style="max-width:860px;margin:auto"><div class="row between"><h1>Arahan Kepala Sekolah</h1>${kepsek ? `<button class="btn pri sm" id="ar-add">${ic('add', 's16')} Arahan baru</button>` : ''}</div><div class="chips" id="ar-c">${[['aktif', 'Aktif'], ['Selesai', 'Selesai'], ['', 'Semua']].map(a => `<button class="chip ${a[0] === 'aktif' ? 'on' : ''}" data-f="${a[0]}">${a[1]}</button>`).join('')}</div><div id="ar-l">${App.skeleton(3, 84)}</div></div>`;
        el.querySelector('#ar-c').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; this.f = b.dataset.f; el.querySelectorAll('#ar-c .chip').forEach(x => x.classList.toggle('on', x === b)); this.show(el); };
        const add = el.querySelector('#ar-add'); if (add) add.onclick = () => { const m = App.modal(`<form class="col gap12"><h2>Arahan baru</h2>${App.field('judul', 'Judul', { req: true })}${App.field('isi', 'Isi arahan', { area: true, req: true })}<div class="grid g2 keep">${App.field('kategori', 'Kategori', { select: KAT.map(x => [x, x]) })}${App.field('prioritas', 'Prioritas', { select: ['Normal', 'Mendesak', 'Rendah'].map(x => [x, x]) })}</div>${App.field('tenggat', 'Tenggat', { type: 'date' })}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Kirim ke Waka</button></div></form>`); m.querySelector('form').onsubmit = e => { e.preventDefault(); App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('arahan.buat', App.formData(e.target), { invalidate: ['arahan.', 'kepsek.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); this.show(el); }); }; }; },
      show(el) { App.get('arahan.daftar', { status: this.f }, { ttl: 15, onData: d => { if (!kepsek) App.setCount('arahan', d.filter(a => a.status === 'Terkirim').length);
        el.querySelector('#ar-l').innerHTML = d.length ? '<div class="card flush">' + d.map(a => `<div class="li" data-go="arahan/${a.id}"><div class="grow"><b>${esc(a.judul)}</b><div class="sm muted">${esc(a.kategori)} · ${App.tgl(a.tanggal, 1)}${a.tenggat ? ' · tenggat ' + App.tgl(a.tenggat, 1) : ''}${a.terlambat ? ' · <span style="color:var(--bad)">terlambat</span>' : ''}</div></div>${pr(a.prioritas)}${st(a.status)}</div>`).join('') + '</div>' : App.empty('campaign', 'Tidak ada arahan', kepsek ? 'Kirim arahan ke Waka dengan tombol Arahan baru.' : 'Belum ada arahan dari Kepala Sekolah.'); } }); }
    });
    App.route('arahan/:id', {
      title: 'Detail Arahan', back: true, nav: 'arahan', perKey: true,
      render(el) { el.innerHTML = '<div class="sec" id="ad" style="max-width:760px;margin:auto">' + App.skeleton(3, 100) + '</div>'; },
      show(el, ctx) {
        const id = ctx.args[0], reload = () => { App.invalidate('arahan.'); this.show(el, ctx); };
        if (!kepsek) App.write('arahan.baca', { id }, { invalidate: ['arahan.'] });
        App.get('arahan.get', { id }, { ttl: 5, onData: a => {
          const buka = a.status !== 'Selesai' && a.status !== 'Dibatalkan';
          el.querySelector('#ad').innerHTML = `<div class="row between wrap"><h1>${esc(a.judul)}</h1><div class="row">${pr(a.prioritas)}${st(a.status)}</div></div><div class="sm muted">${esc(a.kategori)} · ${esc(a.oleh)} · ${App.tgl(a.tanggal, 1)}${a.tenggat ? ' · tenggat ' + App.tgl(a.tenggat, 1) : ''}</div>
            <div class="card mt16"><p style="white-space:pre-wrap">${esc(a.isi)}</p></div>
            <div class="card mt16"><h3>Tindak lanjut</h3>${a.tindak.length ? a.tindak.map(t => `<div class="mt8"><div class="sm muted tnum">${App.tgl(t.tanggal, 1)} · ${esc(t.oleh)} · ${esc(t.status)}</div><div>${esc(t.catatan)}</div>${t.lampiran ? `<a class="sm" href="${esc(t.lampiran)}" target="_blank" rel="noopener">Lampiran</a>` : ''}</div>`).join('') : '<p class="muted sm mt8">Belum ada tindak lanjut.</p>'}</div>
            ${buka && !kepsek ? `<div class="row mt16 wrap">${a.status === 'Terkirim' || a.status === 'Dibaca' ? `<button class="btn" id="ad-k">${ic('check')} Konfirmasi diterima</button>` : ''}<button class="btn pri grow" id="ad-t">${ic('edit_note')} Catat tindak lanjut</button></div>` : ''}
            ${buka && kepsek ? `<div class="row mt16"><button class="btn" id="ad-b">Batalkan</button><button class="btn pri grow" id="ad-s">Tandai selesai</button></div>` : ''}`;
          const q = s => el.querySelector(s);
          if (q('#ad-k')) q('#ad-k').onclick = e => App.busy(e.currentTarget, async () => { const r = await App.write('arahan.konfirmasi', { id }, { invalidate: ['arahan.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); reload(); });
          if (q('#ad-t')) q('#ad-t').onclick = () => { const m = App.modal(`<form class="col gap12"><h2>Tindak lanjut</h2>${App.field('catatan', 'Catatan tindak lanjut', { area: true, req: true })}${App.field('lampiran', 'Tautan lampiran (opsional)', { ph: 'https://' })}${App.field('status', 'Status', { select: [['Diproses', 'Sedang diproses'], ['Selesai', 'Selesai']] })}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Simpan</button></div></form>`); m.querySelector('form').onsubmit = e => { e.preventDefault(); const f = App.formData(e.target); f.id = id; App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('arahan.tindak', f, { invalidate: ['arahan.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); reload(); }); }; };
          const tutup = (s, j) => async e => { if (!await App.confirm(j + ' arahan ini?', '', { ya: j })) return; App.busy(e.currentTarget, async () => { const r = await App.write('arahan.tutup', { id, status: s }, { invalidate: ['arahan.', 'kepsek.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); reload(); }); };
          if (q('#ad-s')) q('#ad-s').onclick = tutup('Selesai', 'Selesaikan'); if (q('#ad-b')) q('#ad-b').onclick = tutup('Dibatalkan', 'Batalkan');
        } });
      }
    });
  };
})();
