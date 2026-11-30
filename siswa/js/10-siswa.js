/* Portal Siswa — beranda, pindai, hasil, izin-baru, izin, riwayat. Layar Stitch 3–8. */
(function () {
  const { ic, esc, h } = App;
  const statCls = { Hadir: 'ok', Terlambat: 'warn', Izin: 'info', Sakit: 'info', Dispensasi: 'info', Alpa: 'bad', Belum: 'mute' };
  const pill = (st, aktif, ikon, t) => `<div class="center" style="flex:1;padding:8px 4px;border-radius:10px;${aktif ? 'background:var(--acc);color:#fff' : 'color:var(--muted)'}">${ic(ikon, 's16')}<div class="xs" style="font-weight:600">${t}</div></div>`;

  /* ---------- Beranda ---------- */
  App.route('beranda', {
    title: 'Beranda',
    render(el) { el.innerHTML = '<div class="sec" id="b-root">' + App.skeleton(4, 90) + '</div>'; },
    show(el) {
      const draw = d => {
        const u = App.state.user, q = App.queue.list().length, st = d.status;
        const kls = st === 'Terlambat' ? 'Terlambat' : st === 'Hadir' ? 'Tepat Waktu' : '';
        el.querySelector('#b-root').innerHTML = `
        ${q ? `<div class="card acc row between"><div class="row">${ic('cloud_off')}<div><b>${q} antrean tersimpan</b><div class="sm">Tersimpan lokal di perangkat</div></div></div><button class="btn sm pri" id="b-kirim">Kirim</button></div>` : ''}
        <div><div class="sm muted">Selamat ${App.nowWib() < '11:00' ? 'pagi' : App.nowWib() < '15:00' ? 'siang' : App.nowWib() < '18:00' ? 'sore' : 'malam'},</div><h1>Halo, ${esc(u.nama)}</h1>
          <div class="row wrap mt8"><span class="badge b-acc">Kelas ${esc(u.kelas)}</span><span class="badge b-mute tnum">NIS ${esc(u.nis)}</span><span class="badge b-mute">${App.tglHari(d.tanggal)}</span></div></div>
        <div class="card"><div class="card-h"><div class="row">${ic('qr_code_scanner')}<h3>Presensi Masuk</h3></div>${d.sudahAbsen || d.menunggu ? '' : `<span class="badge b-warn">${d.efektif ? 'Belum absen' : 'Libur'}</span>`}</div>
          <div class="row" style="background:var(--subtle);border-radius:12px;padding:4px">${pill(st, !d.sudahAbsen && st !== 'Alpa' && !['Izin', 'Sakit', 'Dispensasi'].includes(st), 'radio_button_checked', 'Belum Hadir')}${pill(st, st === 'Hadir', 'check_circle', 'Tepat Waktu')}${pill(st, st === 'Terlambat', 'schedule', 'Terlambat')}</div>
          <div class="col mt8 sm"><div class="row between"><span class="muted">${ic('schedule', 's16')} Jendela waktu</span><b class="tnum">${d.jendela.mulai} – ${d.jendela.batas} WIB</b></div>
          ${d.sudahAbsen ? `<div class="row between"><span class="muted">Tercatat</span><b class="tnum">${App.jam(d.jamAbsen)} · ${App.badge(st)}</b></div>` : ['Izin', 'Sakit', 'Dispensasi'].includes(st) ? `<div class="row between"><span class="muted">Status hari ini</span>${App.badge(st)}</div>` : `<div class="row between"><span class="muted">Jendela tutup</span><b class="tnum">${d.jendela.tutup}</b></div>`}</div>
          ${d.menunggu ? `<div class="row mt16" style="background:var(--warn-t);border-radius:12px;padding:10px 12px">${ic('hourglass_top')}<div class="sm"><b>Menunggu verifikasi Wali Kelas</b><div class="muted">Absen Anda sudah diterima dan akan dihitung setelah diverifikasi.</div></div></div>` : d.sudahAbsen || !d.efektif || ['Izin', 'Sakit', 'Dispensasi'].includes(st) ? '' : `<button class="btn pri block mt16" data-go="pindai">${ic('qr_code_scanner')} ${d.modeAbsen === 'KIOS' ? 'Buka Kamera & Pindai QR' : 'Pindai Kartu QR Saya'}</button>`}</div>
        ${d.modeAbsen === 'KIOS' ? '' : `<div class="card row between" data-go="kartu" style="cursor:pointer"><div class="row">${ic('badge')}<div><b>Kartu QR Saya</b><div class="sm muted">Kartu identitas untuk absen</div></div></div>${ic('chevron_right')}</div>`}
        <div class="grid g2 keep"><div class="card"><div class="sm muted" style="font-weight:600">Kehadiran Bulan Ini</div><div class="stat mt8"><b class="tnum">${App.fmtNum(d.bulan.persen)}%</b><span>${d.bulan.persen >= 90 ? 'Baik' : d.bulan.persen >= 75 ? 'Cukup' : 'Perlu ditingkatkan'}</span></div><div class="prog mt8"><i style="width:${Math.min(100, d.bulan.persen)}%"></i></div></div>
          <div class="card" data-go="akun" style="cursor:pointer"><div class="sm muted" style="font-weight:600">Status Perangkat</div><h3 class="mt8">Terverifikasi</h3><div class="sm muted">${esc(App.deviceName())}</div><div class="sm mt8" style="color:var(--ok)">${ic('verified_user', 's16')} Aman</div></div></div>
        <div><div class="sm muted" style="font-weight:600;letter-spacing:.04em;text-transform:uppercase;margin-bottom:8px">Aksi Cepat</div><div class="grid g2 keep"><div class="card row" data-go="izin-baru" style="cursor:pointer"><div class="ico" style="width:44px;height:44px;border-radius:12px;background:var(--acc-t);color:var(--acc-ink);display:grid;place-items:center">${ic('edit_calendar')}</div><div><b>Ajukan Izin</b><div class="sm muted">Sakit atau dispensasi</div></div></div><div class="card row" data-go="riwayat" style="cursor:pointer"><div class="ico" style="width:44px;height:44px;border-radius:12px;background:var(--info-t);color:var(--info);display:grid;place-items:center">${ic('history')}</div><div><b>Riwayat Presensi</b><div class="sm muted">Rekap kehadiran</div></div></div></div></div>
        <div><div class="row between" style="margin-bottom:8px"><h2>Jadwal Hari Ini</h2><span class="badge b-mute">${d.jadwal.length} sesi</span></div>${d.jadwal.length ? '<div class="col">' + d.jadwal.map(j => { const now = App.nowWib(), on = now >= j.jam && now <= j.jamSelesai, lewat = now > j.jamSelesai; return `<div class="card" style="${on ? 'border-left:4px solid var(--acc)' : ''}"><div class="row between"><span class="badge b-mute tnum">JP ${j.jp}</span><span class="badge ${on ? 'b-acc' : lewat ? 'b-mute' : 'b-mute'}">${on ? 'Berlangsung' : lewat ? 'Selesai' : 'Akan datang'}</span></div><h3 class="mt8">${esc(j.mapel)}</h3><div class="sm muted tnum">${j.jam} – ${j.jamSelesai}${j.ruang ? ' · ' + esc(j.ruang) : ''}</div><div class="sm ink2">${esc(j.guru)} ${j.inval ? '<span class="badge b-warn">Guru pengganti</span>' : ''}</div></div>`; }).join('') + '</div>' : App.empty('event_available', d.efektif ? 'Tidak ada jadwal hari ini' : 'Hari ini libur', 'Selamat beristirahat.')}</div>`;
        const k = el.querySelector('#b-kirim'); if (k) k.onclick = () => App.queue.flush();
      };
      App.get('pres.beranda', {}, { ttl: 20, onData: draw, onError: r => el.querySelector('#b-root').innerHTML = App.empty('error', 'Gagal memuat', r.message, '<button class="btn pri" onclick="App.refresh()">Coba lagi</button>') });
    }
  });

  /* ---------- Kartu QR Saya (identitas siswa) ---------- */
  App.route('kartu', {
    title: 'Kartu QR Saya', back: true, nav: 'beranda', keep: false,
    render(el) { el.innerHTML = '<div class="sec" id="k-root" style="max-width:420px;margin:auto">' + App.skeleton(3, 120) + '</div>'; },
    show(el) {
      App.get('kartu.saya', {}, { ttl: 300, onData: d => {
        el.querySelector('#k-root').innerHTML = `<div class="card center" id="k-kartu" style="padding:20px;border-top:6px solid var(--acc)"><div class="sm muted" style="font-weight:600;letter-spacing:.04em;text-transform:uppercase">Kartu Pelajar Digital</div>
          <div class="mt16" style="display:grid;place-items:center">${App.qr.svg(d.kode, { size: 260 })}</div>
          <h2 class="mt16">${esc(d.nama)}</h2><div class="row wrap mt8" style="justify-content:center"><span class="badge b-acc">Kelas ${esc(d.kelas)}</span><span class="badge b-mute tnum">NIS ${esc(d.nis)}</span>${d.nisn ? `<span class="badge b-mute tnum">NISN ${esc(d.nisn)}</span>` : ''}</div></div>
          <p class="sm muted center">Kartu ini milik Anda sendiri. Jangan dibagikan atau difoto untuk orang lain. Pindai kartu ini dari menu <b>Pindai</b> saat berada di sekolah.</p>
          <button class="btn pri block" data-go="pindai">${ic('qr_code_scanner')} Pindai Kartu untuk Absen</button>`;
      }, onError: r => el.querySelector('#k-root').innerHTML = App.empty('error', 'Gagal memuat kartu', r.message) });
    }
  });

  /* ---------- Pindai (kartu sendiri + GPS; mode KIOS tetap didukung) ---------- */
  const ambilGps = (sampelN, ms) => new Promise(res => {
    if (!navigator.geolocation) return res({ err: 'Perangkat tidak mendukung GPS.' });
    const out = []; let selesai = false, id;
    const akhir = err => { if (selesai) return; selesai = true; try { navigator.geolocation.clearWatch(id); } catch (e) { } res(out.length ? { sampel: out } : { err: err || 'Lokasi tidak tersedia.' }); };
    id = navigator.geolocation.watchPosition(p => { out.push({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: p.timestamp, alt: p.coords.altitude, speed: p.coords.speed }); if (out.length >= sampelN) akhir(); },
      e => akhir(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi untuk situs ini di pengaturan browser.' : 'Lokasi tidak tersedia. Aktifkan GPS lalu coba lagi.'), { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
    setTimeout(() => akhir(), ms);
  });
  App.route('pindai', {
    title: 'Pindai Kartu QR', back: true, nav: 'pindai', perKey: false,
    render(el) {
      const mode = (App.state.boot && App.state.boot.pres && App.state.boot.pres.modeAbsen) || 'KARTU';
      this.mode = mode; this.kios = '';
      el.innerHTML = `<div class="sec" style="max-width:520px;margin:auto"><div class="card flush" style="position:relative;background:#000;aspect-ratio:1/1"><video id="p-v" muted playsinline style="width:100%;height:100%;object-fit:cover"></video><div style="position:absolute;inset:18%;border:3px solid #fff;border-radius:20px;pointer-events:none"></div><div id="p-msg" class="center" style="position:absolute;left:0;right:0;bottom:12px;color:#fff;font-weight:600"></div></div>
      <div class="card row" id="p-gps" style="${mode === 'KIOS' ? 'display:none' : ''}">${ic('my_location')}<div class="sm"><b id="p-gps-t">Lokasi diperlukan</b><div class="muted" id="p-gps-s">Izinkan akses lokasi saat diminta. Absen hanya sah di area sekolah.</div></div></div>
      <p class="sm muted center" id="p-help"></p>
      <div class="card" id="p-man" style="${mode === 'KARTU' ? 'display:none' : ''}"><div class="fld"><label for="p-kode">Kode kios 6 digit (bila kamera sulit)</label><div class="row"><input id="p-kode" class="inp tnum" inputmode="numeric" maxlength="40" placeholder="mis. 417415"><button class="btn pri" id="p-kirim">Kirim</button></div></div></div></div>`;
      el.querySelector('#p-help').textContent = mode === 'KARTU' ? 'Arahkan kamera ke kartu QR milik Anda sendiri (menu Kartu QR Saya, atau kartu cetak).' : mode === 'KARTU+KIOS' ? 'Langkah 1: pindai QR di layar sekolah. Langkah 2: pindai kartu QR milik Anda.' : 'Arahkan kamera ke QR yang ditampilkan guru/proyektor di sekolah.';
      el.querySelector('#p-kirim').onclick = () => { const v = el.querySelector('#p-kode').value.trim(); if (mode === 'KIOS') this.kirim(el, { kode: v, metode: 'manual' }); else if (v) { this.kios = v; this.langkah(el); } };
    },
    langkah(el) { el.querySelector('#p-help').textContent = this.mode === 'KARTU+KIOS' && !this.kios ? 'Langkah 1: pindai QR di layar sekolah.' : this.mode === 'KARTU+KIOS' ? '✓ QR sekolah terbaca. Langkah 2: pindai kartu QR milik Anda.' : 'Arahkan kamera ke kartu QR milik Anda sendiri.'; },
    async show(el) {
      this.scanner && this.scanner.stop(); this.geo = null; const v = el.querySelector('#p-v'), msg = el.querySelector('#p-msg'); msg.textContent = 'Menyalakan kamera…'; this.langkah(el);
      this.scanner = await App.qr.scan(v, kode => this.terbaca(el, kode), () => { msg.textContent = 'Kamera tidak tersedia.'; });
      if (this.scanner) msg.textContent = '';
      if (this.mode !== 'KIOS') this.siapGps(el);
    },
    siapGps(el) {   // mulai ambil lokasi segera, supaya siap saat kartu terbaca
      const t = el.querySelector('#p-gps-t'), s = el.querySelector('#p-gps-s'); t.textContent = 'Mencari lokasi…';
      this.gpsP = ambilGps(4, 6000).then(g => { this.geo = g; if (g.err) { t.textContent = 'Lokasi belum tersedia'; s.textContent = g.err; } else { const a = Math.round(g.sampel[g.sampel.length - 1].acc || 0); t.textContent = 'Lokasi siap'; s.textContent = 'Akurasi ±' + a + ' m'; } return g; });
    },
    terbaca(el, kode) {
      if (this.busy) return;
      if (this.mode === 'KIOS') return this.kirim(el, { kode, metode: 'qr' });
      if (/^PTJK1\./.test(kode)) return this.kirim(el, { kode, metode: 'kartu', kodeKios: this.kios });
      if (this.mode === 'KARTU+KIOS' && !this.kios) { this.kios = kode; this.langkah(el); return App.toast('QR sekolah terbaca. Sekarang pindai kartu Anda.', 'ok'); }
      App.toast('Ini bukan kartu QR siswa.', 'bad');
    },
    hide() { this.scanner && this.scanner.stop(); },
    async kirim(el, p) {
      if (this.busy || !p.kode) return; this.busy = true; const msg = el.querySelector('#p-msg'); msg.textContent = 'Memeriksa…';
      let extra = {};
      if (this.mode !== 'KIOS') {
        if (!this.geo || this.geo.err) { msg.textContent = 'Mengambil lokasi…'; this.geo = await (this.gpsP = ambilGps(4, 6000)); }
        if (this.geo.err) { this.busy = false; msg.textContent = ''; return App.go(`hasil?ok=0&m=${encodeURIComponent(this.geo.err)}&c=GPS`); }
        const last = this.geo.sampel[this.geo.sampel.length - 1];
        extra = { sampel: this.geo.sampel.map(x => ({ lat: x.lat, lng: x.lng, acc: x.acc, ts: x.ts })), alt: last.alt, speed: last.speed, tz: new Date().getTimezoneOffset(), kodeKios: p.kodeKios || '' };
      } else if (App.state.config.GEOFENCE_AKTIF === 'YA' && this.geo) extra = this.geo;
      const aksi = this.mode === 'KIOS' ? 'pres.absen' : 'pres.pindaiKartu';
      const r = await App.write(aksi, Object.assign({ kode: p.kode, metode: p.metode, deviceId: App.deviceId() }, extra), { invalidate: ['pres.', 'inbox', 'kartu.'] });
      this.busy = false; this.geo = null; if (this.mode !== 'KIOS') this.siapGps(el);
      if (r.success) { this.scanner && this.scanner.stop(); App.go(`hasil?ok=1&st=${encodeURIComponent(r.data.status)}&jam=${r.data.jam}&m=${encodeURIComponent(r.message || '')}`); }
      else { msg.textContent = ''; if (r.code === 'KODE') { this.kios = ''; this.langkah(el); App.toast(r.message, 'bad'); } else App.go(`hasil?ok=0&m=${encodeURIComponent(r.message)}&c=${r.code || ''}`); }
    }
  });

  /* ---------- Hasil ---------- */
  App.route('hasil', {
    title: 'Hasil Absen', nav: 'beranda', keep: false,
    render(el, ctx) {
      const ok = ctx.q.ok === '1', st = ctx.q.st || '';
      el.innerHTML = `<div class="sec center" style="max-width:420px;margin:24px auto"><div style="margin:auto;width:96px;height:96px;border-radius:50%;display:grid;place-items:center;background:${ok ? (st === 'Terlambat' || st === 'Menunggu' ? 'var(--warn-t)' : 'var(--ok-t)') : 'var(--bad-t)'};color:${ok ? (st === 'Terlambat' || st === 'Menunggu' ? 'var(--ink)' : 'var(--ok)') : 'var(--bad)'}">${ic(ok ? (st === 'Menunggu' ? 'hourglass_top' : st === 'Terlambat' ? 'schedule' : 'check_circle') : 'cancel', 's32')}</div>
      <h1>${ok ? (st === 'Menunggu' ? 'Menunggu Verifikasi' : st === 'Terlambat' ? 'Absen Tercatat Terlambat' : 'Absen Berhasil') : 'Absen Gagal'}</h1><p class="muted">${esc(ctx.q.m || '')}</p>
      ${ok ? `<div class="card"><div class="row between"><span class="muted">Waktu</span><b class="tnum">${esc(ctx.q.jam)} WIB</b></div><div class="row between mt8"><span class="muted">Status</span>${App.badge(st)}</div></div>` : ''}
      ${!ok && ctx.q.c === 'DEVICE_NEW' ? '<p class="sm muted">Minta Wali Kelas menyetujui perangkat ini.</p>' : ''}${!ok && ctx.q.c === 'GEO' ? '<p class="sm muted">Absen hanya dapat dilakukan di area sekolah. Bila Anda sudah di sekolah, pindah ke tempat terbuka lalu coba lagi.</p>' : ''}${!ok && ctx.q.c === 'KARTU_TIDAK_VALID' ? '<p class="sm muted">Kartu lama diganti saat kartu hilang. Buka menu Kartu QR Saya untuk kartu terbaru.</p>' : ''}${!ok && ctx.q.c === 'GPS' ? '<p class="sm muted">Tidak bisa absen tanpa lokasi. Bila HP bermasalah, minta Wali Kelas mencatat kehadiran Anda.</p>' : ''}
      <div class="col"><button class="btn pri block" data-go="beranda">Kembali ke Beranda</button>${ok ? '' : '<button class="btn block" data-go="pindai">Coba lagi</button>'}</div></div>`;
    }
  });

  /* ---------- Izin baru ---------- */
  function kompres(file, maks) {
    return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72)); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
  }
  App.route('izin-baru', {
    title: 'Ajukan Izin / Sakit', back: true, nav: 'izin', keep: false,
    render(el) {
      const t = App.today();
      el.innerHTML = `<form class="sec" id="zf" style="max-width:560px;margin:auto"><div class="card col gap12"><div class="fld"><label>Jenis pengajuan</label><div class="seg" id="z-jenis">${['Sakit', 'Izin', 'Dispensasi'].map((j, i) => `<button type="button" data-j="${j}" class="${i ? '' : 'on'}">${j}</button>`).join('')}</div></div>
      <div class="grid g2 keep">${App.field('tglMulai', 'Tanggal mulai', { type: 'date', val: t, req: true })}${App.field('tglSelesai', 'Sampai tanggal', { type: 'date', val: t, req: true })}</div>
      ${App.field('alasan', 'Alasan', { area: true, ph: 'Tuliskan alasan singkat…', req: true })}
      <div class="fld"><label>Lampiran (opsional)</label><input type="file" accept="image/*" id="z-file" class="inp"><span class="sm muted" id="z-fn">Foto surat dokter / keterangan, otomatis dikecilkan.</span></div><div class="err" id="z-err"></div>
      <button class="btn pri block" type="submit">Kirim Pengajuan</button></div></form>`;
      let jenis = 'Sakit', data = null; const seg = el.querySelector('#z-jenis');
      seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; jenis = b.dataset.j; seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
      el.querySelector('#z-file').onchange = async e => { const f = e.target.files[0]; if (!f) { data = null; return; } try { data = { data: await kompres(f, 1280), type: 'image/jpeg' }; el.querySelector('#z-fn').textContent = f.name + ' ✓'; } catch (x) { App.toast('Gambar tidak dapat dibaca.', 'bad'); } };
      el.querySelector('#zf').onsubmit = async e => {
        e.preventDefault(); const f = App.formData(e.target); el.querySelector('#z-err').textContent = '';
        await App.busy(e.target.querySelector('button[type=submit]'), async () => { const r = await App.write('izin.siswa.ajukan', { jenis, tglMulai: f.tglMulai, tglSelesai: f.tglSelesai, alasan: f.alasan, berkas: data }, { invalidate: ['izin.', 'pres.'] }); if (!r.success) return el.querySelector('#z-err').textContent = r.message; App.toast(r.message, 'ok'); App.go('izin'); });
      };
    }
  });

  /* ---------- Status izin ---------- */
  App.route('izin', {
    title: 'Izin & Sakit', nav: 'izin',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:640px;margin:auto"><div class="row between"><h1>Pengajuan Saya</h1><button class="btn pri sm" data-go="izin-baru">${ic('add', 's16')} Ajukan</button></div><div id="iz-l">${App.skeleton(3)}</div></div>`; },
    show(el) {
      App.get('izin.siswa.saya', {}, { ttl: 30, onData: d => { el.querySelector('#iz-l').innerHTML = d.length ? '<div class="col">' + d.map(z => `<div class="card"><div class="row between"><b>${esc(z.jenis)}</b>${App.badge(z.status)}</div><div class="sm muted tnum mt8">${App.tgl(z.mulai, 1)}${z.selesai !== z.mulai ? ' – ' + App.tgl(z.selesai, 1) : ''}</div><p class="sm ink2 mt8">${esc(z.alasan)}</p>${z.catatan ? `<div class="sm mt8" style="background:var(--subtle);padding:8px 12px;border-radius:10px"><b>Catatan Wali Kelas:</b> ${esc(z.catatan)}</div>` : ''}</div>`).join('') + '</div>' : App.empty('event_busy', 'Belum ada pengajuan', 'Ajukan izin atau sakit dari tombol di atas.'); } });
    }
  });

  /* ---------- Riwayat ---------- */
  App.route('riwayat', {
    title: 'Riwayat Presensi', nav: 'riwayat',
    render(el) { this.bln = App.today().slice(0, 7); el.innerHTML = `<div class="sec" style="max-width:640px;margin:auto"><div class="row between"><button class="btn icon" id="r-p" aria-label="Bulan sebelumnya">${ic('chevron_left')}</button><h2 id="r-t"></h2><button class="btn icon" id="r-n" aria-label="Bulan berikutnya">${ic('chevron_right')}</button></div><div id="r-b">${App.skeleton(4, 70)}</div></div>`;
      const mv = d => { const [y, m] = this.bln.split('-').map(Number), n = new Date(y, m - 1 + d, 1); this.bln = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0'); this.show(el); };
      el.querySelector('#r-p').onclick = () => mv(-1); el.querySelector('#r-n').onclick = () => mv(1); },
    show(el) {
      const [y, m] = this.bln.split('-').map(Number); el.querySelector('#r-t').textContent = App.bulan[m - 1] + ' ' + y;
      App.get('pres.riwayat', { bulan: this.bln }, { ttl: 60, onData: d => {
        const r = d.rin, n = d.hariEfektif;
        el.querySelector('#r-b').innerHTML = `<div class="col"><div class="card"><div class="row between"><div class="stat"><b class="tnum">${App.fmtNum(d.persen)}%</b><span>Kehadiran · ${n} hari efektif</span></div>${App.badge(d.persen >= 90 ? 'Hadir' : d.persen >= 75 ? 'Terlambat' : 'Alpa').replace(/>[^<]+</, '>' + (d.persen >= 90 ? 'Baik' : d.persen >= 75 ? 'Cukup' : 'Rendah') + '<')}</div><div class="grid g4 keep mt16">${['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Dispensasi', 'Alpa'].map(k => `<div class="stat"><b class="tnum" style="font-size:20px">${r[k]}</b><span>${k}</span></div>`).join('')}</div></div>
        <div class="card flush">${d.harian.length ? d.harian.map(x => `<div class="li" style="cursor:default"><div class="grow"><b>${App.tglHari(x.tgl)}</b><div class="sm muted tnum">${x.jam ? 'Masuk ' + App.jam(x.jam) : '–'}</div></div>${App.badge(x.status)}</div>`).join('') : App.empty('event_busy', 'Belum ada hari efektif', 'Data akan muncul setelah hari belajar berjalan.')}</div></div>`; } });
    }
  });
})();
