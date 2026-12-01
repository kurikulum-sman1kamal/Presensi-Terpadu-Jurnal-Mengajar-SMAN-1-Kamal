/* Portal Guru (Guru Mapel · Wali Kelas · Guru BK) — start & navigasi berbasis peran. View ada di 10-*.js dst. */
(function () {
  const R = { W: 'WALI_KELAS', B: 'GURU_BK' };
  const nav = [
    { id: 'beranda', t: 'Beranda', ic: 'home', bottom: true, grp: 'Mengajar' },
    { id: 'jadwal', t: 'Jadwal Mengajar', ic: 'calendar_month', grp: 'Mengajar' },
    { id: 'presensi', t: 'Presensi Siswa', ic: 'how_to_reg', bottom: true, bt: 'Presensi', grp: 'Mengajar' },
    { id: 'jurnal', t: 'Jurnal Mengajar', ic: 'menu_book', bottom: true, bt: 'Jurnal', grp: 'Mengajar' },
    { id: 'nilai', t: 'Penilaian', ic: 'edit_note', bottom: true, grp: 'Mengajar' },
    { id: 'jurnal-riwayat', t: 'Riwayat Jurnal', ic: 'history', grp: 'Mengajar' },
    { id: 'absen-guru', t: 'Absen Saya', ic: 'fingerprint', grp: 'Kehadiran Saya' },
    { id: 'rekap-pribadi', t: 'Rekap Kehadiran Saya', ic: 'event_available', grp: 'Kehadiran Saya' },
    { id: 'izin', t: 'Izin & Koreksi', ic: 'event_busy', grp: 'Kehadiran Saya' },
    { id: 'inval', t: 'Guru Pengganti', ic: 'swap_horiz', grp: 'Kehadiran Saya' },
    { id: 'tugas', t: 'Antrean Tugas', ic: 'pending_actions', grp: 'Kehadiran Saya' },
    { id: 'walas', t: 'Beranda Wali Kelas', ic: 'groups', role: R.W, grp: 'Wali Kelas' },
    { id: 'walas-kehadiran', t: 'Rekap Kehadiran Kelas', ic: 'fact_check', role: R.W, grp: 'Wali Kelas' },
    { id: 'perangkat', t: 'Persetujuan Perangkat', ic: 'devices', role: R.W, grp: 'Wali Kelas' },
    { id: 'kartu-log', t: 'Absen Kartu & Risiko', ic: 'verified_user', role: R.W, grp: 'Wali Kelas' },
    { id: 'kartu-cetak', t: 'Cetak Kartu Siswa', ic: 'badge', role: R.W, grp: 'Wali Kelas' },
    { id: 'walas-koreksi', t: 'Koreksi & Izin Siswa', ic: 'edit_calendar', role: R.W, grp: 'Wali Kelas' },
    { id: 'walas-pembinaan', t: 'Pembinaan Siswa', ic: 'diversity_3', role: R.W, grp: 'Wali Kelas' },
    { id: 'walas-nilai', t: 'Nilai Kelas', ic: 'leaderboard', role: R.W, grp: 'Wali Kelas' },
    { id: 'walas-surat', t: 'Surat & Laporan', ic: 'description', role: R.W, grp: 'Wali Kelas' },
    { id: 'bk', t: 'Beranda BK', ic: 'psychology', role: R.B, grp: 'Bimbingan Konseling' },
    { id: 'bk-risiko', t: 'Siswa Berisiko', ic: 'warning', role: R.B, grp: 'Bimbingan Konseling' },
    { id: 'bk-konseling', t: 'Konseling', ic: 'forum', role: R.B, grp: 'Bimbingan Konseling' },
    { id: 'bk-analitik', t: 'Analitik Kehadiran', ic: 'monitoring', role: R.B, grp: 'Bimbingan Konseling' },
    { id: 'bk-rekap', t: 'Rekap Kehadiran', ic: 'fact_check', role: R.B, grp: 'Bimbingan Konseling' },
    { id: 'bk-surat', t: 'Surat Panggilan', ic: 'mail', role: R.B, grp: 'Bimbingan Konseling' },
    { id: 'bk-laporan', t: 'Laporan BK', ic: 'description', role: R.B, grp: 'Bimbingan Konseling' },
    { id: 'akun', t: 'Akun', ic: 'account_circle', bottom: true, grp: 'Lainnya' }
  ];
  App.start({
    nama: 'Portal Guru', sub: 'Guru · Wali Kelas · Bimbingan Konseling', idLabel: 'NIP', idPh: 'Nomor Induk Pegawai', loginInfo: 'Lupa PIN? Hubungi Admin.',
    shell: { brand: 'Portal Guru', home: 'beranda', get nav() { return nav.filter(n => !n.role || App.hasRole(n.role)); } }
  });
})();
