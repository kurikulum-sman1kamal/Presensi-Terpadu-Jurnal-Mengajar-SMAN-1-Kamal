/* Pembuat halaman rekap kehadiran siswa 5 periode (dipakai BK, Waka, Kepsek). App.rekapRoute(nama, {title, nav, laporan, back}) */
(function () {
  const { ic, esc } = App;
  const P = [['hari', 'Hari ini'], ['minggu', 'Minggu'], ['bulan', 'Bulan'], ['semester', 'Semester'], ['tahun', 'Tahun']];
  App.rekapRoute = function (nama, o) {
    App.route(nama, {
      title: o.title, nav: o.nav || nama, back: !!o.back,
      render(el) { this.p = 'bulan'; this.r = 'SEMUA'; this.q = '';
        el.innerHTML = `<div class="sec" style="max-width:1000px;margin:auto"><div class="row between wrap"><h1>${esc(o.title)}</h1><div class="row"><select class="inp" id="rk-r" style="max-width:170px"><option value="SEMUA">Semua kelas</option></select><button class="btn" id="rk-x">${ic('download')} Unduh</button></div></div><div class="chips" id="rk-c">${P.map(p => `<button class="chip ${p[0] === 'bulan' ? 'on' : ''}" data-p="${p[0]}">${p[1]}</button>`).join('')}</div><input class="inp" id="rk-q" placeholder="Cari nama / NIS" style="max-width:300px"><div id="rk-b">${App.skeleton(4, 60)}</div></div>`;
        el.querySelector('#rk-c').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; this.p = b.dataset.p; el.querySelectorAll('#rk-c .chip').forEach(x => x.classList.toggle('on', x === b)); this.show(el); };
        el.querySelector('#rk-r').onchange = e => { this.r = e.target.value; this.show(el); };
        el.querySelector('#rk-q').oninput = e => { this.q = e.target.value.toLowerCase(); this.draw(el); };
        el.querySelector('#rk-x').onclick = () => App.laporan ? App.laporan.buka('REKAP_KEHADIRAN', { rombel: this.r === 'SEMUA' ? '' : this.r, periode: this.p }) : App.toast('Modul laporan belum tersedia.', 'bad'); },
      draw(el) {
        const d = this.d; if (!d) return; const r = d.ringkas, q = this.q;
        const sel = el.querySelector('#rk-r'); if (sel.options.length === 1) d.rombel.forEach(x => sel.add(new Option(x.nama, x.id)));
        const sis = d.siswa.filter(s => !q || s.nama.toLowerCase().includes(q) || String(s.nis).includes(q));
        el.querySelector('#rk-b').innerHTML = `<div class="sm muted mt8">${esc(d.periode.label)} · ${d.hariEfektif} hari efektif</div><div class="grid g4 keep mt8">${[['Kehadiran', App.fmtNum(r.persen) + '%'], ['Hadir', r.H], ['Izin/Sakit', r.I + r.S], ['Alpa', r.A]].map(a => `<div class="stat"><b class="tnum">${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div>
          ${d.rombel.length > 1 && this.r === 'SEMUA' ? `<div class="card flush mt16">${App.table([{ k: 'nama', t: 'Kelas', fmt: v => `<b>${esc(v)}</b>` }, { k: 'H', t: 'H', r: 1 }, { k: 'T', t: 'T', r: 1 }, { k: 'I', t: 'I', r: 1 }, { k: 'S', t: 'S', r: 1 }, { k: 'A', t: 'A', r: 1 }, { k: 'persen', t: '%', r: 1, fmt: v => App.fmtNum(v) + '%' }], d.rombel, { dense: 1 })}</div>` : ''}
          <div class="card flush mt16">${App.table([{ k: 'nama', t: 'Nama', fmt: (v, s) => `<b>${esc(v)}</b><div class="sm muted tnum">${esc(s.nis)} · ${esc(s.kelas)}</div>` }, { k: 'H', t: 'H', r: 1 }, { k: 'T', t: 'T', r: 1 }, { k: 'I', t: 'I', r: 1 }, { k: 'S', t: 'S', r: 1 }, { k: 'A', t: 'A', r: 1, fmt: v => v ? `<b style="color:var(--bad)">${v}</b>` : v }, { k: 'persen', t: '%', r: 1, fmt: v => App.fmtNum(v) + '%' }], sis, { dense: 1, emptyTitle: 'Tidak ada siswa cocok' })}</div>`;
      },
      show(el) { App.get('rekap.kehadiran', { rombel: this.r, periode: this.p, tgl: App.today() }, { ttl: 60, onData: d => { this.d = d; this.draw(el); } }); }
    });
  };
})();
