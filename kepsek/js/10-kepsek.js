/* Portal Kepala Sekolah — ringkasan, tren, radar kelas, capaian akademik, mutu pembelajaran, arahan. */
(function () {
  const { ic, esc } = App;
  const stat = (a, b, s) => `<div class="stat"><b class="tnum">${b}</b><span>${a}</span>${s ? `<div class="sm muted">${s}</div>` : ''}</div>`;
  App.route('ringkasan', {
    title: 'Ringkasan', nav: 'ringkasan',
    render(el) { el.innerHTML = '<div class="sec" id="rg" style="max-width:1040px;margin:auto">' + App.skeleton(4, 100) + '</div>'; },
    show(el) { App.get('kepsek.ringkasan', {}, { ttl: 60, onData: d => {
      const s = d.siswaHari, b = d.siswaBulan, low = d.rombel.filter(r => r.persen < 90).slice(0, 4);
      el.querySelector('#rg').innerHTML = `<div><div class="sm muted">${App.tglHari(d.tanggal)}</div><h1>Ringkasan Sekolah</h1></div>
        <div class="grid g4 keep">${stat('Kehadiran siswa hari ini', App.fmtNum(s.persen) + '%', `Alpa ${s.A}`)}${stat('Kehadiran bulan ini', App.fmtNum(b.persen) + '%')}${stat('Guru hadir', d.guru.hadir + '/' + d.guru.aktif)}${stat('Jurnal final bulan ini', App.fmtNum(d.jurnal.persenFinal) + '%', d.jurnal.divalidasi + ' divalidasi')}</div>
        <div class="grid g2"><div class="card"><div class="card-h"><h3>Kehadiran per kelas (bulan ini)</h3></div><div id="rg-c"></div></div>
        <div class="col"><div class="card" data-go="arahan" style="cursor:pointer"><div class="card-h"><div class="row">${ic('campaign')}<h3>Arahan aktif</h3></div><span class="badge ${d.arahan.terlambat ? 'b-bad' : 'b-acc'}">${d.arahan.aktif}</span></div><div class="sm muted">${d.arahan.terlambat} melewati tenggat</div></div>
        <div class="card" data-go="akademik" style="cursor:pointer"><div class="card-h"><div class="row">${ic('school')}<h3>Rata-rata nilai</h3></div></div><div class="stat"><b class="tnum">${App.fmtNum(d.nilai.rata)}</b><span>KKM ${d.nilai.kkm}</span></div></div>
        <div class="card"><h3>Perlu perhatian</h3>${low.length ? low.map(r => `<div class="row between sm" style="padding:6px 0"><span>${esc(r.nama)}</span><b class="tnum" style="color:var(--bad)">${App.fmtNum(r.persen)}%</b></div>`).join('') : '<p class="muted sm mt8">Semua kelas ≥ 90%.</p>'}</div></div></div>`;
      App.chart.bar(el.querySelector('#rg-c'), { labels: d.rombel.map(r => r.nama), series: [{ name: 'Kehadiran %', data: d.rombel.map(r => r.persen) }], fmt: v => App.fmtNum(v) + '%' });
    } }); }
  });
  App.route('tren', {
    title: 'Tren Kehadiran', nav: 'tren',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:960px;margin:auto"><h1>Tren Kehadiran</h1><div id="tr-b">${App.skeleton(3, 200)}</div></div>`; },
    show(el) { App.get('bk.analitik', {}, { ttl: 120, onData: d => { const lb = d.bulan.map(b => App.bulan[+b.bulan.slice(5) - 1].slice(0, 3));
      el.querySelector('#tr-b').innerHTML = `<div class="grid g2"><div class="card"><h3>Persentase kehadiran</h3><div id="tr-l" class="mt16"></div></div><div class="card"><h3>Alpa & terlambat</h3><div id="tr-a" class="mt16"></div></div></div>`;
      App.chart.line(el.querySelector('#tr-l'), { labels: lb, series: [{ name: 'Kehadiran %', data: d.bulan.map(b => b.persen) }], min: 0, max: 100, fmt: v => App.fmtNum(v) + '%' });
      App.chart.bar(el.querySelector('#tr-a'), { labels: lb, series: [{ name: 'Alpa', data: d.bulan.map(b => b.alpa) }, { name: 'Terlambat', data: d.bulan.map(b => b.terlambat) }] }); } }); }
  });
  App.route('radar', {
    title: 'Radar Kelas', nav: 'radar',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:960px;margin:auto"><h1>Radar Kelas</h1><p class="sm muted">Kehadiran semester per kelas, diurutkan dari yang terendah.</p><div id="rd-b">${App.skeleton(4, 64)}</div></div>`; },
    show(el) { App.get('rekap.kehadiran', { rombel: 'SEMUA', periode: 'semester', tgl: App.today() }, { ttl: 120, onData: d => {
      const r = d.rombel.slice().sort((a, b) => a.persen - b.persen);
      el.querySelector('#rd-b').innerHTML = '<div class="card flush">' + r.map(x => `<div class="li" style="cursor:default"><div class="grow"><b>${esc(x.nama)}</b><div class="sm muted tnum">H ${x.H} · T ${x.T} · I ${x.I} · S ${x.S} · A ${x.A}</div></div><div style="width:120px;background:var(--subtle);border-radius:8px;height:8px"><div style="width:${x.persen}%;height:8px;border-radius:8px;background:${x.persen < 85 ? 'var(--bad)' : x.persen < 92 ? 'var(--warn)' : 'var(--ok)'}"></div></div><b class="tnum" style="width:56px;text-align:right">${App.fmtNum(x.persen)}%</b></div>`).join('') + '</div>'; } }); }
  });
  App.route('akademik', {
    title: 'Capaian Akademik', nav: 'akademik',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:1000px;margin:auto"><h1>Capaian Akademik</h1><div id="ak-b">${App.skeleton(4, 60)}</div></div>`; },
    show(el) { App.get('nilai.pantau', {}, { ttl: 120, onData: d => { el.querySelector('#ak-b').innerHTML = `<div class="sm muted">Semester ${esc(d.sm)} ${esc(d.ta)} · KKM ${d.kkm}</div><div class="card flush mt8">${App.table([{ k: 'kelas', t: 'Kelas' }, { k: 'mapel', t: 'Mapel', fmt: (v, r) => `<b>${esc(v)}</b><div class="sm muted">${esc(r.guru || '')}</div>` }, { k: 'rata', t: 'Rata-rata', r: 1, fmt: v => `<b style="${v !== null && v < d.kkm ? 'color:var(--bad)' : ''}">${App.fmtNum(v)}</b>` }, { k: 'tuntas', t: 'Tuntas', r: 1, fmt: (v, r) => v + '/' + r.terisi }, { k: 'belum', t: 'Belum', r: 1 }], d.item.slice().sort((a, b) => (a.rata == null) - (b.rata == null) || a.rata - b.rata), { dense: 1 })}</div>`; } }); }
  });
  App.route('mutu', {
    title: 'Mutu Pembelajaran', nav: 'mutu',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:960px;margin:auto"><h1>Mutu Pembelajaran</h1><p class="sm muted">Kepatuhan guru mengisi jurnal dan kehadiran bulan berjalan.</p><div id="mt-b">${App.skeleton(4, 60)}</div></div>`; },
    show(el) { App.get('waka.kepatuhan', {}, { ttl: 120, onData: d => { el.querySelector('#mt-b').innerHTML = `<div class="card flush">${App.table([{ k: 'nama', t: 'Guru', fmt: v => `<b>${esc(v)}</b>` }, { k: 'persenJurnal', t: 'Jurnal final', r: 1, fmt: v => App.fmtNum(v) + '%' }, { k: 'validasi', t: 'Tervalidasi', r: 1 }, { k: 'persenHadir', t: 'Hadir', r: 1, fmt: v => App.fmtNum(v) + '%' }, { k: 'terlambat', t: 'Terlambat', r: 1 }], d.guru, { dense: 1 })}</div>`; } }); }
  });
  App.arahanRoutes('kepsek');
})();
App.laporan.halaman();
