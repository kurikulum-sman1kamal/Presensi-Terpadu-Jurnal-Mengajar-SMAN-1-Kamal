/* Portal Guru — penilaian: daftar mapel, grid input, rekap. Layar Stitch penilaian. */
(function () {
  const { ic, esc } = App, kk = () => Number((App.state.config || {}).KKM) || 75;
  const warna = n => n === null || n === '' || n === undefined ? '' : n < kk() ? 'color:var(--bad)' : '';

  App.route('nilai', {
    title: 'Penilaian', nav: 'nilai',
    render(el) { el.innerHTML = `<div class="sec" style="max-width:760px;margin:auto"><div class="row between"><h1>Penilaian</h1><span class="badge b-mute" id="nl-k"></span></div><div id="nl-l">${App.skeleton(3, 72)}</div></div>`; },
    show(el) {
      App.get('nilai.mapel', {}, { ttl: 60, onData: d => {
        el.querySelector('#nl-k').textContent = 'KKM ' + d.kkm;
        el.querySelector('#nl-l').innerHTML = d.item.length ? '<div class="card flush">' + d.item.map(x => `<div class="li" style="cursor:default"><div class="ico">${ic('edit_note')}</div><div class="grow"><b>${esc(x.mapel)} · ${esc(x.kelas)}</b><div class="sm muted">${x.terisi} nilai tercatat</div></div><button class="btn sm" data-go="nilai-rekap/${encodeURIComponent(x.idRombel + '|' + x.mapel)}">Rekap</button><button class="btn pri sm" data-go="nilai-input/${encodeURIComponent(x.idRombel + '|' + x.mapel)}">Input</button></div>`).join('') + '</div><p class="sm muted mt16">Bobot: ' + Object.keys(d.bobot).map(k => k + ' ' + d.bobot[k] + '%').join(' · ') + '</p>' : App.empty('edit_note', 'Belum ada mapel', 'Anda belum memiliki jadwal mengajar.');
      } });
    }
  });

  /* ---------- Grid input ---------- */
  App.route('nilai-input/:id', {
    title: 'Input Nilai', back: true, nav: 'nilai', perKey: true,
    render(el) { el.innerHTML = '<div class="sec" id="ni" style="max-width:980px;margin:auto">' + App.skeleton(4, 64) + '</div>'; },
    show(el, ctx) {
      const [rb, mp] = decodeURIComponent(ctx.args[0]).split('|'); const st = this.st = this.st || {}; const kom = st[ctx.args[0]];
      const muat = k => App.get('nilai.grid', { idRombel: rb, mapel: mp, komponen: k }, { ttl: 5, onData: d => this.gambar(el, d, rb, mp) });
      muat(kom);
    },
    gambar(el, d, rb, mp) {
      const nilaiIni = {}; const K = d.komponen[0] || {};
      const pilih = `<select class="inp" id="ni-k">${d.semuaKomponen.map(k => `<option value="${esc(k.kode)}" ${k.kode === K.kode ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select>`;
      el.querySelector('#ni').innerHTML = `<div class="row between wrap"><div><h1>${esc(mp)}</h1><div class="sm muted">${esc(rb)} · KKM ${d.kkm}</div></div><div class="row">${pilih}<button class="btn pri" id="ni-s">${ic('save')} Simpan</button></div></div>
        ${K.terkunci ? `<div class="card acc mt8">${ic('lock')} Periode penilaian ini dikunci Waka Kurikulum.</div>` : ''}
        <div class="card flush mt16"><div class="tbl-wrap"><table class="tbl dense"><thead><tr><th>No</th><th>Nama</th><th class="c">Nilai</th><th class="c">Remedial</th><th class="r">Akhir</th></tr></thead><tbody>${d.siswa.map((s, i) => { const v = s.nilai[0] || { n: '', r: '' }; return `<tr data-id="${s.id}"><td class="tnum">${i + 1}</td><td><b>${esc(s.nama)}</b><div class="sm muted tnum">${esc(s.nis)}</div></td><td class="c"><input class="inp tnum nl-n" inputmode="decimal" style="width:76px;text-align:center" value="${v.n}" ${K.terkunci ? 'disabled' : ''}></td><td class="c"><input class="inp tnum nl-r" inputmode="decimal" style="width:76px;text-align:center" value="${v.r}" ${K.terkunci ? 'disabled' : ''}></td><td class="r tnum" style="${warna(s.akhir)}"><b>${App.fmtNum(s.akhir)}</b></td></tr>`; }).join('')}</tbody></table></div></div>`;
      el.querySelector('#ni-k').onchange = e => { this.st[encodeURIComponent(rb + '|' + mp)] = [e.target.value]; App.get('nilai.grid', { idRombel: rb, mapel: mp, komponen: [e.target.value] }, { ttl: 5, onData: x => this.gambar(el, x, rb, mp) }); };
      el.querySelectorAll('.nl-n,.nl-r').forEach(i => i.oninput = () => { const v = i.value.replace(',', '.'); i.style.borderColor = v !== '' && (isNaN(v) || v < 0 || v > 100) ? 'var(--bad)' : ''; });
      el.querySelector('#ni-s').onclick = e => App.busy(e.currentTarget, async () => {
        const nilai = [...el.querySelectorAll('tbody tr')].map(tr => ({ idSiswa: tr.dataset.id, nilai: tr.querySelector('.nl-n').value.replace(',', '.'), remedial: tr.querySelector('.nl-r').value.replace(',', '.') }));
        const r = await App.write('nilai.simpan', { idRombel: rb, mapel: mp, komponen: K.kode, nilai }, { invalidate: ['nilai.'], label: 'Nilai ' + mp });
        if (!r.success) return App.toast(r.message, 'bad'); App.toast(r.queued ? 'Disimpan offline, akan dikirim saat tersambung.' : r.message, 'ok');
      });
    }
  });

  /* ---------- Rekap ---------- */
  App.route('nilai-rekap/:id', {
    title: 'Rekap Nilai', back: true, nav: 'nilai', perKey: true,
    render(el) { el.innerHTML = '<div class="sec" id="nr" style="max-width:980px;margin:auto">' + App.skeleton(4, 64) + '</div>'; },
    show(el, ctx) {
      const [rb, mp] = decodeURIComponent(ctx.args[0]).split('|');
      App.get('nilai.rekap', { idRombel: rb, mapel: mp }, { ttl: 30, onData: d => {
        const r = d.ringkas;
        el.querySelector('#nr').innerHTML = `<div class="row between wrap"><div><h1>Rekap ${esc(mp)}</h1><div class="sm muted">${esc(rb)} · KKM ${d.kkm}</div></div><button class="btn" id="nr-x">${ic('download')} Unduh XLSX</button></div>
          <div class="grid g4 keep mt16">${[['Rata-rata', App.fmtNum(r.rata)], ['Tuntas', r.tuntas], ['Belum tuntas', r.belum], ['Tertinggi / terendah', App.fmtNum(r.tertinggi, 0) + ' / ' + App.fmtNum(r.terendah, 0)]].map(a => `<div class="stat"><b class="tnum">${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div>
          <div class="card flush mt16">${App.table([{ k: 'nama', t: 'Nama', fmt: (v, s) => `<b>${esc(v)}</b><div class="sm muted tnum">${esc(s.nis)}</div>` }, { k: 'UH', t: 'UH', r: 1, fmt: App.fmtNum }, { k: 'Tugas', t: 'Tugas', r: 1, fmt: App.fmtNum }, { k: 'ASTS', t: 'ASTS', r: 1, fmt: App.fmtNum }, { k: 'ASAS', t: 'ASAS/ASAT', r: 1, fmt: App.fmtNum }, { k: 'akhir', t: 'Akhir', r: 1, fmt: (v, s) => `<b style="${warna(v)}">${App.fmtNum(v)}</b>` }, { k: 'predikat', t: 'Pred.', c: 1, fmt: v => v || '–' }].concat(d.siswa.some(s => s.rank) ? [{ k: 'rank', t: 'Rank', r: 1 }] : []), d.siswa, { dense: 1 })}</div>`;
        el.querySelector('#nr-x').onclick = () => App.laporan ? App.laporan.buka('REKAP_NILAI', { idRombel: rb, mapel: mp }) : App.toast('Modul laporan belum tersedia.', 'bad');
      } });
    }
  });
})();
