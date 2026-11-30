/* Portal Waka — monitoring hari ini, rekonsiliasi, kepatuhan guru, supervisi, rekap siswa. */
(function () {
  const { ic, esc } = App;
  const stat = (a, b, go) => `<div class="stat" ${go ? `data-go="${go}" style="cursor:pointer"` : ''}><b class="tnum">${b}</b><span>${a}</span></div>`;

  App.route('monitoring', {
    title: 'Monitoring Hari Ini', nav: 'monitoring',
    render(el) { el.innerHTML = '<div class="sec" id="mn" style="max-width:1040px;margin:auto">' + App.skeleton(4, 100) + '</div>'; },
    show(el) { const load = () => App.get('waka.monitoring', {}, { ttl: 20, onData: d => {
      const s = d.siswa, g = d.guru, se = d.sesi, p = d.pending, pt = (p.kartu || 0) + p.jurnal + p.izinSiswa + p.izinGuru + p.koreksi + p.inval;
      el.querySelector('#mn').innerHTML = `<div class="row between wrap"><div><div class="sm muted">${App.tglHari(d.tanggal)}${d.efektif ? '' : ' · bukan hari efektif'}</div><h1>Monitoring Hari Ini</h1></div><button class="btn" id="mn-r">${ic('refresh')} Segarkan</button></div>
        <div class="grid g4 keep">${stat('Kehadiran siswa', App.fmtNum(s.persen) + '%')}${stat('Siswa alpa', s.A, 'rekap-siswa')}${stat('Guru hadir', g.hadir + '/' + g.aktif, 'kehadiran-guru')}${stat('Sesi terverifikasi', se.terverifikasi + '/' + se.total, 'rekonsiliasi')}</div>
        <div class="grid g2"><div class="card"><div class="card-h"><h3>Sedang berlangsung</h3><span class="badge b-mute">${d.berjalan.length} sesi</span></div>${d.berjalan.length ? d.berjalan.map(x => `<div class="row between sm" style="padding:6px 0"><span><b>${esc(x.mapel)}</b> · ${esc(x.kelas)}<div class="muted">${esc(x.guru)}</div></span><span class="badge ${x.terverifikasi ? 'b-ok' : x.idJurnal ? 'b-warn' : 'b-mute'}">${x.terverifikasi ? 'Terverifikasi' : x.idJurnal ? 'Dibuka' : 'Belum dibuka'}</span></div>`).join('') : '<p class="muted sm mt8">Tidak ada sesi berlangsung.</p>'}</div>
        <div class="card"><div class="card-h"><h3>Perlu tindakan</h3><span class="badge ${pt ? 'b-warn' : 'b-ok'}">${pt}</span></div>${[['Absen kartu menunggu verifikasi', p.kartu || 0, 'kartu-log'], ['Jurnal menunggu validasi', p.jurnal, 'validasi'], ['Izin siswa menunggu', p.izinSiswa, 'izin'], ['Izin guru menunggu', p.izinGuru, 'izin'], ['Koreksi presensi guru', p.koreksi, 'izin'], ['Inval menunggu', p.inval, 'inval'], ['Sesi lewat tanpa jurnal', se.belumDibuka, 'rekonsiliasi']].map(a => `<div class="li" data-go="${a[2]}" style="padding:8px 0"><div class="grow sm">${a[0]}</div><b class="tnum">${a[1]}</b></div>`).join('')}</div></div>
        <div class="card"><h3>Kehadiran per kelas hari ini</h3><div id="mn-c" class="mt16"></div></div>`;
      el.querySelector('#mn-r').onclick = () => { App.invalidate('waka.'); load(); };
      App.chart.bar(el.querySelector('#mn-c'), { labels: d.rombel.map(r => r.nama), series: [{ name: 'Hadir %', data: d.rombel.map(r => r.persen) }], fmt: v => App.fmtNum(v) + '%' });
      App.setCount('validasi', p.jurnal);
    } }); load(); }
  });

  App.route('rekonsiliasi', {
    title: 'Rekonsiliasi', nav: 'rekonsiliasi',
    render(el) { this.t = App.today(); el.innerHTML = `<div class="sec" style="max-width:900px;margin:auto"><div class="row between wrap"><h1>Rekonsiliasi Presensi & Jurnal</h1><input type="date" class="inp" id="rc-t" value="${this.t}" style="max-width:180px"></div><p class="sm muted">Sesi yang presensi atau jurnalnya belum tuntas.</p><div id="rc-l">${App.skeleton(4, 64)}</div></div>`; el.querySelector('#rc-t').onchange = e => { this.t = e.target.value; this.show(el); }; },
    show(el) { App.get('waka.rekonsiliasi', { tgl: this.t }, { ttl: 20, onData: d => {
      el.querySelector('#rc-l').innerHTML = `<div class="grid g3 keep">${stat('Sesi terjadwal', d.total)}${stat('Selisih', d.selisih)}${stat('Tuntas', d.total - d.selisih)}</div><div class="card flush mt16">${d.sesi.length ? d.sesi.map(x => `<div class="li" ${x.idJurnal ? `data-go="jurnal-detail/${x.idJurnal}"` : 'style="cursor:default"'}><div class="grow"><b>${esc(x.mapel)} · ${esc(x.kelas)}</b><div class="sm muted tnum">${x.jam}–${x.jamSelesai} · ${esc(x.guru)}${x.inval ? ' (inval)' : ''}</div></div>${x.masalah ? `<span class="badge b-warn">${esc(x.masalah)}</span>` : '<span class="badge b-ok">Tuntas</span>'}</div>`).join('') : App.empty('event_available', 'Tidak ada sesi', d.efektif ? '' : 'Bukan hari efektif.')}</div>`;
    } }); }
  });

  App.route('kepatuhan', {
    title: 'Kepatuhan Guru', nav: 'kepatuhan',
    render(el) { this.b = App.today().slice(0, 7); el.innerHTML = `<div class="sec" style="max-width:960px;margin:auto"><div class="row between wrap"><h1>Kepatuhan Guru</h1><input type="month" class="inp" id="kp-b" value="${this.b}" style="max-width:180px"></div><div id="kp-l">${App.skeleton(4, 60)}</div></div>`; el.querySelector('#kp-b').onchange = e => { this.b = e.target.value; this.show(el); }; },
    show(el) { App.get('waka.kepatuhan', { bulan: this.b }, { ttl: 60, onData: d => {
      const bar = v => `<div style="background:var(--subtle);border-radius:8px;height:8px;min-width:80px"><div style="width:${Math.min(100, v)}%;height:8px;border-radius:8px;background:${v < 60 ? 'var(--bad)' : v < 85 ? 'var(--warn)' : 'var(--ok)'}"></div></div>`;
      el.querySelector('#kp-l').innerHTML = `<div class="sm muted">${d.hariEfektif} hari efektif</div><div class="card flush mt8">${App.table([{ k: 'nama', t: 'Guru', fmt: v => `<b>${esc(v)}</b>` }, { k: 'sesi', t: 'Sesi', r: 1 }, { k: 'persenJurnal', t: 'Jurnal final', fmt: (v, r) => `<div class="row">${bar(v)}<span class="tnum sm">${App.fmtNum(v)}%</span></div>` }, { k: 'validasi', t: 'Valid', r: 1 }, { k: 'persenHadir', t: 'Hadir', r: 1, fmt: v => App.fmtNum(v) + '%' }, { k: 'terlambat', t: 'Terlambat', r: 1 }], d.guru, { dense: 1 })}</div>`;
    } }); }
  });

  App.route('supervisi', {
    title: 'Supervisi', nav: 'supervisi',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:860px;margin:auto"><div class="row between"><h1>Supervisi</h1><button class="btn pri sm" id="sv-add">${ic('add', 's16')} Catat supervisi</button></div><div id="sv-l">${App.skeleton(3, 80)}</div></div>`;
      el.querySelector('#sv-add').onclick = async () => { const g = ((await App.get('master.daftar', { tabel: 'guru' }, { ttl: 300 })) || { baris: [] }).baris.filter(x => x.Status === 'Aktif');
        const m = App.modal(`<form class="col gap12"><h2>Catat supervisi</h2>${App.field('idGuru', 'Guru', { select: g.map(x => [x.ID_Guru, x.Nama]) })}<div class="grid g2 keep">${App.field('tanggal', 'Tanggal', { type: 'date', val: App.today() })}${App.field('jenis', 'Jenis', { select: ['Kunjungan Kelas', 'Telaah Perangkat', 'Observasi Jurnal'].map(x => [x, x]) })}</div>${App.field('skor', 'Skor (0–100)', { type: 'number' })}${App.field('catatan', 'Catatan', { area: true })}${App.field('tindakLanjut', 'Tindak lanjut', { area: true })}${App.field('status', 'Status', { select: ['Terjadwal', 'Selesai'].map(x => [x, x]), val: 'Selesai' })}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Simpan</button></div></form>`);
        m.querySelector('form').onsubmit = e => { e.preventDefault(); App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('supervisi.simpan', App.formData(e.target), { invalidate: ['supervisi.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); this.show(el); }); }; }; },
    show(el) { App.get('supervisi.daftar', {}, { ttl: 30, onData: d => { el.querySelector('#sv-l').innerHTML = d.length ? '<div class="col">' + d.map(s => `<div class="card"><div class="row between"><b>${esc(s.guru)}</b>${s.skor !== null ? `<span class="badge ${s.skor >= 80 ? 'b-ok' : s.skor >= 60 ? 'b-warn' : 'b-bad'}">${s.skor}</span>` : ''}</div><div class="sm muted">${esc(s.jenis)} · ${App.tgl(s.tanggal, 1)} · ${esc(s.status)}</div>${s.catatan ? `<p class="sm mt8">${esc(s.catatan)}</p>` : ''}${s.tindakLanjut ? `<p class="sm muted">Tindak lanjut: ${esc(s.tindakLanjut)}</p>` : ''}</div>`).join('') + '</div>' : App.empty('visibility', 'Belum ada supervisi', 'Catat hasil supervisi guru di sini.'); } }); }
  });

  App.rekapRoute('rekap-siswa', { title: 'Rekap Kehadiran Siswa' });
  App.arahanRoutes('waka');
})();
