/* Portal Waka/Admin — laporan, siaran WA/Email, cadangan & impor, pasang aplikasi, bantuan. */
(function () {
  const { ic, esc } = App;
  App.laporan.halaman();

  /* ---------- Siaran & notifikasi ---------- */
  App.route('siaran', {
    title: 'Siaran WA / Email', nav: 'siaran',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:860px;margin:auto"><h1>Notifikasi & Siaran</h1><div id="sr-b">${App.skeleton(4, 100)}</div></div>`; },
    async show(el) {
      const rb = (await App.get('ref.rombel', {}, { ttl: 300 })) || [], admin = App.hasRole('ADMIN');
      App.get('notif.status', {}, { ttl: 5, onData: d => {
        const ev = d.event;
        el.querySelector('#sr-b').innerHTML = `<div class="grid g4 keep">${[['WhatsApp', d.wa ? 'Aktif' : 'Mati'], ['Email', d.email ? 'Aktif' : 'Mati'], ['Antrean', d.antrean.menunggu], ['Gagal', d.antrean.gagal]].map(a => `<div class="stat"><b class="tnum">${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div>
        <div class="card col gap12 mt16"><div class="card-h"><h3>Saklar & Token</h3><span class="badge ${d.tokenTerisi ? 'b-ok' : 'b-warn'}">Token Fonnte ${d.tokenTerisi ? 'terisi' : 'kosong'}</span></div>
          <p class="sm muted">Saklar bawaan mati. Aktifkan setelah token Fonnte diisi. Pesan hanya masuk antrean dan dikirim bertahap (${d.batch} per menit).</p>
          <div class="grid g2 keep"><label class="row"><input type="checkbox" id="sr-wa" ${d.wa ? 'checked' : ''}> WhatsApp (Fonnte)</label><label class="row"><input type="checkbox" id="sr-em" ${d.email ? 'checked' : ''}> Email</label></div>
          ${admin ? `<form id="sr-t" class="row"><input class="inp grow" type="password" name="nilai" placeholder="${d.tokenTerisi ? 'Ganti token Fonnte (kosongkan = hapus)' : 'Tempel token Fonnte'}" autocomplete="off"><button class="btn">Simpan token</button></form>` : '<p class="sm muted">Token hanya dapat diisi oleh Admin.</p>'}
          <div class="row wrap"><input class="inp grow" id="sr-u" placeholder="Nomor WA / email uji"><button class="btn" id="sr-ub">Kirim uji</button></div></div>
        <div class="card col gap12 mt16"><h3>Kirim siaran</h3><form id="sr-f" class="col gap12"><div class="grid g2 keep">${App.field('sasaran', 'Penerima', { select: [['semuaSiswa', 'Wali semua siswa'], ['kelas', 'Wali satu kelas'], ['guru', 'Seluruh guru']] })}${App.field('rombel', 'Kelas (bila per kelas)', { select: rb.map(r => [r.id, r.nama]) })}</div>${App.field('pesan', 'Pesan', { area: true, req: true })}<div class="row"><label class="row"><input type="checkbox" name="wa" checked> WhatsApp</label><label class="row"><input type="checkbox" name="email"> Email</label></div><button class="btn pri">${ic('send')} Antrekan siaran</button></form></div>
        <div class="card mt16"><div class="card-h"><h3>Matriks event × kanal</h3></div><div class="tbl-wrap"><table class="tbl dense"><thead><tr><th>Event</th><th class="c">WA</th><th class="c">Email</th></tr></thead><tbody>${ev.map(e => `<tr><td>${esc(e.judul)}<div class="sm muted">${e.kode}</div></td><td class="c"><input type="checkbox" data-m="${e.kode}.wa" ${d.matriks[e.kode].wa ? 'checked' : ''}></td><td class="c"><input type="checkbox" data-m="${e.kode}.email" ${d.matriks[e.kode].email ? 'checked' : ''}></td></tr>`).join('')}</tbody></table></div><button class="btn mt16" id="sr-ms">Simpan matriks</button></div>
        <div class="card mt16"><div class="card-h"><h3>Kontak (CRM)</h3><button class="btn sm" id="sr-cek">${ic('verified', 's16')} Cek nomor WA kelas/guru</button></div><input class="inp" id="sr-q" placeholder="Cari nama / nomor"><div id="sr-k" class="mt8"></div></div>
        <div class="card flush mt16"><div style="padding:16px 16px 0"><h3>Antrean terbaru</h3></div><div id="sr-a"></div></div>`;
        const q = s => el.querySelector(s), simpanCfg = (k, v) => App.write('config.simpan', { nilai: { [k]: v ? 'YA' : 'TIDAK' } }, { invalidate: ['notif.', 'config.'] }).then(r => { App.toast(r.success ? 'Saklar disimpan.' : r.message, r.success ? 'ok' : 'bad'); });
        q('#sr-wa').onchange = e => simpanCfg('NOTIF_WA_AKTIF', e.target.checked); q('#sr-em').onchange = e => simpanCfg('NOTIF_EMAIL_AKTIF', e.target.checked);
        const t = q('#sr-t'); if (t) t.onsubmit = e => { e.preventDefault(); App.busy(e.target.querySelector('button'), async () => { const r = await App.write('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: App.formData(e.target).nilai }, { invalidate: ['notif.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); this.show(el); }); };
        q('#sr-ub').onclick = e => App.busy(e.currentTarget, async () => { const v = q('#sr-u').value.trim(), r = await App.api('notif.uji', { kanal: v.includes('@') ? 'email' : 'wa', tujuan: v }); App.toast(r.message, r.success ? 'ok' : 'bad'); });
        q('#sr-f').onsubmit = async e => { e.preventDefault(); const f = App.formData(e.target); if (!await App.confirm('Kirim siaran?', 'Pesan masuk antrean dan dikirim bertahap.', { ya: 'Antrekan' })) return; App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('notif.siaran', { sasaran: f.sasaran, rombel: f.rombel, pesan: f.pesan, wa: !!f.wa, email: !!f.email }, { invalidate: ['notif.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); if (r.success) this.show(el); }); };
        q('#sr-ms').onclick = e => App.busy(e.currentTarget, async () => { const m = {}; el.querySelectorAll('[data-m]').forEach(c => { const [k, j] = c.dataset.m.split('.'); (m[k] = m[k] || {})[j] = c.checked ? 1 : 0; }); const r = await App.write('notif.matriks.simpan', { matriks: m }, { invalidate: ['notif.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); });
        q('#sr-cek').onclick = e => App.busy(e.currentTarget, async () => { const r = await App.api('notif.kontak.cek', { sasaran: 'guru' }); App.toast(r.success ? `${r.data.valid} dari ${r.data.dicek} nomor guru aktif di WhatsApp.` : r.message, r.success ? 'ok' : 'bad'); });
        let tm; const kon = () => App.get('notif.kontak.daftar', { q: q('#sr-q').value }, { ttl: 20, onData: k => { q('#sr-k').innerHTML = App.table([{ k: 'nama', t: 'Nama', fmt: (v, r) => `<b>${esc(v)}</b><div class="sm muted">${esc(r.tipe)}</div>` }, { k: 'wa', t: 'WA' }, { k: 'email', t: 'Email' }, { k: 'valid', t: 'WA valid', c: 1, fmt: v => v === 'YA' ? '<span class="badge b-ok">Ya</span>' : v === 'TIDAK' ? '<span class="badge b-bad">Tidak</span>' : '–' }], k.baris.slice(0, 30), { dense: 1 }); } }); q('#sr-q').oninput = () => { clearTimeout(tm); tm = setTimeout(kon, 300); }; kon();
        App.get('notif.antrean', {}, { ttl: 10, onData: a => { q('#sr-a').innerHTML = App.table([{ k: 'waktu', t: 'Waktu', fmt: v => `<span class="tnum sm">${esc(String(v).slice(5, 16).replace('T', ' '))}</span>` }, { k: 'kanal', t: 'Kanal' }, { k: 'event', t: 'Event', fmt: v => `<span class="sm">${esc(v)}</span>` }, { k: 'status', t: 'Status', fmt: (v, r) => `<span class="badge ${v === 'Terkirim' ? 'b-ok' : v === 'Gagal' ? 'b-bad' : 'b-warn'}" title="${esc(r.galat)}">${esc(v)}</span>` }], a.slice(0, 20), { dense: 1, emptyTitle: 'Antrean kosong' }); } });
      } });
    }
  });

  /* ---------- Cadangan & impor ---------- */
  App.route('backup', {
    title: 'Cadangan & Impor', nav: 'backup',
    render(el) { this.st = { sumber: 'csv', entitas: 'siswa' };
      el.innerHTML = `<div class="sec" style="max-width:860px;margin:auto"><h1>Cadangan & Impor</h1>
        <div class="card col gap12"><h3>Cadangan basis data</h3><p class="sm muted">Menyalin seluruh DB_INDUK ke folder Drive aplikasi.</p><button class="btn" id="bk-b">${ic('backup')} Buat cadangan sekarang</button><div id="bk-r" class="sm"></div></div>
        <div class="card col gap12 mt16"><h3>Impor data lama</h3><p class="sm muted">Selalu mulai dengan pratinjau (tidak mengubah data). Impor aman diulang: hanya baris baru atau berubah yang ditulis. PIN akun baru = PIN awal.</p>
        <div class="grid g2 keep">${App.field('entitas', 'Jenis data', { select: [['siswa', 'Siswa'], ['guru', 'Guru'], ['rombel', 'Kelas']] })}${App.field('sumber', 'Sumber', { select: [['csv', 'Tempel CSV / dari Excel'], ['sheet', 'Spreadsheet lama (Google)']] })}</div>
        <div id="im-s"></div><div class="row wrap"><button class="btn" id="im-p">${ic('visibility')} Pratinjau</button><button class="btn pri" id="im-j" disabled>${ic('upload')} Jalankan impor</button></div><div id="im-o"></div></div></div>`;
      const q = s => el.querySelector(s), form = () => { const sm = q('#sumber').value; q('#im-s').innerHTML = sm === 'csv' ? App.field('csv', 'Tempel data (baris pertama = nama kolom)', { area: true }) : `${App.field('spreadsheetId', 'Tautan / ID Spreadsheet lama')}${App.field('sheet', 'Nama sheet')}`; q('#im-j').disabled = true; };
      q('#sumber').onchange = form; q('#entitas').onchange = () => q('#im-j').disabled = true; form();
      const v = id => { const x = q('#' + id); return x ? x.value : ''; }, body = () => { const o = { entitas: v('entitas'), sumber: v('sumber') }; if (o.sumber === 'csv') o.csv = v('csv'); else { o.spreadsheetId = v('spreadsheetId'); o.sheet = v('sheet'); } return o; };
      q('#bk-b').onclick = e => App.busy(e.currentTarget, async () => { const r = await App.api('backup.buat', {}); q('#bk-r').innerHTML = r.success ? `${ic('check_circle', 's16')} ${esc(r.data.nama)} · <a href="${esc(r.data.url)}" target="_blank" rel="noopener">Buka</a>` : `<span style="color:var(--bad)">${esc(r.message)}</span>`; });
      q('#im-p').onclick = e => App.busy(e.currentTarget, async () => { const r = await App.api('migrasi.dry', body()); if (!r.success) return q('#im-o').innerHTML = `<div class="card acc">${esc(r.message)}</div>`; const d = r.data;
        q('#im-o').innerHTML = d.hilang && d.hilang.length ? `<div class="card acc">Kolom wajib tidak ditemukan: <b>${d.hilang.join(', ')}</b>. Periksa nama kolom di baris pertama.</div>` : `<div class="grid g4 keep"><div class="stat"><b class="tnum">${d.baru}</b><span>Baru</span></div><div class="stat"><b class="tnum">${d.ubah}</b><span>Diperbarui</span></div><div class="stat"><b class="tnum">${d.sama}</b><span>Tidak berubah</span></div><div class="stat"><b class="tnum" style="color:${d.galat.length ? 'var(--bad)' : ''}">${d.galat.length}</b><span>Galat</span></div></div>${d.contoh.length ? `<div class="sm mt8">${d.contoh.map(esc).join('<br>')}</div>` : ''}${d.galat.length ? `<div class="card acc mt8 sm">${d.galat.slice(0, 15).map(esc).join('<br>')}</div>` : ''}`;
        q('#im-j').disabled = !!(d.galat.length || (d.hilang && d.hilang.length) || !(d.baru + d.ubah)); });
      q('#im-j').onclick = async e => { if (!await App.confirm('Jalankan impor?', 'Data baru/berubah akan ditulis ke basis data.', { ya: 'Impor' })) return; App.busy(e.currentTarget, async () => { const r = await App.write('migrasi.jalankan', body(), { invalidate: ['master.', 'walas.', 'rekap.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); if (r.success) q('#im-j').disabled = true; }); };
    }
  });

  /* ---------- Pasang aplikasi & bantuan ---------- */
  App.route('pwa', {
    title: 'Pasang Aplikasi', nav: 'pwa',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:640px;margin:auto"><h1>Pasang di HP</h1><div class="card col gap12"><p>Aplikasi ini dapat dipasang seperti aplikasi biasa dan tetap membuka halaman terakhir saat sinyal lemah.</p><button class="btn pri block" id="btn-install" hidden>${ic('download')} Pasang sekarang</button>
      <div><b>Android (Chrome)</b><ol class="sm muted"><li>Buka alamat portal di Chrome.</li><li>Ketuk menu ⋮ → <i>Instal aplikasi</i> / <i>Tambahkan ke layar utama</i>.</li></ol></div><div><b>iPhone (Safari)</b><ol class="sm muted"><li>Buka alamat portal di Safari.</li><li>Ketuk Bagikan → <i>Tambah ke Layar Utama</i>.</li></ol></div></div></div>`; App.pwa && App.pwa.bindInstall(); }
  });
  App.route('bantuan', {
    title: 'Bantuan', nav: 'bantuan',
    render(el) { const T = [['Alur harian', 'Siswa absen dengan memindai kartu QR miliknya sendiri di area sekolah (GPS) → guru membuka sesi dan memverifikasi presensi → guru mengisi jurnal dan memfinalkannya → Waka memvalidasi.'], ['Jurnal tidak bisa final?', 'Jurnal hanya dapat difinalkan setelah presensi sesi terverifikasi guru.'], ['Mengunci nilai', 'Pantau Nilai → Kunci Periode. Guru tidak dapat mengubah nilai jenis yang terkunci.'], ['Siswa lupa PIN', 'Akun Pengguna → cari siswa → Reset PIN. PIN sementara acak tampil sekali dan wajib diganti saat masuk. Wali Kelas juga dapat mereset PIN siswa kelasnya.'], ['Perangkat siswa baru', 'Wali Kelas atau Waka menyetujui di menu Persetujuan Perangkat.'], ['Membuat akun', 'Akun Pengguna → Buat akun (siswa atau guru). Peran Waka/Admin/Guru BK/Kepala Sekolah dan Wali Kelas diatur dari akun guru.'], ['Notifikasi WA', 'Isi token Fonnte (Admin), aktifkan saklar, atur matriks event. Pesan dikirim bertahap dari antrean.']]; el.innerHTML = `<div class="sec" style="max-width:720px;margin:auto"><h1>Bantuan</h1><div class="col">${T.map(t => `<details class="card"><summary><b>${t[0]}</b></summary><p class="sm muted mt8">${t[1]}</p></details>`).join('')}</div></div>`; }
  });
})();
