/* Portal Waka/Admin — master data, pengaturan, log audit. */
(function () {
  const { ic, esc } = App;
  const TAB = [['siswa', 'Siswa'], ['guru', 'Guru'], ['rombel', 'Kelas'], ['mapel', 'Mapel'], ['jadwal', 'Jadwal'], ['peran', 'Peran'], ['kalender', 'Kalender']];

  App.route('master', {
    title: 'Master Data', nav: 'master',
    render(el) { this.t = 'siswa'; this.q = '';
      el.innerHTML = `<div class="sec" style="max-width:1100px;margin:auto"><div class="row between wrap"><h1>Master Data</h1><div class="row"><input class="inp" id="ms-q" placeholder="Cari…" style="max-width:220px"><button class="btn pri" id="ms-add">${ic('add', 's16')} Tambah</button></div></div><div class="chips" id="ms-t">${TAB.map(t => `<button class="chip ${t[0] === 'siswa' ? 'on' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div id="ms-l">${App.skeleton(5, 48)}</div></div>`;
      el.querySelector('#ms-t').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; this.t = b.dataset.t; el.querySelectorAll('#ms-t .chip').forEach(x => x.classList.toggle('on', x === b)); this.show(el); };
      let tm; el.querySelector('#ms-q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { this.q = e.target.value; this.show(el); }, 250); };
      el.querySelector('#ms-add').onclick = () => { if (this.t === 'siswa' || this.t === 'guru') { App.toast('Akun baru dibuat dari menu Akun Pengguna.'); return App.go('akun-pengguna'); } this.form(el, null); }; },
    async form(el, row) {
      const meta = (await App.get('master.meta', {}, { ttl: 3600 }))[this.t], ubah = !!row, t = this.t;
      const kunciSiswa = t === 'siswa' || t === 'guru'; const sel = { JK: [['L', 'Laki-laki'], ['P', 'Perempuan']], Status: [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']], Hari: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(x => [x, x]), Peran: [['WAKA', 'Waka'], ['ADMIN', 'Admin'], ['WALI_KELAS', 'Wali Kelas'], ['GURU_BK', 'Guru BK'], ['KEPSEK', 'Kepala Sekolah']], Jenis: [['Libur', 'Libur'], ['Efektif-Khusus', 'Efektif khusus'], ['Ujian', 'Ujian'], ['Kegiatan', 'Kegiatan']] };
      const fld = k => { const ro = ubah && (k === meta.key || (kunciSiswa && (k === 'NIS' || k === 'NIP'))); if (t === 'kalender' && k === 'Tanggal') return App.field(k, k, { type: 'date', val: row ? row[k] : '', req: true }); if (sel[k] && !(t === 'rombel')) return App.field(k, k.replace(/_/g, ' '), { select: sel[k], val: row ? row[k] : '' }); return App.field(k, k.replace(/_/g, ' '), { val: row ? row[k] : '', req: meta.wajib.includes(k), ph: ro ? '' : '' }).replace('<input', ro ? '<input readonly' : '<input'); };
      const m = App.modal(`<form class="col gap12"><h2>${ubah ? 'Ubah' : 'Tambah'} ${TAB.find(x => x[0] === t)[1]}</h2>${meta.cols.map(fld).join('')}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Batal</button><button class="btn pri">Simpan</button></div></form>`);
      m.querySelector('form').onsubmit = e => { e.preventDefault(); App.busy(e.target.querySelector('.pri'), async () => { const body = { tabel: t, data: App.formData(e.target) }; if (ubah) { body.ubah = 1; body.kunci = row[meta.key]; } const r = await App.write('master.simpan', body, { invalidate: ['master.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message; m.close(); App.toast(r.message, 'ok'); App.invalidate('walas.'); this.show(el); }); };
    },
    async show(el) {
      const meta = (await App.get('master.meta', {}, { ttl: 3600 }))[this.t], t = this.t;
      App.get('master.daftar', { tabel: t, q: this.q }, { ttl: 20, onData: d => {
        const key = r => t === 'peran' ? r.ID_Guru + '|' + r.Peran : r[meta.key], cols = meta.cols.slice(0, 7);
        el.querySelector('#ms-l').innerHTML = `<div class="sm muted">${d.total} data${d.total > d.baris.length ? ' (500 teratas)' : ''}</div><div class="card flush mt8">${App.table(cols.map(c => ({ k: c, t: c.replace(/_/g, ' ') })).concat([{ k: meta.key, t: '', r: 1, fmt: (v, r) => `<div class="row" style="justify-content:flex-end">${t !== 'peran' ? `<button class="btn sm" data-e="${esc(key(r))}">Ubah</button>` : ''}<button class="btn sm bad" data-d="${esc(key(r))}">${t === 'siswa' || t === 'guru' ? 'Nonaktifkan' : 'Hapus'}</button>${meta.pin ? `<button class="btn sm" data-p="${esc(key(r))}">Reset PIN</button>` : ''}</div>` }]), d.baris, { dense: 1 })}</div>`;
        el.querySelectorAll('[data-e]').forEach(b => b.onclick = () => this.form(el, d.baris.find(r => key(r) === b.dataset.e)));
        el.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { if (!await App.confirm('Yakin?', t === 'siswa' || t === 'guru' ? 'Akun dinonaktifkan, riwayat data tetap tersimpan.' : 'Data akan dihapus permanen.', { ya: 'Lanjutkan', bahaya: true })) return; const r = await App.write('master.hapus', { tabel: t, kunci: b.dataset.d }, { invalidate: ['master.'] }); App.toast(r.message, r.success ? 'ok' : 'bad'); this.show(el); });
        el.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { if (!await App.confirm('Reset PIN?', 'PIN dikembalikan ke PIN awal dan wajib diganti saat masuk.', { ya: 'Reset' })) return; const r = await App.write('auth.reset_pin', { tipe: t === 'guru' ? 'staf' : 'siswa', id: b.dataset.p }); if (!r.success) return App.toast(r.message, 'bad'); App.tampilPin('PIN baru dibuat', b.dataset.p, 'ID ' + b.dataset.p, r.data.pin); });
      } });
    }
  });

  App.route('pengaturan', {
    title: 'Pengaturan', nav: 'pengaturan',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:820px;margin:auto"><h1>Pengaturan</h1><div id="pg-l">${App.skeleton(4, 56)}</div></div>`; },
    show(el) { App.get('config.list', {}, { ttl: 30, onData: d => {
      const grp = {}; d.forEach(x => { const g = /^(NOTIF|WA_|APP_URL)/.test(x.kunci) ? 'Notifikasi & Tautan' : /^(NAMA|ALAMAT|EMAIL|KOTA|KEPSEK|NIP|TAHUN|SEMESTER|TGL|HARI|LIBUR)/.test(x.kunci) ? 'Sekolah & Kalender' : /^(ABSEN|GURU_|JAM|QR|GEO|METODE|IKAT|PIN)/.test(x.kunci) ? 'Presensi & Keamanan' : /^(AMBANG|TERLAMBAT|DISPENSASI)/.test(x.kunci) ? 'Ambang & Perhitungan' : /^(KKM|BOBOT|NILAI|RANKING|JURNAL)/.test(x.kunci) ? 'Penilaian & Jurnal' : 'Lainnya'; (grp[g] = grp[g] || []).push(x); });
      el.querySelector('#pg-l').innerHTML = `<form id="pg-f" class="col">${Object.keys(grp).map(g => `<div class="card col gap12"><h3>${g}</h3>${grp[g].map(x => `<div class="fld"><label for="c_${x.kunci}">${esc(x.keterangan || x.kunci)} <span class="muted sm">${x.kunci}</span></label>${/^(YA|TIDAK)$/.test(x.nilai) ? `<select class="inp" id="c_${x.kunci}" name="${x.kunci}"><option ${x.nilai === 'YA' ? 'selected' : ''}>YA</option><option ${x.nilai === 'TIDAK' ? 'selected' : ''}>TIDAK</option></select>` : `<input class="inp" id="c_${x.kunci}" name="${x.kunci}" value="${esc(x.nilai)}">`}</div>`).join('')}</div>`).join('')}<div class="row" style="position:sticky;bottom:calc(var(--nav-h) + 8px);background:var(--canvas);padding:8px 0"><button class="btn pri grow">${ic('save')} Simpan pengaturan</button></div></form>`;
      el.querySelector('#pg-f').onsubmit = e => { e.preventDefault(); const f = App.formData(e.target), ubah = {}; d.forEach(x => { if (f[x.kunci] !== undefined && String(f[x.kunci]) !== String(x.nilai)) ubah[x.kunci] = f[x.kunci]; }); if (!Object.keys(ubah).length) return App.toast('Tidak ada perubahan.'); App.busy(e.target.querySelector('.pri'), async () => { const r = await App.write('config.simpan', { nilai: ubah }, { invalidate: ['config.'] }); if (!r.success) return App.toast(r.message, 'bad'); App.toast(Object.keys(ubah).length + ' pengaturan disimpan.', 'ok'); }); };
    } }); }
  });

  App.route('audit', {
    title: 'Log Audit', nav: 'audit',
    render(el) { this.q = ''; el.innerHTML = `<div class="sec" style="max-width:1100px;margin:auto"><div class="row between wrap"><h1>Log Audit</h1><input class="inp" id="au-q" placeholder="Cari aksi / pelaku / target" style="max-width:300px"></div><div id="au-l">${App.skeleton(5, 48)}</div></div>`; let tm; el.querySelector('#au-q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { this.q = e.target.value; this.show(el); }, 300); }; },
    show(el) { App.get('audit.daftar', { q: this.q }, { ttl: 10, onData: d => { el.querySelector('#au-l').innerHTML = `<div class="sm muted">${d.total} catatan</div><div class="card flush mt8">${App.table([{ k: 'waktu', t: 'Waktu', fmt: v => `<span class="tnum sm">${esc(String(v).replace('T', ' '))}</span>` }, { k: 'pelaku', t: 'Pelaku' }, { k: 'aksi', t: 'Aksi', fmt: v => `<span class="badge b-mute">${esc(v)}</span>` }, { k: 'target', t: 'Target' }, { k: 'baru', t: 'Perubahan', fmt: (v, r) => esc(r.lama ? r.lama + ' → ' + v : v) }], d.baris, { dense: 1 })}</div>`; } }); }
  });
})();
