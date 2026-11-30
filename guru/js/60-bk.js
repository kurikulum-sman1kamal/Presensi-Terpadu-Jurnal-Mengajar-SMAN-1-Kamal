/* Portal Guru — Bimbingan Konseling. Isi catatan konseling hanya tampil untuk Guru BK. */
(function () {
  const { ic, esc } = App;
  const lv = l => `<span class="badge ${l === 'Tinggi' ? 'b-bad' : 'b-warn'}">${l}</span>`;
  const stB = s => `<span class="badge ${s === 'Selesai' ? 'b-ok' : s === 'Baru' ? 'b-bad' : s === 'Proses' ? 'b-warn' : 'b-acc'}">${esc(s)}</span>`;
  const LAYANAN = ['Konseling Individu', 'Konseling Kelompok', 'Bimbingan Klasikal', 'Konsultasi', 'Home Visit'];

  App.route('bk', {
    title: 'Bimbingan Konseling', nav: 'bk',
    render(el) { el.innerHTML = '<div class="sec" id="bb" style="max-width:960px;margin:auto">' + App.skeleton(4, 90) + '</div>'; },
    show(el) { App.get('bk.beranda', {}, { ttl: 30, onData: d => {
      el.querySelector('#bb').innerHTML = `<div><div class="sm muted">${App.tglHari(App.today())}</div><h1>Beranda BK</h1></div>
        <div class="grid g4 keep">${[['Siswa berisiko', d.risiko, 'bk-risiko'], ['Risiko tinggi', d.tinggi, 'bk-risiko'], ['Kasus aktif', d.kasusAktif, 'bk-konseling'], ['Panggilan ortu', d.panggilan, 'bk-konseling']].map(a => `<div class="stat" data-go="${a[2]}" style="cursor:pointer"><b class="tnum">${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div>
        <div class="grid g2"><div class="card"><div class="card-h"><h3>Kehadiran bulan ini</h3></div><div class="stat"><b class="tnum">${App.fmtNum(d.bulan.persen)}%</b><span>H ${d.bulan.H} · T ${d.bulan.T} · I/S ${d.bulan.I + d.bulan.S} · A ${d.bulan.A}</span></div><button class="btn block mt16" data-go="bk-analitik">${ic('monitoring')} Analitik</button></div>
        <div class="card"><div class="card-h"><h3>Eskalasi Wali Kelas</h3><span class="badge ${d.eskalasi ? 'b-warn' : 'b-ok'}">${d.eskalasi}</span></div><div class="sm muted">Catatan pembinaan yang diteruskan ke BK.</div><button class="btn block mt16" data-go="bk-risiko">Lihat siswa</button></div></div>
        <div><h2 style="margin-bottom:8px">Perlu Perhatian</h2><div class="card flush">${d.teratas.length ? d.teratas.map(s => `<div class="li" data-go="bk-kasus/${s.idKasus || 'baru:' + s.id}"><div class="grow"><b>${esc(s.nama)}</b> <span class="sm muted">${esc(s.kelas)}</span><div class="sm muted">${esc(s.alasan.join(' · '))}</div></div>${lv(s.level)}</div>`).join('') : App.empty('verified', 'Tidak ada siswa berisiko', 'Berdasarkan ambang kehadiran sekolah.')}</div></div>`;
    } }); }
  });

  App.route('bk-risiko', {
    title: 'Siswa Berisiko', nav: 'bk-risiko',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:860px;margin:auto"><h1>Siswa Berisiko</h1><p class="sm muted">Dihitung otomatis dari presensi dan eskalasi Wali Kelas terhadap ambang sekolah.</p><div id="br-l">${App.skeleton(4, 72)}</div></div>`; },
    show(el) { App.get('bk.risiko', {}, { ttl: 60, onData: d => {
      el.querySelector('#br-l').innerHTML = d.length ? '<div class="card flush">' + d.map(s => `<div class="li" data-go="bk-kasus/${s.idKasus || 'baru:' + s.id}"><div class="grow"><b>${esc(s.nama)}</b> <span class="sm muted">${esc(s.kelas)} · ${esc(s.nis)}</span><div class="sm muted">${esc(s.alasan.join(' · '))}</div></div>${s.idKasus ? '<span class="badge b-acc">Ada kasus</span>' : ''}${lv(s.level)}</div>`).join('') + '</div>' : App.empty('verified', 'Tidak ada siswa berisiko', 'Semua siswa di cakupan Anda di atas ambang.');
    } }); }
  });

  App.route('bk-konseling', {
    title: 'Konseling', nav: 'bk-konseling',
    render(el) { this.f = ''; el.innerHTML = `<div class="sec" style="max-width:860px;margin:auto"><div class="row between"><h1>Konseling</h1><button class="btn pri sm" id="bl-add">${ic('add', 's16')} Kasus baru</button></div><div class="chips" id="bl-c">${['', 'Baru', 'Proses', 'Pemantauan', 'Selesai'].map(s => `<button class="chip ${s ? '' : 'on'}" data-f="${s}">${s || 'Semua'}</button>`).join('')}</div><div id="bl-l">${App.skeleton(4, 72)}</div></div>`;
      el.querySelector('#bl-c').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; this.f = b.dataset.f; el.querySelectorAll('#bl-c .chip').forEach(x => x.classList.toggle('on', x === b)); this.draw(el); };
      el.querySelector('#bl-add').onclick = async () => { const sis = (await App.get('walas.siswa', { rombel: 'SEMUA' }, { ttl: 300 })) || []; const m = App.modal(`<form class="col gap12"><h2>Pilih siswa</h2>${App.field('s', 'Siswa', { select: sis.map(s => [s.id, s.nama + ' · ' + s.rombel]) })}<div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Lanjut</button></div></form>`); m.querySelector('form').onsubmit = e => { e.preventDefault(); m.close(); App.go('bk-kasus/baru:' + App.formData(e.target).s); }; }; },
    draw(el) { const d = (this.data || []).filter(k => !this.f || k.status === this.f); el.querySelector('#bl-l').innerHTML = d.length ? '<div class="card flush">' + d.map(k => `<div class="li" data-go="bk-kasus/${k.id}"><div class="grow"><b>${esc(k.nama)}</b> <span class="sm muted">${esc(k.rombel)}</span><div class="sm muted">${esc(k.layanan)} · ${App.tgl(k.tanggal, 1)}${k.panggilan ? ' · Panggilan: ' + esc(k.panggilan) : ''}</div></div>${stB(k.status)}</div>`).join('') + '</div>' : App.empty('forum', 'Belum ada kasus', 'Catat layanan konseling dengan tombol Kasus baru.'); },
    show(el) { App.get('bk.kasus.daftar', {}, { ttl: 20, onData: d => { this.data = d; this.draw(el); } }); }
  });

  App.route('bk-kasus/:id', {
    title: 'Kasus BK', back: true, nav: 'bk-konseling', perKey: true,
    render(el) { el.innerHTML = '<div class="sec" id="bkc" style="max-width:760px;margin:auto">' + App.skeleton(3, 100) + '</div>'; },
    async show(el, ctx) {
      const id = decodeURIComponent(ctx.args[0]), baru = id.startsWith('baru:'); let k = { idSiswa: baru ? id.slice(5) : '', masalah: '', tindakan: '', tindakLanjut: '', status: 'Baru', layanan: LAYANAN[0], jadwal: '', panggilan: '', riwayat: [], pembinaanWali: [] };
      if (!baru) { const r = await App.api('bk.kasus.get', { id }); if (!r.success) return el.querySelector('#bkc').innerHTML = App.empty('lock', 'Tidak dapat dibuka', r.message); k = r.data; }
      else { const s = ((await App.get('walas.siswa', { rombel: 'SEMUA' }, { ttl: 300 })) || []).find(x => x.id === k.idSiswa); k.nama = s ? s.nama : ''; k.rombel = s ? s.rombel : ''; }
      const kh = k.kehadiran;
      el.querySelector('#bkc').innerHTML = `<div class="row between wrap"><div><h1>${esc(k.nama)}</h1><div class="sm muted">${esc(k.rombel)}${k.nis ? ' · NIS ' + esc(k.nis) : ''}</div></div><span class="badge b-mute">${ic('lock', 's16')} Rahasia BK</span></div>
        ${kh ? `<div class="grid g4 keep mt16">${[['Kehadiran', App.fmtNum(kh.persen) + '%'], ['Alpa', kh.A], ['Terlambat', kh.T], ['Alpa beruntun', kh.alpaBeruntun]].map(a => `<div class="stat"><b class="tnum">${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div>` : ''}
        <form class="card col gap12 mt16" id="kf">${App.field('masalah', 'Permasalahan', { area: true, val: k.masalah, req: true })}${App.field('tindakan', 'Tindakan / layanan yang diberikan', { area: true, val: k.tindakan })}<div class="grid g2 keep">${App.field('layanan', 'Jenis layanan', { select: LAYANAN.map(x => [x, x]), val: k.layanan })}${App.field('status', 'Status', { select: ['Baru', 'Proses', 'Pemantauan', 'Selesai'].map(x => [x, x]), val: k.status })}</div>${App.field('tindakLanjut', 'Tindak lanjut', { area: true, val: k.tindakLanjut })}${App.field('jadwal', 'Jadwal tindak lanjut', { type: 'date', val: k.jadwal })}<div class="err" id="fe"></div><button class="btn pri block">${ic('save')} Simpan kasus</button></form>
        ${k.id ? `<div class="card mt16"><div class="card-h"><h3>Panggilan Orang Tua</h3>${k.panggilan ? `<span class="badge b-acc">${esc(k.panggilan)}</span>` : ''}</div><div class="row wrap"><button class="btn" id="kp-j">${ic('event')} Jadwalkan</button><button class="btn" id="kp-h">Hadir</button><button class="btn" id="kp-t">Tidak hadir</button><button class="btn" id="kp-s">${ic('mail')} Surat panggilan</button></div></div>` : ''}
        ${k.pembinaanWali.length ? `<div class="card mt16"><h3>Catatan Wali Kelas</h3>${k.pembinaanWali.map(x => `<div class="sm mt8"><span class="muted tnum">${App.tgl(x.tanggal, 1)}</span> · ${esc(x.catatan)}</div>`).join('')}</div>` : ''}
        ${k.riwayat.length ? `<div class="card mt16"><h3>Riwayat layanan</h3>${k.riwayat.map(x => `<div class="li" data-go="bk-kasus/${x.id}" style="padding:8px 0"><div class="grow sm">${esc(x.layanan)} · ${App.tgl(x.tanggal, 1)}</div>${stB(x.status)}</div>`).join('')}</div>` : ''}`;
      el.querySelector('#kf').onsubmit = e => { e.preventDefault(); const f = App.formData(e.target); f.idSiswa = k.idSiswa; if (k.id) f.id = k.id; App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('bk.kasus.simpan', f, { invalidate: ['bk.'] }); if (!r.success) return el.querySelector('#fe').textContent = r.message; App.toast(r.message, 'ok'); if (baru) App.go('bk-kasus/' + r.data.id); else this.show(el, ctx); }); };
      const pg = (st, extra) => App.busy(null, async () => { const r = await App.write('bk.panggilan', Object.assign({ id: k.id, status: st }, extra || {}), { invalidate: ['bk.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.toast(r.message, 'ok'); this.show(el, ctx); });
      if (k.id) {
        el.querySelector('#kp-h').onclick = () => pg('Hadir'); el.querySelector('#kp-t').onclick = () => pg('Tidak Hadir');
        el.querySelector('#kp-j').onclick = () => { const m = App.modal(`<form class="col gap12"><h2>Jadwalkan Panggilan</h2><div class="grid g2 keep">${App.field('tanggal', 'Tanggal', { type: 'date', val: App.today(), req: true })}${App.field('jam', 'Jam', { type: 'time', val: '09:00' })}</div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Simpan</button></div></form>`); m.querySelector('form').onsubmit = e => { e.preventDefault(); m.close(); pg('Dijadwalkan', App.formData(e.target)); }; };
        el.querySelector('#kp-s').onclick = () => App.laporan ? App.laporan.buka('SURAT_PANGGILAN', { idSiswa: k.idSiswa }) : App.toast('Modul laporan belum tersedia.', 'bad');
      }
    }
  });

  App.route('bk-analitik', {
    title: 'Analitik Kehadiran', nav: 'bk-analitik',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:960px;margin:auto"><h1>Analitik Kehadiran</h1><div id="ba-b">${App.skeleton(3, 200)}</div></div>`; },
    show(el) { App.get('bk.analitik', {}, { ttl: 120, onData: d => {
      el.querySelector('#ba-b').innerHTML = `<div class="grid g2"><div class="card"><h3>Persentase kehadiran per bulan</h3><div id="ba-l" class="mt16"></div></div><div class="card"><h3>Alpa & terlambat per bulan</h3><div id="ba-b2" class="mt16"></div></div></div><div class="grid g2 mt16"><div class="card"><h3>Kehadiran per kelas (semester)</h3><div id="ba-k" class="mt16"></div></div><div class="card flush"><div style="padding:16px 16px 0"><h3>Alpa terbanyak (semester)</h3></div>${d.teratas.map(s => `<div class="li" style="cursor:default"><div class="grow"><b>${esc(s.nama)}</b><div class="sm muted">${esc(s.kelas)}</div></div><b class="tnum">${s.A}×</b></div>`).join('')}</div></div>`;
      const lb = d.bulan.map(b => App.bulan[+b.bulan.slice(5) - 1].slice(0, 3));
      App.chart.line(el.querySelector('#ba-l'), { labels: lb, series: [{ name: 'Kehadiran %', data: d.bulan.map(b => b.persen) }], min: 0, max: 100, fmt: v => App.fmtNum(v) + '%' });
      App.chart.bar(el.querySelector('#ba-b2'), { labels: lb, series: [{ name: 'Alpa', data: d.bulan.map(b => b.alpa) }, { name: 'Terlambat', data: d.bulan.map(b => b.terlambat) }] });
      App.chart.bar(el.querySelector('#ba-k'), { labels: d.rombel.map(r => r.nama), series: [{ name: 'Kehadiran %', data: d.rombel.map(r => r.persen) }], fmt: v => App.fmtNum(v) + '%' });
    } }); }
  });

  App.rekapRoute('bk-rekap', { title: 'Rekap Kehadiran' });

  App.route('bk-surat', {
    title: 'Surat Panggilan', nav: 'bk-surat',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:560px;margin:auto"><h1>Surat Panggilan Orang Tua</h1><div class="card col gap12"><p class="muted sm">Buat surat panggilan resmi berkop sekolah. Isi catatan konseling tidak dicantumkan.</p><button class="btn pri block" id="bs-b">${ic('mail')} Buat surat panggilan</button></div></div>`;
      el.querySelector('#bs-b').onclick = () => App.laporan ? App.laporan.buka('SURAT_PANGGILAN', {}) : App.toast('Modul laporan belum tersedia.', 'bad'); }
  });
  App.route('bk-laporan', {
    title: 'Laporan BK', nav: 'bk-laporan',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:560px;margin:auto"><h1>Laporan BK</h1><div class="card col gap12"><p class="muted sm">Ringkasan layanan BK berupa angka agregat, tanpa isi catatan rahasia.</p><button class="btn pri block" id="bl-b">${ic('description')} Buat laporan layanan BK</button></div></div>`;
      el.querySelector('#bl-b').onclick = () => App.laporan ? App.laporan.buka('LAPORAN_BK', {}) : App.toast('Modul laporan belum tersedia.', 'bad'); }
  });
})();
