/* akun.js — Akun Pengguna (Waka/Admin): buat akun siswa & guru, atur peran, aktif/nonaktif, reset PIN.
   + Persetujuan Perangkat Siswa (Wali Kelas/Waka) + helper tampil PIN sekali. */
(function () {
  const { ic, esc } = App;
  const PERAN = { WAKA: 'Waka Kurikulum', ADMIN: 'Admin', GURU_BK: 'Guru BK', KEPSEK: 'Kepala Sekolah' };

  /** Tampilkan PIN sekali (modal) dengan tombol salin. */
  App.tampilPin = function (judul, nama, login, pin) {
    const m = App.modal(`<h2>${esc(judul)}</h2><p class="muted sm mt8">Catat dan sampaikan ke <b>${esc(nama)}</b>. PIN ini <b>hanya tampil sekali</b> dan wajib diganti saat masuk pertama.</p>
      <div class="card mt16 center"><div class="sm muted">Masuk dengan</div><div class="tnum" style="font:600 18px var(--font-head)">${esc(login)}</div><div class="sm muted mt8">PIN sementara</div><div class="tnum" id="pn-v" style="font:600 36px/44px var(--font-head);letter-spacing:.15em">${esc(pin)}</div></div>
      <div class="row mt16" style="justify-content:flex-end"><button class="btn" id="pn-c">${ic('content_copy', 's16')} Salin</button><button class="btn pri" data-close="1">Selesai</button></div>`, { sticky: true });
    m.querySelector('#pn-c').onclick = async () => { const t = `Login: ${login}\nPIN sementara: ${pin}`; try { await navigator.clipboard.writeText(t); App.toast('Tersalin.', 'ok'); } catch (e) { const r = document.createRange(); r.selectNodeContents(m.querySelector('#pn-v')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); App.toast('Teks dipilih, tekan salin.'); } };
  };

  /* ---------- Akun Pengguna ---------- */
  App.route('akun-pengguna', {
    title: 'Akun Pengguna', nav: 'akun-pengguna',
    render(el) {
      this.tipe = 'siswa'; this.q = ''; this.rombel = ''; this.st = '';
      el.innerHTML = `<div class="sec" style="max-width:1100px;margin:auto"><div class="row between wrap"><div><h1>Akun Pengguna</h1><div class="sm muted">Buat akun, atur peran, nonaktifkan, dan reset PIN. Impor massal: menu Cadangan & Impor.</div></div><button class="btn pri" id="ak-add">${ic('person_add', 's16')} Buat akun</button></div>
        <div class="row wrap mt16"><div class="chips" id="ak-t"><button class="chip on" data-t="siswa">Siswa</button><button class="chip" data-t="staf">Guru & Staf</button></div><input class="inp" id="ak-q" placeholder="Cari nama / NIS / NIP…" style="max-width:240px"><select class="inp" id="ak-r" style="max-width:160px"><option value="">Semua kelas</option></select><select class="inp" id="ak-s" style="max-width:140px"><option value="">Semua status</option><option>Aktif</option><option>Nonaktif</option></select></div>
        <div id="ak-l" class="mt16">${App.skeleton(5, 56)}</div></div>`;
      el.querySelector('#ak-t').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; this.tipe = b.dataset.t; el.querySelectorAll('#ak-t .chip').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('#ak-r').style.display = this.tipe === 'siswa' ? '' : 'none'; this.show(el); };
      let tm; el.querySelector('#ak-q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { this.q = e.target.value; this.show(el); }, 250); };
      el.querySelector('#ak-r').onchange = e => { this.rombel = e.target.value; this.show(el); };
      el.querySelector('#ak-s').onchange = e => { this.st = e.target.value; this.show(el); };
      el.querySelector('#ak-add').onclick = () => this.form(el, null);
    },
    show(el) {
      App.get('akun.daftar', { tipe: this.tipe, q: this.q, rombel: this.rombel, status: this.st }, { ttl: 10, onData: d => {
        this.d = d; const sel = el.querySelector('#ak-r'); if (sel.options.length === 1) d.rombel.forEach(r => sel.add(new Option(r.nama, r.id)));
        const aksi = (v, r) => `<div class="row" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn sm" data-u="${esc(r.id)}">Ubah</button><button class="btn sm" data-p="${esc(r.id)}">Reset PIN</button><button class="btn sm ${r.status === 'Aktif' ? 'bad' : ''}" data-s="${esc(r.id)}">${r.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button></div>`;
        const cols = this.tipe === 'siswa'
          ? [{ k: 'nama', t: 'Nama', fmt: (v, r) => `<b>${esc(v)}</b><div class="sm muted tnum">NIS ${esc(r.nis)}</div>` }, { k: 'kelas', t: 'Kelas' }, { k: 'perangkat', t: 'Perangkat', fmt: v => `<span class="tnum">${v.aktif} aktif</span>${v.menunggu ? ` <span class="badge b-warn">${v.menunggu} menunggu</span>` : ''}` }, { k: 'status', t: 'Status', fmt: (v, r) => App.badge(v === 'Aktif' ? 'Hadir' : 'Alpa').replace(/>[^<]+</, '>' + esc(v) + '<') + (r.wajibGanti ? ' <span class="badge b-mute">PIN sementara</span>' : '') }, { k: 'id', t: '', r: 1, fmt: aksi }]
          : [{ k: 'nama', t: 'Nama', fmt: (v, r) => `<b>${esc(v)}</b><div class="sm muted tnum">NIP ${esc(r.nip)}</div>` }, { k: 'peran', t: 'Peran', fmt: (v, r) => `<span class="badge b-acc">Guru</span> ${r.wali.map(w => `<span class="badge b-info">Wali ${esc(w.nama)}</span>`).join(' ')} ${v.map(p => `<span class="badge b-mute">${esc(PERAN[p] || p)}</span>`).join(' ')}` }, { k: 'status', t: 'Status', fmt: (v, r) => `<span class="badge ${v === 'Aktif' ? 'b-ok' : 'b-bad'}">${esc(v)}</span>` + (r.wajibGanti ? ' <span class="badge b-mute">PIN sementara</span>' : '') }, { k: 'id', t: '', r: 1, fmt: aksi }];
        el.querySelector('#ak-l').innerHTML = `<div class="sm muted">${d.total} akun${d.total >= 300 ? ' (300 teratas, persempit pencarian)' : ''}</div><div class="card flush mt8">${App.table(cols, d.item, { emptyTitle: 'Tidak ada akun', emptyText: 'Ubah pencarian atau buat akun baru.' })}</div>`;
        const cari = id => d.item.find(x => x.id === id);
        el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => this.form(el, cari(b.dataset.u)));
        el.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { const r = cari(b.dataset.p); if (!(await App.confirm('Reset PIN?', `PIN ${r.nama} diganti dengan PIN sementara baru. PIN lama tidak berlaku dan semua sesi ditutup.`, { ya: 'Reset PIN' }))) return; await App.busy(b, async () => { const x = await App.write('auth.reset_pin', { tipe: r.tipe, id: r.id }); if (!x.success) return App.toast(x.message, 'bad'); App.invalidate('akun.'); App.tampilPin('PIN baru dibuat', r.nama, r.tipe === 'siswa' ? 'NIS ' + r.nis : 'NIP ' + r.nip, x.data.pin); this.show(el); }); });
        el.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { const r = cari(b.dataset.s), baru = r.status === 'Aktif' ? 'Nonaktif' : 'Aktif'; if (baru === 'Nonaktif' && !(await App.confirm('Nonaktifkan akun?', `${r.nama} tidak dapat masuk lagi dan sesinya ditutup. Riwayat data tetap tersimpan.`, { ya: 'Nonaktifkan', bahaya: true }))) return; await App.busy(b, async () => { const x = await App.write('akun.ubah', { tipe: r.tipe, id: r.id, status: baru }, { invalidate: ['akun.', 'master.'] }); App.toast(x.message, x.success ? 'ok' : 'bad'); this.show(el); }); });
      }, onError: r => el.querySelector('#ak-l').innerHTML = App.empty('error', 'Gagal memuat', r.message) });
    },
    form(el, row) {
      const d = this.d || { rombel: [] }, ubah = !!row, siswa = this.tipe === 'siswa';
      const waliSet = row && row.wali ? row.wali.map(w => w.id) : [];
      const peranBox = !siswa ? `<div class="fld"><label>Peran tambahan <span class="muted sm">(semua guru otomatis berperan Guru)</span></label><div class="col gap8">${Object.keys(PERAN).map(p => `<label class="row" style="gap:8px"><input type="checkbox" name="peran" value="${p}" ${row && row.peran.includes(p) ? 'checked' : ''}> ${esc(PERAN[p])}</label>`).join('')}</div></div>
        <div class="fld"><label>Wali Kelas dari <span class="muted sm">(boleh lebih dari satu; mengganti wali lama)</span></label><div class="col gap8" style="max-height:140px;overflow:auto">${d.rombel.map(r => `<label class="row" style="gap:8px"><input type="checkbox" name="wali" value="${esc(r.id)}" ${waliSet.includes(r.id) ? 'checked' : ''}> ${esc(r.nama)}${r.wali && !waliSet.includes(r.id) ? ' <span class="sm muted">(sudah ada wali)</span>' : ''}</label>`).join('')}</div></div>` : '';
      const f = siswa
        ? `${App.field('nis', 'NIS', { val: row ? row.nis : '', req: true }).replace('<input', ubah ? '<input readonly' : '<input inputmode="numeric"')}${App.field('nama', 'Nama lengkap', { val: row ? row.nama : '', req: true })}${App.field('nisn', 'NISN', { val: row ? row.nisn : '' })}
           ${App.field('idRombel', 'Kelas', { select: d.rombel.map(r => [r.id, r.nama]), val: row ? row.idRombel : '' })}${App.field('jk', 'Jenis kelamin', { select: [['L', 'Laki-laki'], ['P', 'Perempuan']], val: row ? row.jk : 'L' })}${App.field('hpWali', 'No. HP Wali (WhatsApp)', { val: row ? row.hpWali : '', ph: '08xxxxxxxxxx' })}`
        : `${App.field('nip', 'NIP', { val: row ? row.nip : '', req: true }).replace('<input', ubah ? '<input readonly' : '<input inputmode="numeric"')}${App.field('nama', 'Nama lengkap & gelar', { val: row ? row.nama : '', req: true })}${App.field('email', 'Email', { val: row ? row.email : '', type: 'email' })}${App.field('hp', 'No. HP', { val: row ? row.hp : '' })}${App.field('gelar', 'Jabatan / gelar', { val: row ? row.gelar : '' })}${peranBox}`;
      const m = App.modal(`<form class="col gap12"><h2>${ubah ? 'Ubah akun' : 'Buat akun'} ${siswa ? 'siswa' : 'guru / staf'}</h2>${f}${ubah ? '' : '<p class="sm muted">Sistem membuat PIN sementara acak yang tampil sekali setelah disimpan.</p>'}<div class="err" id="fe"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close="0">Batal</button><button class="btn pri" type="submit">${ubah ? 'Simpan' : 'Buat akun'}</button></div></form>`, { wide: false });
      m.querySelector('form').onsubmit = e => {
        e.preventDefault(); const fd = App.formData(e.target), body = Object.assign({}, fd, { tipe: this.tipe });
        if (!siswa) { body.peran = [...e.target.querySelectorAll('[name=peran]:checked')].map(x => x.value); body.waliRombel = [...e.target.querySelectorAll('[name=wali]:checked')].map(x => x.value); }
        if (ubah) { body.id = row.id; delete body.nis; delete body.nip; }
        App.busy(e.target.querySelector('.pri'), async () => {
          const r = await App.write(ubah ? 'akun.ubah' : 'akun.buat', body, { invalidate: ['akun.', 'master.', 'walas.', 'rekap.'] }); if (!r.success) return m.querySelector('#fe').textContent = r.message;
          m.close(); App.toast(r.message, 'ok'); this.show(el);
          if (!ubah) App.tampilPin('Akun berhasil dibuat', r.data.nama, (siswa ? 'NIS ' : 'NIP ') + r.data.login, r.data.pin);
        });
      };
    }
  });

  /* ---------- Persetujuan perangkat siswa ---------- */
  App.route('perangkat', {
    title: 'Persetujuan Perangkat', nav: 'perangkat',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:760px;margin:auto"><div class="row between wrap"><div><h1>Persetujuan Perangkat</h1><div class="sm muted">Siswa yang masuk dari HP baru menunggu persetujuan di sini sebelum dapat absen.</div></div><button class="btn sm" id="pr-r">${ic('refresh', 's16')} Muat ulang</button></div><div id="pr-l" class="mt16">${App.skeleton(3, 90)}</div></div>`; el.querySelector('#pr-r').onclick = () => { App.invalidate('perangkat.'); this.show(el); }; },
    show(el) {
      App.get('perangkat.menunggu', {}, { ttl: 10, onData: l => {
        App.setCount && App.setCount('perangkat', l.length);
        el.querySelector('#pr-l').innerHTML = l.length ? '<div class="col">' + l.map(x => `<div class="card" data-id="${x.id}"><div class="row between wrap"><div><b>${esc(x.nama)}</b><div class="sm muted tnum">NIS ${esc(x.nis)} · ${esc(x.kelas)}</div></div><span class="badge b-warn">Menunggu</span></div><div class="sm mt8">${ic('smartphone', 's16')} ${esc(x.perangkat || 'Perangkat baru')} <span class="muted tnum">· ${esc(App.tgl ? App.tgl(String(x.waktu).slice(0, 10), 1) : x.waktu)} ${esc(String(x.waktu).slice(11, 16))}</span></div>
          <div class="row mt16" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn bad sm" data-k="Tolak">Tolak</button><button class="btn sm" data-k="SetujuGanti">Setujui & cabut perangkat lama</button><button class="btn pri sm" data-k="Setuju">Setujui</button></div></div>`).join('') + '</div>' : App.empty('devices', 'Tidak ada permintaan', 'Semua perangkat siswa sudah diproses.');
        el.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
          const id = b.closest('[data-id]').dataset.id, k = b.dataset.k, tolak = k === 'Tolak';
          if (tolak && !(await App.confirm('Tolak perangkat?', 'Siswa tidak dapat absen dari perangkat ini.', { ya: 'Tolak', bahaya: true }))) return;
          await App.busy(b, async () => { const r = await App.write('perangkat.putuskan', { id, keputusan: tolak ? 'Tolak' : 'Setuju', gantiLama: k === 'SetujuGanti' }, { invalidate: ['perangkat.', 'akun.'] }); App.toast(r.success ? 'Tersimpan.' : r.message, r.success ? 'ok' : 'bad'); this.show(el); });
        });
      }, onError: r => el.querySelector('#pr-l').innerHTML = App.empty('error', 'Gagal memuat', r.message) });
    }
  });
})();
