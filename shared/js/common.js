/* common.js — halaman bersama semua portal: notifikasi, ganti PIN, akun. */
(function () {
  const { h, ic, esc } = App;
  const ikonJenis = { presensi: 'how_to_reg', izin: 'event_busy', jurnal: 'menu_book', nilai: 'star', arahan: 'campaign', sistem: 'info' };

  App.route('notifikasi', {
    title: 'Notifikasi', back: true,
    render(el) {
      el.innerHTML = `<div class="sec"><div class="row between"><h1>Notifikasi</h1><button class="btn sm" id="nb-all">${ic('done_all', 's16')} Tandai semua dibaca</button></div><div class="card flush" id="nb-list">${App.skeleton(4)}</div></div>`;
      el.querySelector('#nb-all').onclick = async () => { const r = await App.write('inbox.baca', { semua: true }); if (r.success) { App.invalidate('inbox'); App.setCount('notif', 0); this.show(el); } };
      el.querySelector('#nb-list').onclick = async e => { const li = e.target.closest('[data-id]'); if (!li) return; const t = li.dataset.t; App.api('inbox.baca', { id: li.dataset.id }, { quiet: true }).then(r => r.success && App.setCount('notif', r.data.belum)); li.style.opacity = .6; if (t) App.go(t.replace(/^#\/?/, '')); };
    },
    show(el) {
      App.get('inbox.daftar', {}, { ttl: 20, onData: d => {
        const box = el.querySelector('#nb-list');
        box.innerHTML = d.item.length ? d.item.map(n => `<div class="li" data-id="${n.ID}" data-t="${esc(n.Tautan)}" style="${n.Dibaca === 'YA' ? 'opacity:.7' : ''}"><div class="ico">${ic(ikonJenis[n.Jenis] || 'info')}</div><div class="grow"><div class="${n.Dibaca === 'YA' ? '' : 'b'}" style="font-weight:${n.Dibaca === 'YA' ? 500 : 600}">${esc(n.Judul)}</div><div class="sm muted">${esc(n.Isi)}</div><div class="xs muted">${App.tgl(n.Waktu, true)} · ${App.jam(n.Waktu)}</div></div>${n.Dibaca === 'YA' ? '' : '<span class="badge b-acc">Baru</span>'}</div>`).join('') : App.empty('notifications_off', 'Belum ada notifikasi', 'Pemberitahuan terbaru akan muncul di sini.');
        App.setCount('notif', d.belum);
      } });
    }
  });

  function pinForm(wajib) {
    const m = App.modal(`<form id="pf" class="col gap12"><h2>${wajib ? 'Ganti PIN awal' : 'Ganti PIN'}</h2>${wajib ? '<p class="muted sm">Demi keamanan, ganti PIN awal Anda sebelum melanjutkan.</p>' : ''}${App.field('lama', 'PIN saat ini', { type: 'password', req: true, ac: 'current-password' })}${App.field('baru', 'PIN baru (min. 6 karakter)', { type: 'password', req: true, ac: 'new-password' })}${App.field('ulang', 'Ulangi PIN baru', { type: 'password', req: true, ac: 'new-password' })}<div class="err" id="pe"></div><div class="row" style="justify-content:flex-end">${wajib ? '' : '<button type="button" class="btn" data-close="0">Batal</button>'}<button class="btn pri" type="submit">Simpan</button></div></form>`, { sticky: wajib });
    m.querySelector('#pf').onsubmit = async e => {
      e.preventDefault(); const f = App.formData(e.target), pe = m.querySelector('#pe'); pe.textContent = '';
      if (f.baru !== f.ulang) return pe.textContent = 'Ulangi PIN tidak sama.';
      await App.busy(e.target.querySelector('button.pri'), async () => { const r = await App.write('auth.ganti_pin', { lama: f.lama, baru: f.baru }); if (!r.success) return pe.textContent = r.message; App.setToken(r.data.token); m.close(); App.toast('PIN berhasil diganti.', 'ok'); });
    };
  }
  App.pinWajib = () => pinForm(true);

  App.route('akun', {
    title: 'Akun & Keamanan', back: true,
    render(el) {
      const u = App.state.user, tema = App.theme.get();
      el.innerHTML = `<div class="sec" style="max-width:640px"><div class="card row gap16"><div class="ico" style="width:56px;height:56px;border-radius:50%;background:var(--acc-t);color:var(--acc-ink);display:grid;place-items:center;font:600 20px var(--font-head)">${esc(u.nama.split(' ').slice(0, 2).map(x => x[0]).join(''))}</div><div class="grow"><h2>${esc(u.nama)}</h2><div class="muted sm tnum">${u.tipe === 'siswa' ? 'NIS ' + esc(u.nis) + ' · ' + esc(u.kelas) : 'NIP ' + esc(u.nip)}</div><div class="row wrap mt8">${u.role.map(r => `<span class="badge b-acc">${esc(r.replace('_', ' '))}</span>`).join('')}</div></div></div>
      <div class="card flush"><div class="li" id="a-pin">${ic('lock')}<div class="grow"><b>Ganti PIN</b><div class="sm muted">Perbarui PIN masuk Anda</div></div>${ic('chevron_right')}</div><div class="li" id="a-out">${ic('devices')}<div class="grow"><b>Keluar dari semua perangkat</b><div class="sm muted">Mencabut seluruh sesi aktif</div></div>${ic('chevron_right')}</div></div>
      <div class="card"><div class="card-h"><h3>Tampilan</h3></div><div class="seg" id="a-tema"><button data-t="light">Terang</button><button data-t="dark">Gelap</button><button data-t="auto">Otomatis</button></div></div>
      <div class="card"><div class="card-h"><h3>Aplikasi</h3><span class="badge b-mute">v${esc(App.state.boot.versi || '')}</span></div><button class="btn block" id="a-inst">${ic('download')} Pasang di layar utama</button><p class="sm muted mt8">Antrean kirim tertunda: <b data-queue-count2>0</b></p></div></div>`;
      if (u.tipe === 'siswa') App.get('perangkat.saya', {}, { ttl: 30, onData: l => { let box = el.querySelector('#a-dev'); if (!box) { box = App.h('div', { class: 'card', id: 'a-dev' }); el.querySelector('.sec').insertBefore(box, el.querySelector('.sec').children[2] || null); }
        const cls = { Aktif: 'b-ok', Menunggu: 'b-warn', Ditolak: 'b-bad', Dicabut: 'b-mute' };
        box.innerHTML = `<div class="card-h"><h3>Perangkat saya</h3><span class="badge b-mute">${l.filter(x => x.Status === 'Aktif').length} aktif</span></div>` + (l.length ? l.map(x => `<div class="row between" style="padding:6px 0"><div><b>${esc(x.Nama_Perangkat || 'Perangkat')}</b>${x.Device_ID === App.deviceId() ? ' <span class="badge b-acc">Ini</span>' : ''}</div><span class="badge ${cls[x.Status] || 'b-mute'}">${esc(x.Status)}</span></div>`).join('') + '<p class="sm muted mt8">Perangkat baru perlu disetujui Wali Kelas sebelum dapat dipakai absen.</p>' : '<p class="sm muted">Belum ada perangkat terdaftar.</p>'); } });
      el.querySelector('#a-pin').onclick = () => pinForm(false);
      el.querySelector('#a-out').onclick = async () => { if (await App.confirm('Keluar dari semua perangkat?', 'Anda akan diminta masuk kembali.', { ya: 'Keluar semua' })) { await App.api('auth.keluar_semua'); App.logout(); } };
      const seg = el.querySelector('#a-tema'); const mark = () => seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === App.theme.get())); mark();
      seg.onclick = e => { const b = e.target.closest('button'); if (b) { App.theme.set(b.dataset.t); mark(); } };
      el.querySelector('#a-inst').onclick = () => { const b = document.getElementById('btn-install'); if (b && !b.hidden) b.click(); else App.toast('Buka menu peramban lalu pilih "Tambahkan ke Layar Utama".'); };
      el.querySelector('[data-queue-count2]').textContent = App.queue.list().length;
    }
  });
})();
