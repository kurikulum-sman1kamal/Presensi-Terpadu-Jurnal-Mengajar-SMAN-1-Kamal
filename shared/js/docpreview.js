/* Mesin laporan sisi klien: App.laporan.buka(kode, preset) → form parameter → pratinjau dokumen → unduh DOCX/XLSX/PDF. */
(function () {
  const { ic, esc } = App;
  const L = App.laporan = {};
  const daftar = async () => (await App.get('laporan.daftar', {}, { ttl: 300 })) || [];
  const unduhBlob = (nama, b64, mime) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: mime })); a.download = nama; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  const MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pdf: 'application/pdf' };
  const render = (d, kop) => {
    const b = d.bagian.map(x => x.t === 'p' ? `<p>${esc(x.teks)}</p>` : x.t === 'kv' ? `<div class="mt8">${x.baris.map(r => `<div class="sm"><span class="muted">${esc(r[0])}</span>: <b>${esc(r[1])}</b></div>`).join('')}</div>` : x.t === 'tabel' ? `<div class="tbl-wrap mt8"><table class="tbl dense"><thead><tr>${x.kolom.map(k => `<th>${esc(k.t)}</th>`).join('')}</tr></thead><tbody>${x.baris.map(r => `<tr>${x.kolom.map(k => `<td>${esc(r[k.k] == null ? '' : r[k.k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${x.terpotong ? `<div class="sm muted">Pratinjau menampilkan 60 dari ${x.terpotong} baris; berkas unduhan memuat semuanya.</div>` : ''}` : x.t === 'ttd' ? `<div class="row between mt16 sm" style="align-items:flex-start"><div class="center">${x.kiri ? `${esc(x.kiri.jabatan)}<br><br><br><b>${esc(x.kiri.nama || '')}</b><br>${x.kiri.nip ? 'NIP. ' + esc(x.kiri.nip) : ''}` : ''}</div><div class="center">${esc((x.kota ? x.kota + ', ' : '') + App.tgl(x.tanggal))}<br>${x.kanan ? `${esc(x.kanan.jabatan)}<br><br><br><b>${esc(x.kanan.nama || '')}</b><br>${x.kanan.nip ? 'NIP. ' + esc(x.kanan.nip) : ''}` : ''}</div></div>` : '').join('');
    return `<div class="card" style="background:#fff"><div class="center sm" style="border-bottom:2px solid var(--ink);padding-bottom:8px;margin-bottom:12px"><b>${esc(kop.NAMA_PEMERINTAH || '')}<br>${esc(kop.NAMA_DINAS || '')}</b><br><b style="font-size:16px">${esc(kop.NAMA_SEKOLAH || '')}</b><br>${esc(kop.ALAMAT_SEKOLAH || '')}</div><h3 class="center">${esc(d.judul)}</h3>${b}</div>`;
  };
  async function opsi(p) {
    if (p.tipe === 'rombel') { const r = (await App.get('ref.rombel', {}, { ttl: 300 })) || []; return App.field(p.k, p.label, { select: (p.wajib ? [] : [['', 'Semua kelas']]).concat(r.map(x => [x.id, x.nama])) }); }
    if (p.tipe === 'siswa') { const r = (await App.get('walas.siswa', { rombel: 'SEMUA' }, { ttl: 300 })) || []; return App.field(p.k, p.label, { select: r.map(x => [x.id, x.nama + ' · ' + x.rombel]) }); }
    if (p.tipe === 'guru') { return ''; }
    if (p.tipe === 'periode') return App.field(p.k, p.label, { select: [['hari', 'Hari ini'], ['minggu', 'Minggu ini'], ['bulan', 'Bulan ini'], ['semester', 'Semester'], ['tahun', 'Tahun ajaran']], val: 'bulan' });
    if (p.tipe === 'tanggal') return App.field(p.k, p.label, { type: 'date', val: App.today(), req: !!p.wajib });
    if (p.tipe === 'jam') return App.field(p.k, p.label, { type: 'time', val: '09:00' });
    return App.field(p.k, p.label, { req: !!p.wajib });
  }
  L.buka = async function (kode, preset) {
    preset = preset || {}; const spec = (await daftar()).find(x => x.kode === kode); if (!spec) return App.toast('Laporan tidak tersedia untuk peran Anda.', 'bad');
    const adaPreset = Object.keys(preset).length > 0, tampak = spec.params.filter(p => (preset[p.k] === undefined || preset[p.k] === '') && (p.wajib || !adaPreset)), campur = f => Object.assign({}, preset, f);
    const fields = (await Promise.all(tampak.map(opsi))).join('');
    const m = App.modal(`<div class="col gap12"><div class="row between"><h2>${esc(spec.judul)}</h2><button class="btn icon" data-close>${ic('close')}</button></div><form id="lp-f" class="col gap12">${fields}<button class="btn pri block" ${tampak.length ? '' : 'style="display:none"'}>${ic('visibility')} Pratinjau</button></form><div id="lp-p"></div></div>`, { wide: true, sticky: true });
    const tampilkan = async f => {
      const out = m.querySelector('#lp-p'); out.innerHTML = App.skeleton(3, 80); const r = await App.api('laporan.pratinjau', { kode, params: campur(f) });
      if (!r.success) return out.innerHTML = `<div class="card acc">${esc(r.message)}</div>`;
      out.innerHTML = `<div class="row wrap" style="position:sticky;top:0;background:var(--card);padding:8px 0;z-index:1">${r.data.format.map(f2 => `<button class="btn ${f2 === r.data.format[0] ? 'pri' : ''}" data-f="${f2}">${ic('download')} ${f2.toUpperCase()}</button>`).join('')}</div>${render(r.data.doc, r.data.kop)}`;
      out.querySelectorAll('[data-f]').forEach(b => b.onclick = () => App.busy(b, async () => { const u = await App.api('laporan.unduh', { kode, params: campur(f), format: b.dataset.f }); if (!u.success) return App.toast(u.message, 'bad'); unduhBlob(u.data.nama, u.data.base64, MIME[u.data.format]); App.toast('Dokumen diunduh.', 'ok'); App.invalidate('laporan.'); }));
    };
    m.querySelector('#lp-f').onsubmit = e => { e.preventDefault(); tampilkan(App.formData(e.target)); };
    if (!tampak.length) tampilkan({});
  };
  /* Halaman "Pusat Laporan" & "Ekspor & Unduhan" yang dipakai Waka dan Kepsek. */
  L.halaman = function () {
    App.route('laporan', {
      title: 'Pusat Laporan', nav: 'laporan',
      render(el) { el.innerHTML = `<div class="sec" style="max-width:860px;margin:auto"><h1>Pusat Laporan</h1><div id="lp-l">${App.skeleton(4, 68)}</div></div>`; },
      show(el) { App.get('laporan.daftar', {}, { ttl: 300, onData: d => { const IK = { REKAP_KEHADIRAN: 'fact_check', REKAP_NILAI: 'grading', JURNAL_GURU: 'menu_book', LAPORAN_BK: 'psychology', SURAT_PERINGATAN: 'mail', SURAT_PANGGILAN: 'mail' };
        el.querySelector('#lp-l').innerHTML = '<div class="card flush">' + d.map(x => `<div class="li" data-k="${x.kode}"><div class="ico">${ic(IK[x.kode] || 'description')}</div><div class="grow"><b>${esc(x.judul)}</b><div class="sm muted">${x.format.map(f => f.toUpperCase()).join(' · ')}</div></div>${ic('chevron_right')}</div>`).join('') + '</div>';
        el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => L.buka(b.dataset.k, {})); } }); }
    });
    App.route('ekspor', {
      title: 'Ekspor & Unduhan', nav: 'ekspor',
      render(el) { el.innerHTML = `<div class="sec" style="max-width:900px;margin:auto"><h1>Ekspor & Unduhan</h1><p class="sm muted">Riwayat dokumen yang pernah dibuat. Buat dokumen baru di Pusat Laporan.</p><div id="ek-l">${App.skeleton(4, 52)}</div></div>`; },
      show(el) { App.get('laporan.riwayat', {}, { ttl: 20, onData: d => { el.querySelector('#ek-l').innerHTML = `<div class="card flush">${App.table([{ k: 'waktu', t: 'Waktu', fmt: v => `<span class="tnum sm">${esc(String(v).replace('T', ' '))}</span>` }, { k: 'jenis', t: 'Laporan' }, { k: 'pengguna', t: 'Oleh' }, { k: 'format', t: 'Format', fmt: v => `<span class="badge b-mute">${esc(String(v).toUpperCase())}</span>` }, { k: 'nama', t: 'Berkas' }], d, { dense: 1, emptyTitle: 'Belum ada unduhan' })}</div>`; } }); }
    });
  };
})();
