/* Portal Waka Kurikulum & Admin — start & navigasi. View ada di 10-*.js dst. */
App.start({
  nama: 'Portal Waka & Admin', sub: 'Waka Kurikulum · Administrator', idLabel: 'NIP', idPh: 'NIP (atau "admin" untuk akses darurat)', loginInfo: 'Akses darurat: ID "admin" + sandi dari setup.',
  shell: { brand: 'Waka & Admin', home: 'monitoring', nav: [
    { id: 'monitoring', t: 'Monitoring Hari Ini', ic: 'monitoring', bottom: true, bt: 'Monitor', grp: 'Pantau' },
    { id: 'validasi', t: 'Validasi Jurnal', ic: 'rule', bottom: true, bt: 'Validasi', grp: 'Pantau' },
    { id: 'rekonsiliasi', t: 'Rekonsiliasi', ic: 'compare_arrows', grp: 'Pantau' },
    { id: 'kepatuhan', t: 'Kepatuhan Guru', ic: 'verified', grp: 'Pantau' },
    { id: 'supervisi', t: 'Supervisi', ic: 'visibility', grp: 'Pantau' },
    { id: 'perangkat', t: 'Persetujuan Perangkat', ic: 'devices', grp: 'Kelola' },
    { id: 'kartu-log', t: 'Absen Kartu & Risiko', ic: 'verified_user', grp: 'Kelola' },
    { id: 'kartu-cetak', t: 'Cetak Kartu Siswa', ic: 'badge', grp: 'Kelola' },
    { id: 'rekap-siswa', t: 'Rekap Kehadiran Siswa', ic: 'fact_check', grp: 'Kelola' },
    { id: 'kehadiran-guru', t: 'Kehadiran Guru', ic: 'badge', grp: 'Kelola' },
    { id: 'izin', t: 'Izin & Koreksi', ic: 'event_busy', grp: 'Kelola' },
    { id: 'inval', t: 'Guru Pengganti', ic: 'swap_horiz', grp: 'Kelola' },
    { id: 'nilai', t: 'Pantau Nilai', ic: 'grading', grp: 'Kelola' },
    { id: 'arahan', t: 'Arahan Kepala Sekolah', ic: 'campaign', bottom: true, bt: 'Arahan', grp: 'Kelola' },
    { id: 'laporan', t: 'Pusat Laporan', ic: 'description', bottom: true, bt: 'Laporan', grp: 'Laporan' },
    { id: 'ekspor', t: 'Ekspor & Unduhan', ic: 'download', grp: 'Laporan' },
    { id: 'akun-pengguna', t: 'Akun Pengguna', ic: 'manage_accounts', grp: 'Admin' },
    { id: 'master', t: 'Master Data', ic: 'database', grp: 'Admin' },
    { id: 'lokasi', t: 'Lokasi & Metode Absen', ic: 'location_on', grp: 'Admin' },
    { id: 'pengaturan', t: 'Pengaturan', ic: 'settings', grp: 'Admin' },
    { id: 'siaran', t: 'Siaran WA / Email', ic: 'send', grp: 'Admin' },
    { id: 'kios', t: 'Mode Kios QR', ic: 'qr_code_2', grp: 'Admin' },
    { id: 'audit', t: 'Log Audit', ic: 'history', grp: 'Admin' },
    { id: 'backup', t: 'Cadangan & Impor', ic: 'backup', grp: 'Admin' },
    { id: 'pwa', t: 'Pasang Aplikasi', ic: 'smartphone', grp: 'Admin' },
    { id: 'bantuan', t: 'Bantuan', ic: 'help', grp: 'Admin' },
    { id: 'akun', t: 'Akun', ic: 'account_circle', bottom: true, grp: 'Admin' }
  ] }
});
