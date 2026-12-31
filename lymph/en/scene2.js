{
  const X = 60, Y = 100, P = [...PATHS.flow, ...PATHS.flow.filter(f => f[0] !== 'w'), ...PATHS.flow.filter(f => f[0] === 'd')].map(([k, inn, u0, ph, q], i) => {
    const n = q.length / 2, a = [0]; for (let j = 1; j < n; j++) a.push(a[j - 1] + Math.hypot(q[2 * j] - q[2 * j - 2], q[2 * j + 1] - q[2 * j - 1])); return { k, q, a, L: a[inn], T: a[n - 1], ph, i, had: k === 'w' ? i % 4 : 0, z: rnd(.9, 1.1), hold: rnd(8, 60) }
  });
  P.forEach((p, i) => { p.d = p.L * ((i * .618034) % 1) }); for (let i = 0; i < P.length; i += 6) P[i].d = P[i].L + (P[i].T - P[i].L) * Math.random();
  const at = (p, d) => { let a = 0, b = p.a.length - 1; while (b - a > 1) { const m = (a + b) >> 1; p.a[m] <= d ? a = m : b = m } const u = clamp((d - p.a[a]) / (p.a[b] - p.a[a] || 1)); p.j = a; return [lerp(p.q[2 * a], p.q[2 * b], u) - X, lerp(p.q[2 * a + 1], p.q[2 * b + 1], u) - Y] };
  const NC = 17, TX = [[339, 1], [455, 0], [687, 1], [919, 0], [1151, 1], [1383, 0]], YC = 938;
  const xend = e => 1700 - 52 * e, half = (x, e) => { const a = seg(x, 40, 560); return (lerp(30, 106, a) - 18 * Math.max(0, (x - 900) / 800) ** 2) * (1 + .15 * e * a) + 1.5 * Math.sin(x / 80) };
  let fl = 0, wet = 0;
  const LB = [[88, 'Epidermis', '#96466a'], [140, 'Dermis', '#96466a'], [226, 'Lymphatic capillary', '#1e6e38'], [306, 'Precollector', '#1e6e38'], [366, 'Subcutaneous fat', '#8a5a00'], [403, 'Superficial fascia', '#965e14'], [440, 'Arteriole and venule', '#962850'], [476, 'Collecting lymphatic', '#1e6e38'], [600, 'Fascial space', '#a66428'], [768, 'Deep fascia', '#785236'], [838, 'Muscle', '#961e28']];
  SCENES[2] = {
    get w() { return TALL ? 1040 : 1800 }, h: 960, get left() { return TALL ? 760 : 0 },
    title: 'From muscle to skin: flow of interstitial fluid (hypothesis)', skin: false, fast: true,
    hit: [[1404, 186, 58, 3], [1040, 838, 80, 1]],
    say: (e, de, S) => S.sp > 1 ? 'Fast-forward: with each contraction, interstitial fluid flows into the lymphatic capillaries' : e > .5 ? 'Contracting: collagen fibers are pulled, the flaps of the lymphatic capillaries open, and interstitial fluid flows in' : de < -.05 ? 'Relaxing: the flaps close' : 'We think interstitial fluid flows to the lymphatic capillaries of the skin as the muscle moves',
    step(dt, S) {
      const e = S.e, m = S.act, q = S.sp > 1 ? 3 : 1, out = (S.fast ? 140 : 14) * m, inn = (S.fast ? 140 : 60) * m + 12; S.ft += dt; fl += dt * 34 * q; wet += dt * 62 * q;
      for (const p of P) {
        const v = p.k === 'w' ? 1.3 : 1;
        if (p.d < p.L - p.hold) p.d += out * v * dt; else if (p.d < p.L + 16) { if (e > .45) p.d += dt * 190 * q * seg(e, .45, .9); else if (p.d < p.L - 9) p.d += out * .12 * dt } else p.d += inn * dt;
        if (p.d > p.T - 4) { p.d = 0; p.hold = rnd(8, 60) }
      }
    },
    mark(t, S) {
      const mv = seg(S.ft, 1.3, 2.0), al = Math.min(seg(S.ft, 0, .2), seg(S.act, .1, .4)); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
      if (!S.fast) { g.translate(1690, 40); g.beginPath(); g.roundRect(-100, -26, 200, 52, 26); g.fillStyle = '#e8edf6'; g.fill(); g.strokeStyle = '#46526e'; g.lineWidth = 3; g.stroke(); poly([[-76, -12], [-76, 12], [-54, 0]], '#46526e'); g.fillStyle = '#46526e'; g.font = `700 30px ${FONT}`; g.fillText('1× speed', 20, 1) }
      else if (al > 0) {
        const k = lerp(1.25, .36, mv), c = '#e25406'; g.globalAlpha = al; g.translate(lerp(this.left + this.w / 2, 1674, mv), lerp(500, 46, mv)); g.scale(k, k);
        g.beginPath(); g.roundRect(-330, -114, 660, 228, 44); g.fillStyle = '#fff4e4'; g.fill(); g.strokeStyle = c; g.lineWidth = lerp(9, 14, mv); g.stroke();
        g.globalAlpha = al * (.82 + .18 * Math.sin(t * 8)); for (const i of [0, 1]) { const q = -288 + i * 122 + 9 * Math.sin(t * 6); poly([[q, -88], [q, 88], [q + 122, 0]], c) }
        g.globalAlpha = al; g.fillStyle = c; g.font = `800 98px ${FONT}`; g.fillText('Fast', 142, 4)
      }
      g.restore()
    },
    draw(t, S) {
      const e = S.e, x0_ = this.left; g.save(); g.beginPath(); g.rect(0, -4, this.w, 968); g.clip(); g.translate(-x0_, 0); frame('m', e, 0, 0, 1800, 960);
      const xe = xend(e); g.lineCap = 'round';
      for (let n = 0; n < 6; n++) { const [x0, k] = TX[n], xb = n < 5 ? TX[n + 1][0] : xe; for (let m = 0; m < NC; m++) { const v = -.93 + m * 1.86 / (NC - 1), x1 = n < 5 ? xb : xe - 92 * Math.sqrt(1 - v * v) - 4, xa = n ? x0 : x0 + 50 + 34 * Math.sin(m * 2.4); g.beginPath(); for (let i = 0; i <= 4; i++) { const x = lerp(xa, x1, i / 4), y = YC + v * half(x, e); i ? g.lineTo(x - X, y - Y) : g.moveTo(x - X, y - Y) } const dir = k ? 1 : -1; if (e > .08) { g.setLineDash([5, 17]); g.lineDashOffset = dir * wet + m * 9; g.strokeStyle = `rgba(86,184,248,${.95 * e})`; g.lineWidth = 5; g.stroke() } g.setLineDash([4, 32]); g.lineDashOffset = dir * fl + m * 13 + n * 7; g.strokeStyle = '#c80c1e'; g.lineWidth = 4.6; g.stroke();
        if (e < .92) for (let i = 0; i < 5; i++) { const u = ((i * .2 + m * .137 + n * .07) % 1) * .9 + .05, x = lerp(xa, x1, u); spr('d', x - X, YC + v * half(x, e) + (i % 2 ? 6 : -6) * (1 - e) - Y, 8, 1 - e) } } }
      g.setLineDash([]); g.lineCap = 'butt';
      for (const p of P) { const [x, y] = at(p, p.d); if (x < 2 || x > 1798) continue; const ins = p.d > p.L, r = (ins ? 5.2 : 9.5) * p.z, b = ins ? 0 : 1.6 * Math.sin(t * 1.4 + p.ph), q = p.k === 'w' ? at(p, p.d + 14) : null, al = seg(p.d, 0, 30); bit(p.k, x + b, y + b * .6, r, p.i, al, t, q ? Math.atan2(q[1] - y, q[0] - x) : 0, p.had) }
      for (const [y, s, c] of LB) if (SC > .52 || /ymph|Precoll|Muscle|Epidermis/.test(s)) tag(x0_ + 12, y, s, c, { z: 20 });
      for (const x of [560, 900, 1240]) { g.globalAlpha = .30 + .55 * S.act; arrow(x, 716, x, 566, '#125cd6', 26); g.globalAlpha = 1 }
      for (const [x, y, r, k] of this.hit) { ell(x, y, r, r, null, '#fff', 9); ell(x, y, r, r, null, '#162448', 4); tag(x, y + (k === 3 ? -r - 26 : r - 104 - r), k === 3 ? 'See ③' : 'See ①', '#fff', { z: 22, al: 'c', bg: '#162448', bd: '#fff' }) }
      this.mark(t, S);
      g.restore()
    }
  }
}
