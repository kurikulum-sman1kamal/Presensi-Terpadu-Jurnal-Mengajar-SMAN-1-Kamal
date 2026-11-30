/* Portal Kepala Sekolah — start & navigasi. View ada di 10-*.js dst. */
App.start({
  nama: 'Portal Kepala Sekolah', sub: 'Ringkasan eksekutif & arahan', idLabel: 'NIP', idPh: 'Nomor Induk Pegawai', loginInfo: 'Lupa PIN? Hubungi Admin.',
  shell: { brand: 'Kepala Sekolah', home: 'ringkasan', nav: [
    { id: 'ringkasan', t: 'Ringkasan', ic: 'dashboard', bottom: true, bt: 'Ringkasan', grp: 'Pantau' },
    { id: 'tren', t: 'Tren Kehadiran', ic: 'trending_up', grp: 'Pantau' },
    { id: 'radar', t: 'Radar Kelas', ic: 'radar', grp: 'Pantau' },
    { id: 'akademik', t: 'Capaian Akademik', ic: 'school', grp: 'Pantau' },
    { id: 'mutu', t: 'Mutu Pembelajaran', ic: 'workspace_premium', grp: 'Pantau' },
    { id: 'arahan', t: 'Arahan', ic: 'campaign', bottom: true, grp: 'Tindak Lanjut' },
    { id: 'laporan', t: 'Laporan', ic: 'description', bottom: true, grp: 'Tindak Lanjut' },
    { id: 'akun', t: 'Akun', ic: 'account_circle', bottom: true, grp: 'Lainnya' }
  ] }
});
