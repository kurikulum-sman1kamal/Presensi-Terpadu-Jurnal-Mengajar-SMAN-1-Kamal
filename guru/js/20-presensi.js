/* Portal Guru — jadwal, presensi siswa per sesi, QR proyektor. Layar Stitch 18, 20–23. */
(function () {
  const { ic, esc } = App;
  const tglNav = (el, ctx, ganti) => { el.querySelector('[data-p]').onclick = () => ganti(-1); el.querySelector('[data-n]').onclick = () => ganti(1); };
  const kartuSesi = s => `<div class="card"><div class="row between"><span class="badge b-mute tnum">JP ${s.jp}${s.jpSelesai > s.jp ? '–' + s.jpSelesai : ''}</span><span class="row gap4">${s.inval ? '<span class="badge b-warn">Inval</span>' : ''}${s.terverifikasi ? '<span class="badge b-ok">Terverifikasi</span>' : s.idJurnal ? '<span class="badge b-warn">Belum verifikasi</span>' : '<span class="badge b-mute">Belum dibuka</span>'}</span></div>
    <h3 class="mt8">${esc(s.mapel)} · ${esc(s.kelas)}</h3><div class="sm muted tnum">${s.jam} – ${s.jamSelesai}${s.ruang ? ' · ' + esc(s.ruang) : ''}</div>
    <div class="row mt16"><button class="btn pri grow" data-buka="${s.idJadwal}" data-jr="${s.idJurnal}">${ic('how_to_reg')} ${s.idJurnal ? (s.terverifikasi ? 'Lihat presensi' : 'Lanjutkan verifikasi') : 'Buka sesi & presensi'}</button></div></div>`;
  async function buka(e, tgl) {
    const b = e.target.closest('[data-buka]'); if (!b) return;
    if (b.dataset.jr) return App.go('presensi/' + b.dataset.jr);
    await App.busy(b, async () => { const r = await App.write('sesi.buka', { idJadwal: b.dataset.buka, tgl }, { invalidate: ['sesi.', 'pres.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.go('presensi/' + r.data.idJurnal); });
  }

  /* ---- Pilih sesi (hari ini) ---- */
  App.route('presensi', {
    title: 'Presensi Siswa', nav: 'presensi',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:720px;margin:auto"><div class="row between"><div><h1>Pilih Sesi</h1><div class="sm muted" id="ps-t"></div></div><button class="btn" data-go="qr">${ic('qr_code_2')} QR Proyektor</button></div><div id="ps-l">${App.skeleton(3, 120)}</div></div>`; el.addEventListener('click', e => buka(e, App.today())); },
    show(el) { el.querySelector('#ps-t').textContent = App.tglHari(App.today());
      App.get('sesi.jadwal', { tgl: App.today() }, { ttl: 15, onData: d => { el.querySelector('#ps-l').innerHTML = d.sesi.length ? '<div class="col">' + d.sesi.map(kartuSesi).join('') + '</div>' : App.empty('event_available', 'Tidak ada sesi mengajar hari ini', d.efektif ? 'Jadwal Anda kosong.' : 'Hari ini bukan hari efektif.'); } }); }
  });

  /* ---- Jadwal mingguan ---- */
  App.route('jadwal', {
    title: 'Jadwal Mengajar', nav: 'jadwal',
    render(el) { this.tgl = App.today(); el.innerHTML = `<div class="sec" style="max-width:720px;margin:auto"><div class="row between"><button class="btn icon" data-p aria-label="Hari sebelumnya">${ic('chevron_left')}</button><div class="center"><h2 id="jd-t"></h2><div class="sm muted" id="jd-s"></div></div><button class="btn icon" data-n aria-label="Hari berikutnya">${ic('chevron_right')}</button></div><div id="jd-l"></div></div>`;
      const gs = d => { const x = new Date(this.tgl + 'T12:00:00'); x.setDate(x.getDate() + d); this.tgl = x.toISOString().slice(0, 10); this.show(el); }; tglNav(el, null, gs); el.addEventListener('click', e => buka(e, this.tgl)); },
    show(el) { const t = this.tgl; el.querySelector('#jd-t').textContent = App.hari[new Date(t + 'T12:00:00').getDay()]; el.querySelector('#jd-s').textContent = App.tgl(t);
      App.get('sesi.jadwal', { tgl: t }, { ttl: 60, onData: d => { el.querySelector('#jd-l').innerHTML = d.sesi.length ? '<div class="col mt16">' + d.sesi.map(kartuSesi).join('') + '</div>' : App.empty('event_available', 'Tidak ada jadwal', 'Tidak ada sesi mengajar pada tanggal ini.'); } }); }
  });

  /* ---- Verifikasi presensi sesi ---- */
  const ST = [['Hadir', 'H', 'ok'], ['Terlambat', 'T', 'warn'], ['Izin', 'I', 'info'], ['Sakit', 'S', 'info'], ['Alpa', 'A', 'bad'], ['Dispensasi', 'D', 'info']];
  App.route('presensi/:sesi', {
    title: 'Verifikasi Presensi', back: true, nav: 'presensi', perKey: true, keep: true,
    render(el, ctx) { this.st = {}; el.innerHTML = `<div class="sec" id="v-r" style="max-width:860px;margin:auto">${App.skeleton(4, 64)}</div>`; },
    show(el, ctx) {
      const id = ctx.args[0], self = this;
      App.get('sesi.detail', { idJurnal: id }, { ttl: 5, onData: d => {
        const st = self.st[id] = self.st[id] || Object.fromEntries(d.siswa.map(s => [s.id, s.final])), ro = d.terverifikasi && !self.edit;
        const cnt = () => ST.map(s => `<div class="stat center"><b class="tnum" style="font-size:20px">${d.siswa.filter(x => st[x.id] === s[0]).length}</b><span>${s[0]}</span></div>`).join('');
        el.querySelector('#v-r').innerHTML = `<div><h1>${esc(d.mapel)} · ${esc(d.kelas)}</h1><div class="sm muted tnum">${App.tglHari(d.tanggal)} · JP ${esc(d.jp)} ${d.terverifikasi ? '· ' + App.badge('Final') : ''}</div></div>
          <div class="card grid g4 keep" id="v-c" style="grid-template-columns:repeat(6,1fr)">${cnt()}</div>
          <div class="row"><input class="inp" id="v-q" placeholder="Cari nama / NIS…" type="search" style="flex:1"><button class="btn sm" id="v-h">Semua Hadir</button></div>
          <div class="card flush" id="v-l">${d.siswa.map(s => `<div class="li" data-id="${s.id}" data-n="${esc(s.nama.toLowerCase())} ${esc(s.nis)}" style="cursor:default;flex-wrap:wrap"><div class="grow" style="min-width:150px"><b>${esc(s.nama)}</b><div class="sm muted tnum">${esc(s.nis)} · mandiri: ${esc(s.mandiri)}${s.jam ? ' ' + App.jam(s.jam) : ''}</div></div><div class="chips" style="flex-wrap:wrap">${ST.map(x => `<button class="chip ${st[s.id] === x[0] ? 'on' : ''}" data-s="${x[0]}" ${ro ? 'disabled' : ''} title="${x[0]}" aria-label="${x[0]}" style="min-width:36px;justify-content:center;padding:0 8px">${x[1]}</button>`).join('')}</div></div>`).join('')}</div>
          ${ro ? `<button class="btn block" id="v-e">Ubah verifikasi</button>` : `<button class="btn pri block" id="v-s">${ic('verified')} Verifikasi & Simpan</button>`}`;
        const L = el.querySelector('#v-l');
        L.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; const li = b.closest('[data-id]'); st[li.dataset.id] = b.dataset.s; li.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); el.querySelector('#v-c').innerHTML = cnt(); };
        el.querySelector('#v-q').oninput = App.debounce(e => { const q = e.target.value.toLowerCase(); L.querySelectorAll('.li').forEach(li => li.classList.toggle('hide', q && li.dataset.n.indexOf(q) < 0)); }, 80);
        el.querySelector('#v-h').onclick = () => { d.siswa.forEach(s => st[s.id] = 'Hadir'); L.querySelectorAll('.li').forEach(li => li.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.s === 'Hadir'))); el.querySelector('#v-c').innerHTML = cnt(); };
        const e1 = el.querySelector('#v-e'); if (e1) e1.onclick = () => { self.edit = true; self.show(el, ctx); };
        const s1 = el.querySelector('#v-s'); if (s1) s1.onclick = () => App.busy(s1, async () => {
          const per = d.siswa.filter(s => st[s.id] !== s.final || d.terverifikasi === false).map(s => ({ idSiswa: s.id, status: st[s.id] }));
          const r = await App.write('sesi.verifikasi', { idJurnal: id, perubahan: d.siswa.map(s => ({ idSiswa: s.id, status: st[s.id] })) }, { invalidate: ['sesi.', 'pres.'] });
          if (!r.success) return App.toast(r.message, 'bad'); self.edit = false; delete self.st[id]; App.toast(r.message, 'ok'); App.go('presensi'); });
      }, onError: r => el.querySelector('#v-r').innerHTML = App.empty('error', 'Gagal memuat sesi', r.message) });
    }
  });

  /* ---- QR proyektor ---- */
  App.route('qr', {
    title: 'QR Absen', back: true, nav: 'presensi', keep: false,
    render(el) { el.innerHTML = '<div class="sec" id="q-b"></div>'; },
    show(el) { this.b && this.b.stop(); this.b = App.qrBoard(el.querySelector('#q-b'), { judul: 'QR Absen Siswa', sub: 'Siswa memindai QR ini dari aplikasi Presensi Siswa' }); },
    hide() { this.b && this.b.stop(); }
  });
})();
