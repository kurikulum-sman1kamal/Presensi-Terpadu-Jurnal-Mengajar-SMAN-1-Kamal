/* Portal Siswa — start, navigasi, perangkat baru. View lain ada di berkas 10-*.js dst. */
App.start({
  nama: 'Presensi Siswa', sub: 'SMA Negeri 1 Kamal', idLabel: 'NIS', idPh: 'mis. 8492',
  loginInfo: 'Lupa PIN? Hubungi Wali Kelas.',
  shell: { brand: 'Portal Siswa', home: 'beranda', nav: [
    { id: 'beranda', t: 'Beranda', ic: 'home', bottom: true },
    { id: 'pindai', t: 'Pindai Kartu', ic: 'qr_code_scanner', bottom: true, bt: 'Pindai' },
    { id: 'kartu', t: 'Kartu QR Saya', ic: 'badge' },
    { id: 'riwayat', t: 'Riwayat', ic: 'history', bottom: true },
    { id: 'izin', t: 'Izin & Sakit', ic: 'event_busy', bottom: true, bt: 'Izin' },
    { id: 'nilai', t: 'Nilai Saya', ic: 'star' },
    { id: 'akun', t: 'Akun', ic: 'account_circle', bottom: true }
  ] },
  onDeviceNew(r) {
    document.body.innerHTML = `<div class="login-wrap"><div class="card login-card center"><div class="ico" style="margin:auto;width:64px;height:64px;border-radius:50%;background:var(--warn-t);display:grid;place-items:center">${App.ic('devices', 's32')}</div><h1>Perangkat baru terdeteksi</h1><p class="muted">Permintaan sudah dikirim ke Wali Kelas. Anda dapat masuk setelah perangkat ini disetujui.</p><button class="btn pri block" onclick="location.reload()">Cek status</button></div></div>`;
  }
});
