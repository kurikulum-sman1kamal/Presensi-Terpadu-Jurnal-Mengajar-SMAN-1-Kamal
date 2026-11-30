/* Portal Waka — Mode Kios QR (layar besar di gerbang/ruang guru). */
App.route('kios', {
  title: 'Mode Kios QR', nav: 'kios', keep: false,
  render(el) { el.innerHTML = '<div class="sec" id="k-b" style="padding:16px 0"></div>'; },
  show(el) { this.b && this.b.stop(); this.b = App.qrBoard(el.querySelector('#k-b'), { judul: 'Absen Mandiri Siswa', sub: 'Pindai QR dengan aplikasi Presensi Siswa · ' + (App.state.kop.NAMA_SEKOLAH || '') }); },
  hide() { this.b && this.b.stop(); }
});
