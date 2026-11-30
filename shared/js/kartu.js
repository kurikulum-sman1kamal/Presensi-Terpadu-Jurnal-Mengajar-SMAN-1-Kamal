/* kartu.js — halaman staf untuk absen kartu QR: kartu-log (verifikasi & risiko), kartu-cetak (cetak massal), lokasi (titik & radius sekolah).
   Dipakai portal Guru (Wali Kelas) dan Waka/Admin. Rute dipasang di semua portal; hanya tampil bila ada item navigasinya. */
(function () {
  const { ic, esc } = App;
  const TANDA = {
    koordinat_statis: 'Koordinat tidak bergoyang sama sekali (GPS asli selalu berubah beberapa meter)',
    akurasi_bulat: 'Akurasi GPS bulat dan tetap',
    waktu_gps_selisih: 'Cap waktu GPS jauh dari jam server',
    tepat_di_titik_pusat: 'Posisi tepat di titik pusat sekolah',
    data_pelengkap_kosong: 'Ketinggian dan kecepatan kosong',
    zona_waktu_beda: 'Zona waktu perangkat bukan WIB',
    koordinat_sama_hari_lain: 'Koordinat sama persis dengan absen hari lain',
    koordinat_sama_siswa_lain: 'Koordinat sama persis dengan siswa lain',
    sampel_sedikit: 'Bacaan GPS terlalu sedikit',
    tanpa_gps: 'Tanpa data GPS'
  };
  const hasilCls = { Menunggu: 'b-warn', Ditandai: 'b-info', Ditolak: 'b-bad', Disetujui: 'b-ok', Diterima: 'b-ok' };
  const kodeTeks = { KARTU_ORANG_LAIN: 'Memindai kartu orang lain', KARTU_TIDAK_VALID: 'Kartu tidak valid/lama', GEO: 'Di luar area sekolah', GPS_AKURASI: 'Akurasi GPS buruk' };

  /* ---------- Verifikasi & absen mencurigakan ---------- */
  App.route('kartu-log', {
    title: 'Absen Kartu & Risiko', nav: 'kartu-log', back: false,
    render(el) {
      this.f = 'Menunggu';
      el.innerHTML = `<div class="sec" style="max-width:980px;margin:auto"><div class="row between wrap"><div><h1>Absen Kartu & Risiko</h1><div class="sm muted">Verifikasi absen berisiko tinggi dan pantau percobaan yang ditolak.</div></div><button class="btn sm" id="kl-r">${ic('refresh', 's16')} Muat ulang</button></div>
      <div class="row wrap mt16" id="kl-c">${['Menunggu', 'Ditandai', 'Ditolak', 'Disetujui'].map(x => `<button class="chip ${x === 'Menunggu' ? 'on' : ''}" data-f="${x}">${x}</button>`).join('')}</div><div id="kl-b" class="mt16">${App.skeleton(4, 80)}</div></div>`;
      el.querySelector('#kl-c').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; this.f = b.dataset.f; el.querySelectorAll('#kl-c .chip').forEach(x => x.classList.toggle('on', x === b)); this.show(el); };
      el.querySelector('#kl-r').onclick = () => { App.invalidate('kartu.'); this.show(el); };
    },
    show(el) {
      App.get('kartu.log', { hasil: this.f }, { ttl: 15, onData: d => {
        App.setCount && App.setCount('kartu-log', d.menunggu);
        const l = d.item;
        el.querySelector('#kl-b').innerHTML = l.length ? '<div class="col">' + l.map(x => `<div class="card" data-id="${x.id}"><div class="row between wrap"><div><b>${esc(x.nama)}</b><div class="sm muted tnum">${esc(x.nis)} · ${esc(x.kelas)} · ${App.tgl ? App.tgl(x.tanggal, 1) : esc(x.tanggal)} ${esc(x.waktu)}</div></div><div class="row"><span class="badge ${hasilCls[x.hasil] || 'b-mute'}">${esc(x.hasil)}</span>${x.skor !== '' && x.skor != null ? `<span class="badge b-mute tnum">Skor ${esc(x.skor)}</span>` : ''}</div></div>
          ${x.kode ? `<div class="sm mt8">${esc(kodeTeks[x.kode] || x.kode)}${x.catatan ? ' — ' + esc(x.catatan) : ''}</div>` : ''}
          ${x.tanda.length ? `<ul class="sm ink2 mt8" style="margin:0;padding-left:18px">${x.tanda.map(t => `<li>${esc(TANDA[t] || t)}</li>`).join('')}</ul>` : ''}
          ${x.jarak !== '' && x.jarak != null ? `<div class="sm muted mt8 tnum">Jarak ${esc(x.jarak)} m · akurasi ±${Math.round(+x.akurasi || 0)} m</div>` : ''}
          ${x.hasil === 'Menunggu' ? `<div class="row mt16" style="justify-content:flex-end"><button class="btn bad sm" data-act="Tolak">Tolak</button><button class="btn pri sm" data-act="Setuju">Setujui hadir</button></div>` : ''}</div>`).join('') + '</div>'
          : App.empty('verified_user', 'Tidak ada data', this.f === 'Menunggu' ? 'Tidak ada absen yang menunggu verifikasi.' : 'Belum ada catatan pada 14 hari terakhir.');
        el.querySelectorAll('[data-act]').forEach(b => b.onclick = () => this.putus(el, b.closest('[data-id]').dataset.id, b.dataset.act, b));
      }, onError: r => el.querySelector('#kl-b').innerHTML = App.empty('error', 'Gagal memuat', r.message) });
    },
    putus(el, id, aksi, btn) {
      const m = App.modal(`<h2>${aksi === 'Setuju' ? 'Setujui kehadiran' : 'Tolak absen'}</h2><div class="fld mt8"><label for="kp-c">Catatan${aksi === 'Tolak' ? ' (wajib)' : ' (opsional)'}</label><textarea class="inp" id="kp-c" rows="3"></textarea></div><div class="err" id="kp-e"></div><div class="row mt16" style="justify-content:flex-end"><button class="btn" data-close="0">Batal</button><button class="btn ${aksi === 'Tolak' ? 'bad' : 'pri'}" id="kp-ok">${aksi === 'Tolak' ? 'Tolak' : 'Setujui'}</button></div>`);
      m.querySelector('#kp-ok').onclick = async e => {
        const cat = m.querySelector('#kp-c').value.trim(); if (aksi === 'Tolak' && !cat) return m.querySelector('#kp-e').textContent = 'Alasan penolakan wajib diisi.';
        await App.busy(e.target, async () => { const r = await App.write('kartu.putuskan', { id, keputusan: aksi, catatan: cat }, { invalidate: ['kartu.', 'pres.', 'rekap.', 'waka.'] }); if (!r.success) return m.querySelector('#kp-e').textContent = r.message; m.close(); App.toast(aksi === 'Setuju' ? 'Kehadiran disetujui.' : 'Absen ditolak.', 'ok'); this.show(el); });
      };
    }
  });

  /* ---------- Cetak kartu massal ---------- */
  const css = `.kp-sheet{display:grid;grid-template-columns:repeat(2,85.6mm);gap:6mm;justify-content:center}
  .kp-card{width:85.6mm;height:54mm;border:.3mm solid #94A3B8;border-radius:3mm;padding:3.5mm;box-sizing:border-box;display:flex;gap:3mm;background:#fff;color:#0F172A;break-inside:avoid;page-break-inside:avoid;position:relative;overflow:hidden}
  .kp-card:before{content:"";position:absolute;left:0;top:0;bottom:0;width:2.2mm;background:#C2410C}
  .kp-qr{flex:0 0 36mm;display:grid;place-items:center;padding-left:2mm}.kp-qr svg{width:36mm;height:36mm}
  .kp-i{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between}
  .kp-h{font:600 7pt/1.2 Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#475569}.kp-n{font:600 10.5pt/1.2 Poppins,Inter,sans-serif;word-break:break-word}.kp-m{font:400 7.5pt/1.4 Inter,sans-serif;color:#334155}.kp-f{font:400 6pt/1.3 Inter,sans-serif;color:#64748B}
  @media print{body *{visibility:hidden}#kp-sheet,#kp-sheet *{visibility:visible}#kp-sheet{position:absolute;left:0;top:0;width:100%}@page{size:A4;margin:8mm}}`;
  App.route('kartu-cetak', {
    title: 'Cetak Kartu Siswa', nav: 'kartu-cetak',
    render(el) {
      if (!document.getElementById('kp-css')) document.head.append(App.h('style', { id: 'kp-css' }, css));
      el.innerHTML = `<div class="sec" style="max-width:1000px;margin:auto"><div class="row between wrap"><div><h1>Cetak Kartu Siswa</h1><div class="sm muted">Kartu QR pribadi berukuran kartu (85,6 × 54 mm), 10 kartu per lembar A4.</div></div><div class="row"><select class="inp" id="kc-r" style="max-width:200px"><option value="">Semua cakupan saya</option></select><button class="btn pri" id="kc-p">${ic('print', 's16')} Cetak</button></div></div>
      <div class="card mt16 sm">${ic('info', 's16')} Cetak di kertas tebal (mis. 230 gsm), lalu potong dan laminasi. Siswa yang kehilangan kartu: buka <b>Terbitkan ulang</b>; kartu lama otomatis tidak berlaku.</div>
      <div id="kc-b" class="mt16">${App.skeleton(3, 120)}</div></div>`;
      this.r = '';
      App.get('ref.rombel', {}, { ttl: 300, onData: l => { const sel = el.querySelector('#kc-r'); if (sel && sel.options.length === 1) l.forEach(x => sel.add(new Option(x.nama, x.id))); } });
      el.querySelector('#kc-r').onchange = e => { this.r = e.target.value; this.show(el); };
      el.querySelector('#kc-p').onclick = () => window.print();
    },
    show(el) {
      App.get('kartu.massal', { idRombel: this.r }, { ttl: 60, onData: d => {
        el.querySelector('#kc-b').innerHTML = d.kartu.length ? `<div class="sm muted">${d.kartu.length} kartu</div><div id="kp-sheet" class="kp-sheet mt8">${d.kartu.map(k => `<div class="kp-card"><div class="kp-qr">${App.qr.svg(k.kode, { size: 136 })}</div><div class="kp-i"><div><div class="kp-h">Kartu Pelajar Digital</div><div class="kp-m">${esc(d.sekolah || 'SMA Negeri 1 Kamal')}</div></div><div><div class="kp-n">${esc(k.nama)}</div><div class="kp-m">Kelas ${esc(k.kelas)}<br>NIS ${esc(k.nis)}${k.nisn ? ' · NISN ' + esc(k.nisn) : ''}</div></div><div class="kp-f">Kartu pribadi. Jangan dipinjamkan atau difoto untuk orang lain. TA ${esc(d.tahun || '')}</div></div></div>`).join('')}</div>
          <div class="card mt16 noprint"><h3>Terbitkan ulang kartu</h3><div class="row mt8"><select class="inp" id="kc-s">${d.kartu.map(k => `<option value="${k.id}">${esc(k.nama)} (${esc(k.nis)})</option>`).join('')}</select><button class="btn bad" id="kc-t">Terbitkan ulang</button></div></div>` : App.empty('badge', 'Tidak ada siswa', 'Tidak ada siswa aktif pada cakupan ini.');
        const t = el.querySelector('#kc-t'); if (t) t.onclick = async () => {
          const id = el.querySelector('#kc-s').value, nm = el.querySelector('#kc-s').selectedOptions[0].textContent;
          if (!(await App.confirm('Terbitkan ulang kartu?', 'Kartu lama ' + nm + ' tidak akan berlaku lagi. Lanjutkan?', { bahaya: true, ya: 'Terbitkan ulang' }))) return;
          await App.busy(t, async () => { const r = await App.write('kartu.terbitUlang', { idSiswa: id }, { invalidate: ['kartu.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); if (r.success) this.show(el); });
        };
      }, onError: r => el.querySelector('#kc-b').innerHTML = App.empty('error', 'Gagal memuat', r.message) });
    }
  });

  /* ---------- Lokasi & radius sekolah (Waka/Admin) ---------- */
  App.route('lokasi', {
    title: 'Lokasi & Metode Absen', nav: 'lokasi',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:720px;margin:auto"><h1>Lokasi & Metode Absen</h1><div id="lk-b">${App.skeleton(3, 80)}</div></div>`; },
    show(el) {
      App.get('config.list', {}, { ttl: 20, onData: d => {
        const v = {}; d.forEach(x => v[x.kunci] = x.nilai);
        el.querySelector('#lk-b').innerHTML = `<form id="lk-f" class="col"><div class="card col gap12"><h3>Titik sekolah</h3>
          <div class="grid g2 keep"><div class="fld"><label for="lk-lat">Lintang</label><input class="inp tnum" id="lk-lat" name="GEO_LAT" value="${esc(v.GEO_LAT)}" inputmode="decimal"></div><div class="fld"><label for="lk-lng">Bujur</label><input class="inp tnum" id="lk-lng" name="GEO_LNG" value="${esc(v.GEO_LNG)}" inputmode="decimal"></div></div>
          <div class="row wrap"><button type="button" class="btn sm" id="lk-gps">${ic('my_location', 's16')} Gunakan lokasi saya sekarang</button><a class="btn sm" id="lk-map" target="_blank" rel="noopener">${ic('map', 's16')} Lihat di peta</a></div><div class="sm muted" id="lk-s">Berdirilah di tengah sekolah saat menekan tombol lokasi, lalu simpan. Atau salin koordinat dari Google Maps.</div>
          <div class="grid g2 keep"><div class="fld"><label for="lk-rad">Radius area (meter)</label><input class="inp tnum" id="lk-rad" name="GEO_RADIUS_M" value="${esc(v.GEO_RADIUS_M)}" inputmode="numeric"><span class="sm muted">Disarankan 150–200 m.</span></div><div class="fld"><label for="lk-acc">Akurasi GPS maksimum (m)</label><input class="inp tnum" id="lk-acc" name="GEO_AKURASI_MAKS" value="${esc(v.GEO_AKURASI_MAKS)}" inputmode="numeric"></div></div>
          <div class="fld"><label for="lk-geo">Validasi radius GPS</label><select class="inp" id="lk-geo" name="GEOFENCE_AKTIF"><option ${v.GEOFENCE_AKTIF === 'YA' ? 'selected' : ''}>YA</option><option ${v.GEOFENCE_AKTIF !== 'YA' ? 'selected' : ''}>TIDAK</option></select></div></div>
        <div class="card col gap12"><h3>Metode absen siswa</h3><div class="fld"><label for="lk-met">Metode</label><select class="inp" id="lk-met" name="METODE_ABSEN_SISWA">${[['KARTU', 'KARTU — siswa memindai kartu QR sendiri + GPS'], ['KARTU+KIOS', 'KARTU+KIOS — kartu sendiri + QR layar sekolah + GPS (paling ketat)'], ['KIOS', 'KIOS — hanya QR layar sekolah (cara lama)']].map(o => `<option value="${o[0]}" ${v.METODE_ABSEN_SISWA === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>
          <div class="grid g2 keep"><div class="fld"><label for="lk-s1">Skor ditandai (≥)</label><input class="inp tnum" id="lk-s1" name="RISIKO_SEDANG" value="${esc(v.RISIKO_SEDANG)}" inputmode="numeric"></div><div class="fld"><label for="lk-s2">Skor menunggu verifikasi (≥)</label><input class="inp tnum" id="lk-s2" name="RISIKO_TINGGI" value="${esc(v.RISIKO_TINGGI)}" inputmode="numeric"></div></div>
          <p class="sm muted">Bila ada indikasi GPS palsu, ubah metode ke <b>KARTU+KIOS</b>; siswa harus memindai QR yang tampil di layar sekolah (menu Mode Kios QR).</p></div>
        <div class="err" id="lk-e"></div><button class="btn pri block" type="submit">Simpan</button></form>`;
        const map = () => { const a = el.querySelector('#lk-lat').value, b = el.querySelector('#lk-lng').value; el.querySelector('#lk-map').href = 'https://www.google.com/maps?q=' + encodeURIComponent(a + ',' + b); }; map(); el.querySelector('#lk-lat').oninput = el.querySelector('#lk-lng').oninput = map;
        el.querySelector('#lk-gps').onclick = () => {
          const s = el.querySelector('#lk-s'); if (!navigator.geolocation) return s.textContent = 'Perangkat tidak mendukung GPS.'; s.textContent = 'Mencari lokasi…';
          navigator.geolocation.getCurrentPosition(p => { el.querySelector('#lk-lat').value = p.coords.latitude.toFixed(6); el.querySelector('#lk-lng').value = p.coords.longitude.toFixed(6); map(); s.textContent = 'Lokasi terisi (akurasi ±' + Math.round(p.coords.accuracy) + ' m). Tekan Simpan.'; }, e => s.textContent = e.code === 1 ? 'Izin lokasi ditolak.' : 'Lokasi tidak tersedia.', { enableHighAccuracy: true, timeout: 12000 });
        };
        el.querySelector('#lk-f').onsubmit = e => {
          e.preventDefault(); const f = App.formData(e.target), ubah = {}, err = el.querySelector('#lk-e'); err.textContent = '';
          const lat = +f.GEO_LAT, lng = +f.GEO_LNG, rad = +f.GEO_RADIUS_M;
          if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return err.textContent = 'Koordinat tidak valid.';
          if (!(rad >= 30 && rad <= 2000)) return err.textContent = 'Radius harus 30–2000 meter.';
          if (+f.RISIKO_SEDANG >= +f.RISIKO_TINGGI) return err.textContent = 'Skor "ditandai" harus lebih kecil dari skor "menunggu verifikasi".';
          Object.keys(f).forEach(k => { if (String(f[k]) !== String(v[k])) ubah[k] = f[k]; }); if (!Object.keys(ubah).length) return App.toast('Tidak ada perubahan.');
          App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('config.simpan', { nilai: ubah }, { invalidate: ['config.', 'boot'] }); if (!r.success) return err.textContent = r.message; App.toast(r.message, 'ok'); });
        };
      } });
    }
  });
})();
