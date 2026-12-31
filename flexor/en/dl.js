{
  document.body.insertAdjacentHTML('beforeend', `<dialog id="dl" aria-labelledby="dlT"><h2 id="dlT">Download the app</h2><p>Works offline, videos included. Free, about 15 MB.</p>
<div class="dl2"><section><h3>Mac</h3><button id="dl_mac">Download for Mac</button><ol><li>Open the zip and move the app to your Applications folder</li><li>Open the app</li><li>If macOS blocks it, go to System Settings → Privacy &amp; Security → Open Anyway</li></ol></section>
<section><h3>Windows</h3><button id="dl_win">Download for Windows</button><ol><li>Right-click the zip and choose Extract All</li><li>Open the app inside the folder</li><li>If you see “Windows protected your PC”, choose More info → Run anyway</li></ol></section></div>
<p id="dlNote" role="status"></p><button id="dlX">Close</button></dialog>`);
  const $ = i => document.getElementById(i), B = $('bDl'), D = $('dl');
  const CT = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n });
  const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 };
  function zip(files) {
    const out = [], cen = [], te = new TextEncoder; let off = 0, cl = 0; const d = new Date, tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dt = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    for (const f of files) {
      const nm = te.encode(f.name), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), n = f.data.length;
      const put = (v, o) => { v.setUint16(o, 0x800, true); v.setUint16(o + 2, 0, true); v.setUint16(o + 4, tm, true); v.setUint16(o + 6, dt, true); v.setUint32(o + 8, f.crc, true); v.setUint32(o + 12, n, true); v.setUint32(o + 16, n, true); v.setUint16(o + 20, nm.length, true) };
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); put(h, 6); out.push(h.buffer, nm, f.data);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 0x0314, true); c.setUint16(6, 20, true); put(c, 8); c.setUint32(38, ((0o100000 | f.mode) << 16) >>> 0, true); c.setUint32(42, off, true); cen.push(c.buffer, nm);
      off += 30 + nm.length + n; cl += 46 + nm.length
    }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
    return new Blob([...out, ...cen, e.buffer], { type: 'application/zip' })
  }
  let busy = false;
  async function get(os, btn) {
    if (busy) return; busy = true; const note = $('dlNote'), label = btn.textContent; let pc = -1; note.textContent = '';
    try {
      const L = await (await fetch('shell/list.json?' + Date.now())).json(), A = L[os], total = A.files.reduce((s, f) => s + f.size, 0), done = []; let got = 0;
      const step = n => { got += n; const p = Math.floor(100 * got / total); if (p !== pc) { pc = p; btn.textContent = `Preparing ${p}%` } };
      for (const f of A.files) {
        const r = await fetch(`${f.src}?v=${f.crc}`); if (!r.ok) throw Error(f.src); const data = new Uint8Array(f.size), rd = r.body.getReader(); let o = 0;
        for (; ;) { const { done: end, value } = await rd.read(); if (end) break; if (o + value.length > f.size) throw Error(f.src); data.set(value, o); o += value.length; step(value.length) }
        if (o !== f.size || crc(data) !== f.crc) throw Error(f.src); done.push({ name: f.name, data, crc: f.crc, mode: f.mode })
      }
      const u = URL.createObjectURL(zip(done)), a = document.createElement('a'); a.href = u; a.download = A.zip; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      note.textContent = `Downloaded “${A.zip}”.`
    } catch (e) { console.error(e); note.textContent = 'The download did not finish. Please press the button again.' }
    btn.textContent = label; busy = false
  }
  if (location.protocol === 'file:') B.style.display = 'none'; B.onclick = () => D.showModal(); $('dlX').onclick = () => D.close(); D.onclick = e => { if (e.target === D) D.close() };
  for (const os of ['mac', 'win']) $('dl_' + os).onclick = e => get(os, e.currentTarget);
  if (location.hash === '#download') D.showModal()
}
