/* charts.js — grafik SVG flat (tanpa bayangan/gradien), responsif, warna dari CSS variable.
   App.chart.bar(el,{labels,series:[{name,data,color?}],stack?,h?,fmt?}) · line(el,{labels,series,h?,fmt?,min?,max?}) · donut(el,{items:[{label,value,color?}],center?}) · spark(vals,w,h) → string SVG */
(function () {
  const PAL = ['var(--acc)', '#15803D', '#0369A1', '#FACC15', '#B91C1C', '#64748B', '#7C3AED', '#0891B2'];
  const nice = m => { if (m <= 0) return 1; const e = Math.pow(10, Math.floor(Math.log10(m))), f = m / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };
  function frame(el, h, draw) { const w = Math.max(240, el.clientWidth || 320); el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" style="display:block;overflow:visible">${draw(w, h)}</svg>`; }
  const axis = (w, h, pl, pb, pt, max, fmt) => { let o = ''; for (let i = 0; i <= 4; i++) { const y = pt + (h - pb - pt) * (1 - i / 4); o += `<line x1="${pl}" x2="${w}" y1="${y}" y2="${y}" stroke="var(--hair)"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${fmt(max * i / 4)}</text>`; } return o; };
  const legend = s => s.length > 1 ? `<div class="row wrap sm" style="margin-top:6px">${s.map((x, i) => `<span class="row gap4"><i style="width:10px;height:10px;border-radius:3px;background:${x.color || PAL[i % PAL.length]}"></i>${App.esc(x.name || '')}</span>`).join('')}</div>` : '';
  App.chart = {
    bar(el, o) {
      const h = o.h || 200, fmt = o.fmt || (v => App.fmtNum(v, 0)), n = o.labels.length, S = o.series;
      const max = nice(Math.max(1, ...(o.stack ? o.labels.map((_, i) => S.reduce((a, s) => a + (+s.data[i] || 0), 0)) : S.flatMap(s => s.data.map(Number)))));
      frame(el, h, (w, h) => { const pl = 34, pb = 22, pt = 8, cw = (w - pl) / n, bw = Math.min(36, cw * .7 / (o.stack ? 1 : S.length)); let g = axis(w, h, pl, pb, pt, max, fmt);
        o.labels.forEach((l, i) => { const x0 = pl + cw * i + cw / 2; let acc = 0; S.forEach((s, k) => { const v = +s.data[i] || 0, bh = (h - pb - pt) * v / max, x = o.stack ? x0 - bw / 2 : x0 - bw * S.length / 2 + bw * k, y = o.stack ? h - pb - acc - bh : h - pb - bh; acc += bh; g += `<rect x="${x}" y="${y}" width="${bw - 2}" height="${Math.max(0, bh)}" rx="4" fill="${s.color || PAL[k % PAL.length]}"><title>${App.esc(l)} — ${App.esc(s.name || '')}: ${fmt(v)}</title></rect>`; });
          g += `<text x="${x0}" y="${h - 6}" text-anchor="middle" font-size="10" fill="var(--muted)">${App.esc(l)}</text>`; }); return g; });
      el.insertAdjacentHTML('beforeend', legend(S));
    },
    line(el, o) {
      const h = o.h || 200, fmt = o.fmt || (v => App.fmtNum(v, 0)), S = o.series, all = S.flatMap(s => s.data.map(Number).filter(v => !isNaN(v)));
      const min = o.min != null ? o.min : 0, max = o.max != null ? o.max : nice(Math.max(1, ...all)), n = o.labels.length;
      frame(el, h, (w, h) => { const pl = 34, pb = 22, pt = 8, cw = (w - pl - 8) / Math.max(1, n - 1), Y = v => pt + (h - pb - pt) * (1 - (v - min) / ((max - min) || 1)); let g = axis(w, h, pl, pb, pt, max, fmt);
        S.forEach((s, k) => { const c = s.color || PAL[k % PAL.length], pts = s.data.map((v, i) => [pl + cw * i, Y(+v)]); g += `<polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => p.join(',')).join(' ')}"/>` + pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--card)" stroke="${c}" stroke-width="2"><title>${App.esc(o.labels[i])}: ${fmt(s.data[i])}</title></circle>`).join(''); });
        const step = Math.ceil(n / 8); o.labels.forEach((l, i) => { if (i % step === 0) g += `<text x="${pl + cw * i}" y="${h - 6}" text-anchor="middle" font-size="10" fill="var(--muted)">${App.esc(l)}</text>`; }); return g; });
      el.insertAdjacentHTML('beforeend', legend(S));
    },
    donut(el, o) {
      const tot = o.items.reduce((a, x) => a + (+x.value || 0), 0) || 1, R = 54, r = 36, cx = 60, cy = 60; let a0 = -Math.PI / 2, g = '';
      o.items.forEach((x, i) => { const v = +x.value || 0; if (!v) return; const a1 = a0 + Math.PI * 2 * v / tot - (o.items.length > 1 ? .02 : 0), big = a1 - a0 > Math.PI ? 1 : 0, P = (rr, a) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
        const [x0, y0] = P(R, a0), [x1, y1] = P(R, a1), [x2, y2] = P(r, a1), [x3, y3] = P(r, a0); g += `<path d="M${x0} ${y0}A${R} ${R} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${big} 0 ${x3} ${y3}Z" fill="${x.color || PAL[i % PAL.length]}"><title>${App.esc(x.label)}: ${App.fmtNum(v, 0)}</title></path>`; a0 += Math.PI * 2 * v / tot; });
      el.innerHTML = `<div class="row gap16 wrap"><svg viewBox="0 0 120 120" width="120" height="120" role="img">${g}<text x="60" y="64" text-anchor="middle" font-size="15" font-weight="600" fill="var(--ink)">${App.esc(o.center != null ? o.center : '')}</text></svg><div class="col sm" style="gap:6px">${o.items.map((x, i) => `<span class="row gap4"><i style="width:10px;height:10px;border-radius:3px;background:${x.color || PAL[i % PAL.length]}"></i>${App.esc(x.label)} <b class="tnum">${App.fmtNum(x.value, 0)}</b></span>`).join('')}</div></div>`;
    },
    spark(v, w, h, c) { w = w || 80; h = h || 24; if (!v.length) return ''; const mx = Math.max(...v), mn = Math.min(...v), d = v.map((x, i) => [i * (w - 2) / Math.max(1, v.length - 1) + 1, h - 2 - (h - 4) * (x - mn) / ((mx - mn) || 1)]); return `<svg width="${w}" height="${h}"><polyline fill="none" stroke="${c || 'var(--acc)'}" stroke-width="2" points="${d.map(p => p.join(',')).join(' ')}"/></svg>`; },
    PAL
  };
})();
