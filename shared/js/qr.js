/* qr.js — App.qr.svg(teks,{size}) pembangkit QR (vendor qrcode-generator) · App.qr.scan(videoEl,onKode) pemindai kamera (BarcodeDetector → fallback jsQR). */
(function () {
  const J = () => window.jsQR, G = () => window.qrcode;
  App.qr = {
    svg(text, o) { o = o || {}; const q = G()(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), s = o.size || 240, c = s / (n + 4); let p = ''; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) p += `M${(k + 2) * c} ${(r + 2) * c}h${c}v${c}h-${c}z`; return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" role="img" aria-label="Kode QR" style="background:#fff;border-radius:12px;max-width:100%;height:auto"><path d="${p}" fill="#0F172A"/></svg>`; },
    /** Mulai pindai; kembalikan {stop()}. onKode dipanggil sekali per kode unik (jeda 1,5 dtk). */
    async scan(video, onKode, onError) {
      let stream, stopped = false;
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 960 } }, audio: false }); } catch (e) { onError && onError(e); return { stop() { } }; }
      video.srcObject = stream; video.setAttribute('playsinline', ''); await video.play().catch(() => { });
      const det = 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['qr_code'] }) : null, cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }); let last = '', lastT = 0;
      const tick = async () => {
        if (stopped) return;
        if (video.readyState >= 2) { let val = null;
          try { if (det) { const r = await det.detect(video); if (r.length) val = r[0].rawValue; } else if (J()) { const w = 480, h = Math.round(video.videoHeight * w / (video.videoWidth || 1)) || 360; cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h); const r = J()(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); if (r) val = r.data; } } catch (e) { }
          if (val && (val !== last || Date.now() - lastT > 1500)) { last = val; lastT = Date.now(); onKode(val); } }
        setTimeout(() => requestAnimationFrame(tick), 120);
      };
      tick();
      return { stop() { stopped = true; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; } };
    }
  };
})();

/* App.qrBoard(el,{judul,sub}) — papan QR dinamis layar besar (proyektor/kios): QR + kode 6 digit + hitung mundur, menyegar otomatis. Kembalikan {stop()}. */
App.qrBoard = function (el, o) {
  o = o || {}; let timer, alive = true, data = null;
  el.innerHTML = `<div class="center" style="max-width:560px;margin:auto"><h1>${App.esc(o.judul || 'QR Absen Siswa')}</h1><p class="muted">${App.esc(o.sub || 'Pindai dengan aplikasi Presensi Siswa')}</p><div id="qb-qr" class="mt16" style="display:grid;place-items:center">${App.skeleton(1, 280)}</div><div class="mt16 muted sm">Kode manual</div><div id="qb-k" class="tnum" style="font:600 44px/52px var(--font-head);letter-spacing:.12em">······</div><div class="prog mt16"><i id="qb-p" style="width:100%;transition:width 1s linear"></i></div><div class="sm muted mt8" id="qb-t"></div></div>`;
  async function muat() { if (!alive) return; const r = await App.api('pres.qr', {}, { quiet: true, retry: 1 }); if (!r.success) { el.querySelector('#qb-t').textContent = r.message || 'Gagal memuat QR'; timer = setTimeout(muat, 4000); return; } data = r.data; data.t0 = Date.now(); el.querySelector('#qb-qr').innerHTML = App.qr.svg(data.kode, { size: Math.min(340, Math.floor(innerWidth - 64)) }); el.querySelector('#qb-k').textContent = data.kode6.replace(/(\d{3})(\d{3})/, '$1 $2'); tick(); }
  function tick() { if (!alive || !data) return; const sisa = Math.max(0, data.sisa - Math.floor((Date.now() - data.t0) / 1000)); el.querySelector('#qb-p').style.width = (sisa / data.ttl * 100) + '%'; el.querySelector('#qb-t').textContent = 'Diperbarui otomatis dalam ' + sisa + ' dtk'; if (sisa <= 1) { data = null; muat(); return; } timer = setTimeout(tick, 1000); }
  muat(); return { stop() { alive = false; clearTimeout(timer); } };
};
