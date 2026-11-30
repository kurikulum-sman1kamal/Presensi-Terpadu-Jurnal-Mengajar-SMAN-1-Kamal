/* Portal Guru — beranda, absen, rekap pribadi, izin & koreksi, inval, tugas, jurnal. Layar Stitch 13–17, 19, 24–33. */
(function () {
  const { ic, esc } = App;
  const kv = (a, b) => `<div class="row between sm"><span class="muted">${a}</span><b class="tnum">${b}</b></div>`;
  const stCls = { 'Tepat Waktu': 'Hadir', Terlambat: 'Terlambat', Izin: 'Izin', Alpa: 'Alpa', Belum: 'Menunggu', Final: 'Final', Divalidasi: 'Selesai', Dikembalikan: 'Ditolak', Draf: 'Draf' };
  const bd = s => App.badge(stCls[s] ? s : s).replace(/b-(\w+)">/, (m, x) => m).replace('>' + s + '<', '>' + s + '<');
  const geo = () => new Promise(r => { if (App.state.config.GEOFENCE_AKTIF !== 'YA' || !navigator.geolocation) return r({}); navigator.geolocation.getCurrentPosition(p => r({ lat: p.coords.latitude, lng: p.coords.longitude }), () => r({}), { enableHighAccuracy: true, timeout: 8000 }); });
  const sesiKartu = s => `<div class="li" data-go="${s.idJurnal ? 'jurnal-form/' + s.idJurnal : 'presensi'}"><div class="ico">${ic('menu_book')}</div><div class="grow"><b>${esc(s.mapel)} · ${esc(s.kelas)}</b><div class="sm muted tnum">JP ${s.jp}${s.jpSelesai > s.jp ? '–' + s.jpSelesai : ''} · ${s.jam}–${s.jamSelesai}</div></div>${s.terverifikasi ? '<span class="badge b-ok">Terverifikasi</span>' : s.idJurnal ? '<span class="badge b-warn">Belum verifikasi</span>' : '<span class="badge b-mute">Belum dibuka</span>'}</div>`;

  /* ---------- Beranda ---------- */
  App.route('beranda', {
    title: 'Beranda',
    render(el) { el.innerHTML = '<div class="sec" id="gb">' + App.skeleton(4, 100) + '</div>'; },
    show(el) {
      const u = App.state.user, B = App.state.boot;
      const draw = (ab, jd, tg) => { el.querySelector('#gb').innerHTML = `<div><div class="sm muted">${App.tglHari(App.today())}</div><h1>Selamat bekerja, ${esc(u.nama.split(',')[0])}</h1><div class="row wrap mt8">${u.role.map(r => `<span class="badge b-acc">${esc(r.replace('_', ' '))}</span>`).join('')}</div></div>
        <div class="grid g2"><div class="card"><div class="card-h"><div class="row">${ic('fingerprint')}<h3>Kehadiran Saya</h3></div>${ab.status ? App.badge(stCls[ab.status] ? ab.status : ab.status) : '<span class="badge b-warn">Belum absen</span>'}</div>${kv('Masuk', ab.masuk || '–')}${kv('Pulang', ab.pulang || '–')}${kv('Batas tepat waktu', ab.jamMasuk)}<button class="btn pri block mt16" data-go="absen-guru">${ic('fingerprint')} ${ab.masuk ? (ab.pulang ? 'Lihat absen' : 'Absen pulang') : 'Absen masuk'}</button></div>
        <div class="card"><div class="card-h"><div class="row">${ic('pending_actions')}<h3>Perlu Tindakan</h3></div><span class="badge ${tg.total ? 'b-bad' : 'b-ok'}">${tg.total}</span></div>${kv('Jurnal belum final', tg.jurnalBelumFinal.length)}${kv('Tugas inval', tg.inval)}${kv('Koreksi ditolak', tg.koreksiDitolak)}<button class="btn block mt16" data-go="tugas">Lihat antrean tugas</button></div></div>
        <div><div class="row between" style="margin-bottom:8px"><h2>Jadwal Hari Ini</h2><button class="btn sm" data-go="presensi">Presensi siswa</button></div><div class="card flush">${jd.length ? jd.map(sesiKartu).join('') : App.empty('event_available', 'Tidak ada sesi hari ini', 'Nikmati hari Anda.')}</div></div>`; };
      draw(B.absenGuru, B.jadwalHariIni || [], B.tugas);
      App.get('guru.absen.status', {}, { ttl: 20, onData: ab => App.get('tugas.guru', {}, { ttl: 20, onData: tg => App.get('sesi.jadwal', { tgl: App.today() }, { ttl: 20, onData: jd => draw(ab, jd.sesi, tg) }) }) });
    }
  });

  /* ---------- Absen guru ---------- */
  App.route('absen-guru', {
    title: 'Absen Saya', back: true, nav: 'absen-guru',
    render(el) { el.innerHTML = '<div class="sec" id="ag" style="max-width:520px;margin:auto"></div>'; },
    show(el) {
      App.get('guru.absen.status', {}, { ttl: 5, onData: d => {
        const lanjut = !d.masuk ? 'masuk' : !d.pulang ? 'pulang' : '';
        el.querySelector('#ag').innerHTML = `<div class="card center"><div class="muted sm">${App.tglHari(d.tanggal)}</div><div class="tnum" style="font:600 44px/52px var(--font-head)" id="ag-j">${App.nowWib()}</div><div class="sm muted">WIB · metode ${esc(d.metode)}${d.geofence ? ' + lokasi' : ''}</div>
          ${d.status ? `<div class="mt16">${App.badge(d.status)}</div>` : ''}<div class="grid g2 keep mt16"><div class="stat center"><b class="tnum">${d.masuk || '–'}</b><span>Masuk</span></div><div class="stat center"><b class="tnum">${d.pulang || '–'}</b><span>Pulang</span></div></div>
          ${d.metode === 'QR' && lanjut ? `<div class="fld mt16"><input class="inp tnum" id="ag-k" placeholder="Kode QR sekolah" inputmode="numeric"></div>` : ''}
          ${lanjut ? `<button class="btn pri block mt16" id="ag-b">${ic('fingerprint')} Absen ${lanjut}</button>` : '<div class="badge b-ok mt16">Kehadiran hari ini lengkap</div>'}${!d.efektif ? '<p class="sm muted mt8">Hari ini bukan hari efektif.</p>' : ''}</div>`;
        const b = el.querySelector('#ag-b'); if (b) b.onclick = () => App.busy(b, async () => { const g = await geo(), k = el.querySelector('#ag-k'); const r = await App.write('guru.absen', Object.assign({ aksi: lanjut, kode: k ? k.value : '' }, g), { invalidate: ['guru.', 'tugas.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.toast(r.message, 'ok'); App.state.boot.absenGuru = r.data; this.show(el); });
      } });
    }
  });

  /* ---------- Rekap pribadi ---------- */
  App.route('rekap-pribadi', {
    title: 'Rekap Kehadiran Saya', nav: 'rekap-pribadi',
    render(el) { this.bln = App.today().slice(0, 7); el.innerHTML = `<div class="sec" style="max-width:640px;margin:auto"><div class="row between"><button class="btn icon" id="rp-p">${ic('chevron_left')}</button><h2 id="rp-t"></h2><button class="btn icon" id="rp-n">${ic('chevron_right')}</button></div><div id="rp-b">${App.skeleton(3, 80)}</div></div>`;
      const mv = d => { const [y, m] = this.bln.split('-').map(Number), n = new Date(y, m - 1 + d, 1); this.bln = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0'); this.show(el); }; el.querySelector('#rp-p').onclick = () => mv(-1); el.querySelector('#rp-n').onclick = () => mv(1); },
    show(el) { const [y, m] = this.bln.split('-').map(Number); el.querySelector('#rp-t').textContent = App.bulan[m - 1] + ' ' + y;
      App.get('guru.rekap', { bulan: this.bln }, { ttl: 60, onData: d => { el.querySelector('#rp-b').innerHTML = `<div class="col"><div class="card"><div class="stat"><b class="tnum">${App.fmtNum(d.persen)}%</b><span>Kehadiran · ${d.hariEfektif} hari efektif</span></div><div class="grid g4 keep mt16">${Object.keys(d.rin).map(k => `<div class="stat"><b class="tnum" style="font-size:20px">${d.rin[k]}</b><span>${k}</span></div>`).join('')}</div></div><div class="card flush">${d.harian.map(x => `<div class="li" style="cursor:default"><div class="grow"><b>${App.tglHari(x.tgl)}</b><div class="sm muted tnum">${x.masuk || '–'} – ${x.pulang || '–'}</div></div>${App.badge(x.status)}</div>`).join('') || App.empty('event_busy', 'Belum ada data', '')}</div></div>`; } }); }
  });

  /* ---------- Izin & koreksi ---------- */
  App.route('izin', {
    title: 'Izin & Koreksi', nav: 'izin',
    render(el) { this.tab = 'izin'; el.innerHTML = `<div class="sec" style="max-width:680px;margin:auto"><div class="row between"><div class="seg" id="iz-t"><button data-t="izin" class="on">Izin</button><button data-t="koreksi">Koreksi presensi</button></div><button class="btn pri sm" id="iz-add">${ic('add', 's16')} Ajukan</button></div><div id="iz-l">${App.skeleton(3)}</div></div>`;
      el.querySelector('#iz-t').onclick = e => { const b = e.target.closest('button'); if (!b) return; this.tab = b.dataset.t; el.querySelectorAll('#iz-t button').forEach(x => x.classList.toggle('on', x === b)); this.show(el); };
      el.querySelector('#iz-add').onclick = () => this.form(el); },
    form(el) {
      const iz = this.tab === 'izin', m = App.modal(`<form class="col gap12"><h2>${iz ? 'Ajukan Izin' : 'Ajukan Koreksi Presensi'}</h2>${iz ? App.field('jenis', 'Jenis', { select: ['Sakit', 'Izin', 'Cuti', 'Dinas Luar', 'Tugas Belajar'].map(x => [x, x]) }) + `<div class="grid g2 keep">${App.field('tglMulai', 'Mulai', { type: 'date', val: App.today(), req: true })}${App.field('tglSelesai', 'Selesai', { type: 'date', val: App.today(), req: true })}</div>` : App.field('jenis', 'Yang dikoreksi', { select: [['Masuk', 'Jam masuk'], ['Pulang', 'Jam pulang']] }) + `<div class="grid g2 keep">${App.field('tanggal', 'Tanggal', { type: 'date', val: App.today(), req: true })}${App.field('jamBaru', 'Jam seharusnya', { type: 'time', req: true })}</div>`}${App.field('alasan', 'Alasan', { area: true, req: true })}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri" type="submit">Kirim</button></div></form>`);
      m.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = App.formData(e.target); await App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write(iz ? 'izinguru.ajukan' : 'koreksi.ajukan', f, { invalidate: ['izinguru.', 'koreksi.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); this.show(el); }); };
    },
    show(el) { const iz = this.tab === 'izin'; App.get(iz ? 'izinguru.daftar' : 'koreksi.daftar', {}, { ttl: 20, onData: d => { el.querySelector('#iz-l').innerHTML = d.length ? '<div class="col">' + d.map(z => `<div class="card"><div class="row between"><b>${esc(z.Jenis)}</b>${App.badge(z.Status)}</div><div class="sm muted tnum mt8">${iz ? App.tgl(z.Tgl_Mulai, 1) + (z.Tgl_Selesai !== z.Tgl_Mulai ? ' – ' + App.tgl(z.Tgl_Selesai, 1) : '') : App.tgl(z.Tanggal, 1) + ' · ' + (z.Nilai_Lama || '–') + ' → ' + z.Nilai_Baru}</div><p class="sm ink2 mt8">${esc(z.Alasan)}</p>${z.Catatan ? `<div class="sm mt8" style="background:var(--subtle);padding:8px 12px;border-radius:10px"><b>Catatan Waka:</b> ${esc(z.Catatan)}</div>` : ''}</div>`).join('') + '</div>' : App.empty('event_busy', 'Belum ada pengajuan', 'Gunakan tombol Ajukan.'); } }); }
  });

  /* ---------- Inval ---------- */
  App.route('inval', {
    title: 'Guru Pengganti', nav: 'inval',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:680px;margin:auto"><div class="row between"><h1>Guru Pengganti</h1><button class="btn pri sm" id="iv-add">${ic('add', 's16')} Ajukan inval</button></div><div id="iv-l">${App.skeleton(3)}</div></div>`;
      el.querySelector('#iv-add').onclick = async () => { const j = (await App.get('sesi.jadwal', { tgl: App.today() }, { ttl: 60 })) || { sesi: [] }; if (!j.sesi.length) return App.toast('Tidak ada sesi Anda hari ini.');
        const m = App.modal(`<form class="col gap12"><h2>Ajukan Guru Pengganti</h2>${App.field('idJadwal', 'Sesi hari ini', { select: j.sesi.filter(s => !s.inval).map(s => [s.idJadwal, `${s.mapel} · ${s.kelas} (${s.jam})`]) })}${App.field('alasan', 'Alasan', { area: true, req: true })}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Kirim</button></div></form>`);
        m.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = App.formData(e.target); const r = await App.write('inval.ajukan', { idJadwal: f.idJadwal, tanggal: App.today(), alasan: f.alasan }, { invalidate: ['inval.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); this.show(el); }; }; },
    show(el) { App.get('inval.saya', {}, { ttl: 20, onData: d => { el.querySelector('#iv-l').innerHTML = d.length ? '<div class="col">' + d.map(v => { const mine = v.idPengganti === App.state.user.id; return `<div class="card"><div class="row between"><b>${esc(v.mapel)} · ${esc(v.kelas)}</b>${App.badge(v.status)}</div><div class="sm muted tnum mt8">${App.tglHari(v.tanggal)} · ${v.jam}–${v.jamSelesai}</div><div class="sm mt8">${mine ? `Menggantikan <b>${esc(v.asli)}</b>` : v.pengganti ? `Digantikan <b>${esc(v.pengganti)}</b>` : 'Menunggu penugasan Waka'}</div>${v.alasan ? `<p class="sm muted">${esc(v.alasan)}</p>` : ''}</div>`; }).join('') + '</div>' : App.empty('swap_horiz', 'Tidak ada inval', 'Tugas pengganti akan tampil di sini.'); } }); }
  });

  /* ---------- Antrean tugas ---------- */
  App.route('tugas', {
    title: 'Antrean Tugas', nav: 'tugas',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:680px;margin:auto"><h1>Antrean Tugas</h1><div id="tg-l">${App.skeleton(3)}</div></div>`; },
    show(el) { App.get('tugas.guru', {}, { ttl: 10, onData: d => { el.querySelector('#tg-l').innerHTML = d.total || d.koreksiDitolak ? `<div class="card flush">${d.jurnalBelumFinal.map(j => `<div class="li" data-go="jurnal-form/${j.id}"><div class="ico">${ic('menu_book')}</div><div class="grow"><b>Finalkan jurnal ${esc(j.mapel)} · ${esc(j.kelas)}</b><div class="sm muted">${App.tglHari(j.tanggal)}${j.catatan ? ' · ' + esc(j.catatan) : ''}</div></div>${App.badge(j.status)}</div>`).join('')}${d.inval ? `<div class="li" data-go="inval"><div class="ico">${ic('swap_horiz')}</div><div class="grow"><b>${d.inval} tugas guru pengganti</b></div></div>` : ''}${d.koreksiDitolak ? `<div class="li" data-go="izin"><div class="ico">${ic('event_busy')}</div><div class="grow"><b>${d.koreksiDitolak} koreksi ditolak</b></div></div>` : ''}</div>` : App.empty('task_alt', 'Semua beres', 'Tidak ada tugas tertunda.'); } }); }
  });

  /* ---------- Jurnal: daftar sesi ---------- */
  App.route('jurnal', {
    title: 'Jurnal Mengajar', nav: 'jurnal',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:720px;margin:auto"><div class="row between"><h1>Jurnal Hari Ini</h1><button class="btn sm" data-go="jurnal-riwayat">${ic('history', 's16')} Riwayat</button></div><div id="jl-l">${App.skeleton(3, 90)}</div></div>`;
      el.addEventListener('click', async e => { const b = e.target.closest('[data-buka]'); if (!b) return; if (b.dataset.jr) return App.go('jurnal-form/' + b.dataset.jr); await App.busy(b, async () => { const r = await App.write('sesi.buka', { idJadwal: b.dataset.buka, tgl: App.today() }, { invalidate: ['sesi.', 'jurnal.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.go('jurnal-form/' + r.data.idJurnal); }); }); },
    show(el) { App.get('jurnal.hari', {}, { ttl: 15, onData: d => { el.querySelector('#jl-l').innerHTML = d.sesi.length ? '<div class="col">' + d.sesi.map(s => `<div class="card"><div class="row between"><span class="badge b-mute tnum">JP ${s.jp}${s.jpSelesai > s.jp ? '–' + s.jpSelesai : ''}</span>${s.idJurnal ? App.badge(s.jurnalStatus) : '<span class="badge b-mute">Belum dibuka</span>'}</div><h3 class="mt8">${esc(s.mapel)} · ${esc(s.kelas)}</h3><div class="sm muted tnum">${s.jam}–${s.jamSelesai}</div><button class="btn pri block mt16" data-buka="${s.idJadwal}" data-jr="${s.idJurnal}">${s.idJurnal ? 'Buka jurnal' : 'Buka sesi & isi jurnal'}</button></div>`).join('') + '</div>' : App.empty('menu_book', 'Tidak ada sesi hari ini', 'Jurnal dibuat dari sesi yang dibuka.'); } }); }
  });

  /* ---------- Form jurnal ---------- */
  App.route('jurnal-form/:id', {
    title: 'Form Jurnal', back: true, nav: 'jurnal', perKey: true,
    render(el, ctx) { el.innerHTML = '<div class="sec" id="jf" style="max-width:860px;margin:auto">' + App.skeleton(4, 80) + '</div>'; },
    show(el, ctx) {
      const id = ctx.args[0], self = this;
      App.get('jurnal.get', { id }, { ttl: 3, onData: j => {
        if (self.drawn === id + j.Diubah) return; self.drawn = id + j.Diubah; const ro = !j.editable, V = f => esc(j[f] || '');
        const fld = (f, l, o) => App.field(f, l, Object.assign({ val: j[f] || '', attr: ro ? 'disabled' : '' }, o || {})).replace('<textarea', ro ? '<textarea disabled' : '<textarea');
        el.querySelector('#jf').innerHTML = `<div><h1>${esc(j.Mapel)} · ${esc(j.kelas)}</h1><div class="sm muted tnum">${App.tglHari(j.Tanggal)} · JP ${esc(j.JP)} · ${App.badge(j.Status)}</div></div>
        ${j.Catatan_Validasi && j.Status === 'Dikembalikan' ? `<div class="card" style="border-color:var(--bad)"><b style="color:var(--bad)">Dikembalikan Waka:</b> ${esc(j.Catatan_Validasi)}</div>` : ''}
        <div class="seg" id="jf-s" style="align-self:flex-start"><button data-s="1" class="on">1 Perencanaan</button><button data-s="2">2 Pelaksanaan</button><button data-s="3">3 Presensi</button></div>
        <form id="jf-f" class="col gap16"><div class="card col gap12" data-st="1"><h3>Perencanaan & Tujuan Pembelajaran</h3>${fld('Topik', 'Topik pembelajaran', { req: true })}${fld('TP', 'Tujuan Pembelajaran (TP)', { area: true })}<div class="grid g2 keep">${fld('Metode', 'Metode')}${fld('Media', 'Media / sumber')}</div></div>
        <div class="card col gap12" data-st="2"><h3>Pelaksanaan Kegiatan KBM</h3>${fld('Kegiatan', 'Kegiatan pembelajaran', { area: true, req: true })}${fld('Formatif', 'Asesmen formatif', { area: true })}${fld('Refleksi', 'Refleksi', { area: true })}${fld('Tindak_Lanjut', 'Tindak lanjut', { area: true })}${fld('Bukti_URL', 'Tautan bukti (opsional)', { type: 'url' })}</div>
        <div class="card col gap12" data-st="3"><h3>Presensi & Finalisasi</h3><div class="row between"><span>Verifikasi presensi siswa</span>${j.terverifikasi ? '<span class="badge b-ok">Terverifikasi</span>' : '<span class="badge b-warn">Belum</span>'}</div>${j.jumlah && j.terverifikasi ? `<div class="grid g4 keep">${[['Hadir', j.jumlah.H], ['Sakit', j.jumlah.S], ['Izin', j.jumlah.I], ['Alpa', j.jumlah.A]].map(x => `<div class="stat center"><b class="tnum" style="font-size:20px">${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>` : ''}<button type="button" class="btn" data-go="presensi/${id}">${ic('how_to_reg')} ${j.terverifikasi ? 'Lihat presensi' : 'Verifikasi presensi sekarang'}</button>${j.validasi.length ? `<div class="sm"><b>Riwayat validasi</b>${j.validasi.map(v => `<div class="muted">${App.tgl(v.waktu, 1)} · ${esc(v.status)}${v.catatan ? ' — ' + esc(v.catatan) : ''}</div>`).join('')}</div>` : ''}</div>
        ${ro ? `<div class="card acc center">${j.Status === 'Divalidasi' ? 'Jurnal sudah divalidasi dan dikunci.' : 'Jendela edit telah berakhir.'}</div>` : `<div class="row" style="position:sticky;bottom:calc(var(--nav-h) + 8px);background:var(--canvas);padding:8px 0"><button type="button" class="btn grow" id="jf-d">Simpan draf</button><button type="button" class="btn pri grow" id="jf-fn">${ic('task_alt')} Finalkan</button></div>`}</form>`;
        const form = el.querySelector('#jf-f'), wide = matchMedia('(min-width:1024px)'), step = n => el.querySelectorAll('[data-st]').forEach(c => c.classList.toggle('hide', !wide.matches && c.dataset.st !== String(n)));
        step(1); wide.onchange = () => step(el.querySelector('#jf-s .on').dataset.s); el.querySelector('#jf-s').onclick = e => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('#jf-s button').forEach(x => x.classList.toggle('on', x === b)); step(b.dataset.s); };
        const data = () => { const f = App.formData(form), o = {}; ['Topik', 'TP', 'Metode', 'Media', 'Kegiatan', 'Refleksi', 'Tindak_Lanjut', 'Formatif', 'Bukti_URL'].forEach(k => o[k] = f[k] || ''); return o; };
        const d = el.querySelector('#jf-d'); if (d) d.onclick = () => App.busy(d, async () => { const r = await App.write('jurnal.simpan', { id, isi: data() }, { invalidate: ['jurnal.', 'tugas.'], queue: true, label: 'Draf jurnal' }); if (r.success && !r.queued) App.toast('Draf tersimpan.', 'ok'); else if (!r.success) App.toast(r.message, 'bad'); });
        const fn = el.querySelector('#jf-fn'); if (fn) fn.onclick = () => App.busy(fn, async () => { const r = await App.write('jurnal.final', { id, isi: data() }, { invalidate: ['jurnal.', 'tugas.', 'sesi.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.toast(r.message, 'ok'); App.go('jurnal'); });
      } });
    }
  });

  /* ---------- Riwayat jurnal ---------- */
  App.route('jurnal-riwayat', {
    title: 'Riwayat Jurnal', nav: 'jurnal-riwayat',
    render(el) { this.f = ''; el.innerHTML = `<div class="sec" style="max-width:900px;margin:auto"><div class="row between"><h1>Riwayat Jurnal</h1><button class="btn sm" data-go="laporan-jurnal">${ic('description', 's16')} Laporan</button></div><div class="chips" id="jr-c">${['', 'Draf', 'Final', 'Divalidasi', 'Dikembalikan'].map(s => `<button class="chip ${s ? '' : 'on'}" data-f="${s}">${s || 'Semua'}</button>`).join('')}</div><div id="jr-l">${App.skeleton(4, 64)}</div></div>`; el.querySelector('#jr-c').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; this.f = b.dataset.f; el.querySelectorAll('#jr-c .chip').forEach(x => x.classList.toggle('on', x === b)); this.draw(el); }; },
    draw(el) { const d = (this.data || []).filter(x => !this.f || x.status === this.f); el.querySelector('#jr-l').innerHTML = d.length ? `<div class="card flush">${d.map(j => `<div class="li" data-go="jurnal-detail/${j.id}"><div class="grow"><b>${esc(j.mapel)} · ${esc(j.kelas)}</b><div class="sm muted tnum">${App.tgl(j.tanggal, 1)} · JP ${esc(j.jp)}${j.topik ? ' · ' + esc(j.topik) : ''}</div></div>${App.badge(j.status)}</div>`).join('')}</div>` : App.empty('history', 'Belum ada jurnal', ''); },
    show(el) { App.get('jurnal.riwayat', {}, { ttl: 30, onData: d => { this.data = d; this.draw(el); } }); }
  });
  App.route('jurnal-detail/:id', {
    title: 'Detail Jurnal', back: true, nav: 'jurnal-riwayat', perKey: true,
    render(el) { el.innerHTML = '<div class="sec" id="jd" style="max-width:760px;margin:auto">' + App.skeleton(3, 100) + '</div>'; },
    show(el, ctx) { App.get('jurnal.get', { id: ctx.args[0] }, { ttl: 20, onData: j => { const row = (a, b) => b ? `<div><div class="sm muted">${a}</div><div>${esc(b)}</div></div>` : ''; el.querySelector('#jd').innerHTML = `<div class="row between"><div><h1>${esc(j.Mapel)} · ${esc(j.kelas)}</h1><div class="sm muted tnum">${App.tglHari(j.Tanggal)} · JP ${esc(j.JP)}</div></div>${App.badge(j.Status)}</div><div class="card col gap12">${row('Topik', j.Topik)}${row('Tujuan Pembelajaran', j.TP)}${row('Metode', j.Metode)}${row('Media', j.Media)}${row('Kegiatan', j.Kegiatan)}${row('Formatif', j.Formatif)}${row('Refleksi', j.Refleksi)}${row('Tindak lanjut', j.Tindak_Lanjut)}</div><div class="card"><h3>Presensi siswa</h3>${j.terverifikasi && j.jumlah ? `<div class="grid g4 keep mt8">${[['Hadir', j.jumlah.H], ['Sakit', j.jumlah.S], ['Izin', j.jumlah.I], ['Alpa', j.jumlah.A]].map(x => `<div class="stat center"><b class="tnum">${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>` : '<p class="muted sm mt8">Belum terverifikasi.</p>'}</div><div class="card"><h3>Riwayat validasi Waka</h3>${j.validasi.length ? j.validasi.map(v => `<div class="li" style="cursor:default;padding:8px 0"><div class="grow"><b>${esc(v.status)}</b><div class="sm muted">${esc(v.catatan || '')}</div></div><span class="sm muted">${App.tgl(v.waktu, 1)}</span></div>`).join('') : '<p class="muted sm mt8">Belum divalidasi.</p>'}</div>${j.editable && j.ID_Guru === App.state.user.id ? `<button class="btn pri block" data-go="jurnal-form/${j.ID_Jurnal}">Ubah jurnal</button>` : ''}`; } }); }
  });

  /* ---------- Laporan jurnal ---------- */
  App.route('laporan-jurnal', {
    title: 'Laporan Jurnal', back: true, nav: 'jurnal-riwayat',
    render(el) { const a = App.today().slice(0, 8) + '01';
      el.innerHTML = `<div class="sec" style="max-width:520px;margin:auto"><h1>Laporan Jurnal Mengajar</h1><form class="card col gap12" id="lj"><div class="grid g2 keep">${App.field('dari', 'Dari', { type: 'date', val: a })}${App.field('sampai', 'Sampai', { type: 'date', val: App.today() })}</div><button class="btn pri block">${ic('description')} Pratinjau & Unduh</button></form></div>`;
      el.querySelector('#lj').onsubmit = e => { e.preventDefault(); if (App.laporan) App.laporan.buka('JURNAL_GURU', App.formData(e.target)); else App.toast('Modul laporan belum tersedia.', 'bad'); }; }
  });
})();
