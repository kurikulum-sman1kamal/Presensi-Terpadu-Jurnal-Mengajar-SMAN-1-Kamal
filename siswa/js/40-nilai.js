/* Portal Siswa — nilai saya (hormati NILAI_SISWA_TAMPIL dari server). */
(function () {
  const { ic, esc } = App;
  App.route('nilai', {
    title: 'Nilai Saya', nav: 'nilai',
    render(el) { el.innerHTML = '<div class="sec" id="ns" style="max-width:640px;margin:auto">' + App.skeleton(4, 80) + '</div>'; },
    show(el) {
      App.get('nilai.siswa', {}, { ttl: 60, onData: d => {
        el.querySelector('#ns').innerHTML = `<h1>Nilai Saya</h1><div class="sm muted">Semester ${esc(d.sm)} · ${esc(d.ta)} · KKM ${d.kkm}</div><div class="col mt16">${d.mapel.map(m => `<details class="card"><summary class="row between" style="cursor:pointer;list-style:none"><div><b>${esc(m.mapel)}</b><div class="sm muted">${m.detail.length} penilaian</div></div><div class="row"><b class="tnum" style="font-size:20px;${m.akhir !== null && !m.tuntas ? 'color:var(--bad)' : ''}">${App.fmtNum(m.akhir)}</b>${m.predikat ? `<span class="badge ${m.tuntas ? 'b-ok' : 'b-bad'}">${m.predikat}</span>` : ''}</div></summary><div class="mt8">${m.detail.map(x => `<div class="row between sm" style="padding:6px 0"><span>${esc(x.komponen)}</span><b class="tnum">${App.fmtNum(x.nilai)}</b></div>`).join('') || '<div class="sm muted">Belum ada nilai.</div>'}</div></details>`).join('')}</div>`;
      }, onError: r => { el.querySelector('#ns').innerHTML = App.empty('lock', 'Nilai belum dibuka', r && r.message || 'Nilai belum dibuka oleh sekolah.'); } });
    }
  });
})();
