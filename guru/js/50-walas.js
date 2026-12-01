/* Portal Guru — Wali Kelas: beranda, rekap kehadiran, koreksi & izin, pembinaan, nilai kelas, surat. */
(function () {
  const { ic, esc } = App;
  const P = [['hari', 'Hari ini'], ['minggu', 'Minggu'], ['bulan', 'Bulan'], ['semester', 'Semester'], ['tahun', 'Tahun']];
  const kelas = async () => { const k = (await App.get('walas.kelas', {}, { ttl: 300 })) || []; return k; };
  const pilihKelas = (el, k, cb) => { if (k.length < 2) return ''; return `<select class="inp" id="wk-r" style="max-width:180px">${k.map(x => `<option value="${x.id}">${esc(x.nama)}</option>`).join('')}</select>`; };

  App.route('walas', {
    title: 'Wali Kelas', nav: 'walas',
    render(el) { el.innerHTML = '<div class="sec" id="wb" style="max-width:900px;margin:auto">' + App.skeleton(4, 90) + '</div>'; },
    show(el) {
      App.get('walas.beranda', {}, { ttl: 30, onData: d => {
        const h = d.hariIni || {}, b = d.bulan || {};
        el.querySelector('#wb').innerHTML = `<div><div class="sm muted">${App.tglHari(App.today())}</div><h1>Kelas ${esc(d.rombel.nama)}</h1><div class="sm muted">${d.jumlahSiswa} siswa</div></div>
          <div class="grid g4 keep">${[['Hadir hari ini', h.H != null ? h.H : '–'], ['Terlambat', h.T != null ? h.T : '–'], ['Alpa', h.A != null ? h.A : '–'], ['Kehadiran bulan ini', App.fmtNum(b.persen) + '%']].map(a => `<div class="stat"><b class="tnum">${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div>
          <div class="grid g2"><div class="card" data-go="walas-koreksi" style="cursor:pointer"><div class="card-h"><div class="row">${ic('edit_calendar')}<h3>Perlu Persetujuan</h3></div><span class="badge ${d.izinMenunggu + d.perangkatMenunggu ? 'b-warn' : 'b-ok'}">${d.izinMenunggu + d.perangkatMenunggu}</span></div><div class="sm muted">${d.izinMenunggu} izin siswa · ${d.perangkatMenunggu} perangkat baru</div></div>
          <div class="card" data-go="walas-kehadiran" style="cursor:pointer"><div class="card-h"><div class="row">${ic('fact_check')}<h3>Rekap Kehadiran</h3></div></div><div class="sm muted">Harian hingga tahunan</div></div></div>
          <div><h2 style="margin-bottom:8px">Siswa Perlu Perhatian</h2><div class="card flush">${(d.perhatian || []).length ? d.perhatian.map(s => `<div class="li" data-go="walas-pembinaan"><div class="grow"><b>${esc(s.nama)}</b><div class="sm muted">Alpa beruntun ${s.alpaBeruntun || 0} · Hadir ${App.fmtNum(s.persen)}%</div></div><span class="badge b-bad">Perhatian</span></div>`).join('') : App.empty('verified', 'Semua baik', 'Tidak ada siswa dalam pemantauan.')}</div></div>`;
      } });
    }
  });

  App.route('walas-kehadiran', {
    title: 'Rekap Kehadiran Kelas', back: true, nav: 'walas-kehadiran',
    async render(el) { this.p = 'bulan'; this.r = ''; el.innerHTML = `<div class="sec" style="max-width:980px;margin:auto"><div class="row between wrap"><h1>Rekap Kehadiran Kelas</h1><div class="row"><span id="wk-s"></span><button class="btn" id="wk-x">${ic('download')} Unduh</button></div></div><div class="chips" id="wk-c">${P.map(p => `<button class="chip ${p[0] === 'bulan' ? 'on' : ''}" data-p="${p[0]}">${p[1]}</button>`).join('')}</div><div id="wk-b">${App.skeleton(4, 60)}</div></div>`;
      el.querySelector('#wk-c').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; this.p = b.dataset.p; el.querySelectorAll('#wk-c .chip').forEach(x => x.classList.toggle('on', x === b)); this.show(el); };
      el.querySelector('#wk-x').onclick = () => App.laporan ? App.laporan.buka('REKAP_KEHADIRAN', { rombel: this.r, periode: this.p }) : App.toast('Modul laporan belum tersedia.', 'bad'); },
    async show(el) {
      const k = await kelas(); if (!this.r && k[0]) { this.r = k[0].id; if (k.length > 1) { el.querySelector('#wk-s').innerHTML = pilihKelas(el, k); el.querySelector('#wk-r').onchange = e => { this.r = e.target.value; this.show(el); }; } }
      if (!this.r) return el.querySelector('#wk-b').innerHTML = App.empty('groups', 'Bukan wali kelas', '');
      App.get('rekap.kehadiran', { rombel: this.r, periode: this.p, tgl: App.today() }, { ttl: 60, onData: d => {
        const r = d.ringkas;
        el.querySelector('#wk-b').innerHTML = `<div class="sm muted">${esc(d.periode.label)} · ${d.hariEfektif} hari efektif</div><div class="grid g4 keep mt8">${[['Hadir', r.H], ['Terlambat', r.T], ['Izin/Sakit', r.I + r.S], ['Alpa', r.A]].map(a => `<div class="stat"><b class="tnum">${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div><div class="card flush mt16">${App.table([{ k: 'nama', t: 'Nama', fmt: (v, s) => `<b>${esc(v)}</b><div class="sm muted tnum">${esc(s.nis)}</div>` }, { k: 'H', t: 'H', r: 1 }, { k: 'T', t: 'T', r: 1 }, { k: 'I', t: 'I', r: 1 }, { k: 'S', t: 'S', r: 1 }, { k: 'A', t: 'A', r: 1, fmt: v => v ? `<b style="color:var(--bad)">${v}</b>` : v }, { k: 'persen', t: '%', r: 1, fmt: v => App.fmtNum(v) + '%' }], d.siswa, { dense: 1 })}</div>`;
      } });
    }
  });

  App.route('walas-koreksi', {
    title: 'Koreksi & Izin Siswa', back: true, nav: 'walas-koreksi',
    render(el) { this.t = 'Menunggu'; el.innerHTML = `<div class="sec" style="max-width:820px;margin:auto"><div class="row between wrap"><h1>Koreksi & Izin Siswa</h1><button class="btn pri sm" id="kz-k">${ic('edit_calendar', 's16')} Koreksi presensi</button></div><div class="chips" id="kz-c">${['Menunggu', 'Disetujui', 'Ditolak'].map((s, i) => `<button class="chip ${i ? '' : 'on'}" data-s="${s}">${s}</button>`).join('')}</div><div id="kz-l">${App.skeleton(3, 90)}</div></div>`;
      el.querySelector('#kz-c').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; this.t = b.dataset.s; el.querySelectorAll('#kz-c .chip').forEach(x => x.classList.toggle('on', x === b)); this.show(el); };
      el.querySelector('#kz-k').onclick = () => this.koreksi(el); },
    async koreksi(el) {
      const sis = (await App.get('walas.siswa', {}, { ttl: 120 })) || [];
      const m = App.modal(`<form class="col gap12"><h2>Koreksi Presensi Siswa</h2>${App.field('idSiswa', 'Siswa', { select: sis.map(s => [s.id, s.nama]) })}<div class="grid g2 keep">${App.field('tanggal', 'Tanggal', { type: 'date', val: App.today(), req: true })}${App.field('status', 'Status', { select: ['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Dispensasi', 'Alpa'].map(x => [x, x]) })}</div>${App.field('alasan', 'Alasan koreksi', { area: true, req: true })}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Simpan koreksi</button></div></form>`);
      m.querySelector('form').onsubmit = e => { e.preventDefault(); App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('walas.koreksi', App.formData(e.target), { invalidate: ['rekap.', 'walas.', 'pres.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); }); };
    },
    show(el) {
      App.get('izin.siswa.daftar', { status: this.t }, { ttl: 15, onData: d => {
        el.querySelector('#kz-l').innerHTML = d.length ? '<div class="col">' + d.map(z => `<div class="card"><div class="row between"><div><b>${esc(z.nama)}</b><div class="sm muted">${esc(z.kelas)} · ${esc(z.jenis)}</div></div>${App.badge(z.status)}</div><div class="sm tnum mt8">${App.tgl(z.mulai, 1)}${z.selesai !== z.mulai ? ' – ' + App.tgl(z.selesai, 1) : ''}</div><p class="sm ink2 mt8">${esc(z.alasan)}</p>${z.berkas ? `<a class="sm" href="${esc(z.berkas)}" target="_blank" rel="noopener">${ic('attach_file', 's16')} Lihat lampiran</a>` : ''}${z.status === 'Menunggu' ? `<div class="row mt16" style="justify-content:flex-end"><button class="btn bad sm" data-t="${z.id}">Tolak</button><button class="btn pri sm" data-s="${z.id}">Setujui</button></div>` : z.catatan ? `<div class="sm muted mt8">${esc(z.catatan)}</div>` : ''}</div>`).join('') + '</div>' : App.empty('event_available', 'Tidak ada pengajuan', '');
        const putus = async (id, k, catatan) => { const r = await App.write('izin.siswa.putuskan', { id, keputusan: k, catatan }, { invalidate: ['izin.', 'walas.', 'rekap.', 'pres.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.toast(r.message, 'ok'); this.show(el); };
        el.querySelectorAll('#kz-l [data-s]').forEach(b => b.onclick = () => App.busy(b, () => putus(b.dataset.s, 'Setuju', '')));
        el.querySelectorAll('#kz-l [data-t]').forEach(b => b.onclick = () => { const m = App.modal(`<form class="col gap12"><h2>Tolak pengajuan</h2>${App.field('catatan', 'Alasan penolakan', { area: true, req: true })}<div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn bad">Tolak</button></div></form>`); m.querySelector('form').onsubmit = e => { e.preventDefault(); m.close(); putus(b.dataset.t, 'Tolak', App.formData(e.target).catatan); }; });
      } });
    }
  });

  App.route('walas-pembinaan', {
    title: 'Pembinaan Siswa', back: true, nav: 'walas-pembinaan',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:760px;margin:auto"><div class="row between"><h1>Pembinaan Siswa</h1><button class="btn pri sm" id="pb-add">${ic('add', 's16')} Catatan</button></div><div id="pb-l">${App.skeleton(3, 80)}</div></div>`;
      el.querySelector('#pb-add').onclick = async () => { const sis = (await App.get('walas.siswa', {}, { ttl: 120 })) || [];
        const m = App.modal(`<form class="col gap12"><h2>Catatan Pembinaan</h2>${App.field('idSiswa', 'Siswa', { select: sis.map(s => [s.id, s.nama]) })}${App.field('catatan', 'Catatan', { area: true, req: true })}<label class="row"><input type="checkbox" name="eskalasi" value="1"> Eskalasi ke Guru BK</label><div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Simpan</button></div></form>`);
        m.querySelector('form').onsubmit = e => { e.preventDefault(); const f = App.formData(e.target); f.eskalasi = !!f.eskalasi; App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('pembinaan.buat', f, { invalidate: ['pembinaan.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); this.show(el); }); }; }; },
    show(el) { App.get('pembinaan.daftar', {}, { ttl: 20, onData: d => { el.querySelector('#pb-l').innerHTML = d.length ? '<div class="col">' + d.map(x => `<div class="card"><div class="row between"><b>${esc(x.nama)}</b>${x.eskalasi ? '<span class="badge b-warn">Eskalasi BK</span>' : ''}</div><div class="sm muted tnum">${App.tgl(x.tanggal, 1)}</div><p class="sm ink2 mt8">${esc(x.catatan)}</p></div>`).join('') + '</div>' : App.empty('diversity_3', 'Belum ada catatan', 'Catat pembinaan siswa di sini.'); } }); }
  });

  App.route('walas-nilai', {
    title: 'Nilai Kelas', back: true, nav: 'walas-nilai',
    async render(el) { el.innerHTML = `<div class="sec" style="max-width:1000px;margin:auto"><div class="row between wrap"><h1>Nilai Kelas</h1><span id="wn-s"></span></div><div id="wn-b">${App.skeleton(4, 60)}</div></div>`; },
    async show(el) {
      const k = await kelas(); if (!k.length) return el.querySelector('#wn-b').innerHTML = App.empty('groups', 'Bukan wali kelas', '');
      if (!this.r) this.r = k[0].id;
      App.get('nilai.kelas', { idRombel: this.r }, { ttl: 60, onData: d => {
        el.querySelector('#wn-b').innerHTML = `<div class="card flush">${App.table([{ k: 'nama', t: 'Nama', fmt: (v, s) => `<b>${esc(v)}</b><div class="sm muted tnum">${esc(s.nis)}</div>` }].concat(d.mapel.map((m, i) => ({ k: 'nilai', t: m, r: 1, fmt: v => { const n = v[i]; return n === null ? '–' : `<span style="${n < d.kkm ? 'color:var(--bad)' : ''}">${App.fmtNum(n)}</span>`; } }))).concat([{ k: 'rata', t: 'Rata', r: 1, fmt: v => `<b>${App.fmtNum(v)}</b>` }, { k: 'belumTuntas', t: 'Belum tuntas', r: 1 }]), d.siswa, { dense: 1 })}</div>`;
      } });
    }
  });

  App.route('walas-surat', {
    title: 'Surat & Laporan', back: true, nav: 'walas-surat',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:640px;margin:auto"><h1>Surat & Laporan</h1><div class="card flush">${[['REKAP_KEHADIRAN', 'Rekap Kehadiran Kelas', 'fact_check', 'DOCX · periode bulan/semester'], ['SURAT_PERINGATAN', 'Surat Peringatan Kehadiran', 'mail', 'DOCX · untuk orang tua/wali']].map(a => `<div class="li" data-l="${a[0]}"><div class="ico">${ic(a[2])}</div><div class="grow"><b>${a[1]}</b><div class="sm muted">${a[3]}</div></div>${ic('chevron_right')}</div>`).join('')}</div></div>`;
      el.onclick = async e => { const l = e.target.closest('[data-l]'); if (!l) return; const k = await kelas(); if (!App.laporan) return App.toast('Modul laporan belum tersedia.', 'bad'); App.laporan.buka(l.dataset.l, { rombel: k[0] ? k[0].id : '', periode: 'bulan' }); }; }
  });
})();
