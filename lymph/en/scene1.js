{
  const R = 470, LX = 1300, LY = 500, CY = 90, SRC = [500, 748, 30];
  const JT = [-330, -20, 290], JB = [-175, 135, 430], TH = 42, GL = 26;
  const geo = e => { const hl = 96 - 12 * e, gap = 116 - 50 * e; return { hl, gap, wall: hl + TH, fib: hl + TH + gap, fa: -318 - 14 * e } };
  const near = (x, a) => a.reduce((p, q) => Math.abs(q - x) < Math.abs(p - x) ? q : p);
  const W = [], N = 150;
  for (let i = 0; i < N; i++) W.push({ st: 'gap', x: rnd(-470, 470), sg: i % 2 ? 1 : -1, d: Math.random(), y0: Math.random() < .5 ? 1 : 0, age: rnd(0, 6), u: 0, i });
  for (let i = 0; i < 46; i++) W.push({ st: 'lum', x: rnd(-520, 520), v: rnd(-.8, .8), i: N + i, y0: 0 });
  const FIB = []; { const r = seeded(7); for (let i = 0; i < 34; i++) FIB.push([-500 + r() * 1000, r(), 60 + r() * 110, r() * 6, i % 2 ? 1 : -1]) }
  const PR = []; { const r = seeded(3); for (let i = 0; i < 40; i++) PR.push([r(), r() * 1.6 - .8, i]) }
  let cnt = 0, inN = 0, outN = 0, conc = .2, flow = 0, wt = -1, side = 1, pe = 0;
  SCENES[1] = {
    get w() { return TALL ? 1000 : 1800 }, get h() { return TALL ? 1440 : 1000 }, title: 'Inside the muscle: water exchange with capillaries (hypothesis)', skin: false, fast: false,
    say: (e, de) => de > .05 ? 'Contracting: interstitial water enters the capillary. About 10% leaves the fascia' : de < -.05 ? 'Relaxing: fresh water comes out of the capillary' : e > .5 ? 'Contracted: pressure inside the muscle is high' : 'We think water moves in and out as the muscle moves',
    step(dt, S) {
      const e = S.e; flow += dt;
      const gap = W.filter(p => p.st === 'gap'), want = Math.round(lerp(128, 38, e));
      if (gap.length > want && S.de > .02) for (let n = Math.min(3, gap.length - want); n--;) {
        const esc = cnt % 10 === 9, c = gap.filter(p => p.st === 'gap' && (!esc || p.sg < 0)); if (!c.length) break; cnt++;
        const p = c.reduce((a, b) => { const k = q => esc ? -q.d : Math.abs(near(q.x, q.sg < 0 ? JT : JB) - q.x) - q.age * 8; return k(b) < k(a) ? b : a });
        p.st = esc ? 'esc' : 'in'; p.u = 0; p.fx = p.x; p.fd = p.d; p.dv = p.sg * rnd(.05, .9); p.ox = rnd(30, 170); if (esc) { outN++; p.y0 = 1 } else inN++; p.y0 = 1
      }
      if (gap.length < want && S.de < -.02) for (let n = Math.min(3, want - gap.length); n--;) {
        const c = W.filter(p => p.st === 'lum' && Math.abs(p.x) < 460); if (!c.length) break; const p = pick(c); p.sg = side = -side; p.st = 'out'; p.u = 0; p.fx = p.x; p.fv = p.v; p.y0 = 0; p.tx = clamp(near(p.x, p.sg < 0 ? JT : JB) + rnd(-150, 150), -470, 470); p.d = rnd(.1, .95)
      }
      conc = clamp(conc + (S.de > .02 ? dt * .9 : S.de < -.02 ? -dt * 1.5 : 0), .12, 1);
      for (const p of W) {
        if (p.st === 'gap') { p.age += dt; if (p.age > 2.6) p.y0 = 1; p.x += Math.sin(flow * .8 + p.i) * 3 * dt }
        else if (p.st === 'lum') { p.x += dt * (74 + 60 * S.act); if (p.x > 520) { p.x = -520; p.y0 = 0; p.v = rnd(-.8, .8) } }
        else { p.u += dt / (p.st === 'esc' ? 2.2 : 1.05); if (p.u >= 1) { if (p.st === 'in') { p.st = 'lum'; p.x = p.ex; p.v = p.dv; } else if (p.st === 'out') { p.st = 'gap'; p.x = p.tx; p.age = 0 } else { p.st = 'lum'; p.x = -520; p.y0 = 0; p.v = rnd(-.8, .8) } } }
      }
      while (W.filter(p => p.st === 'lum').length > 190) W.splice(W.findIndex(p => p.st === 'lum'), 1);
      if (W.filter(p => p.st === 'lum').length < 40) W.push({ st: 'lum', x: -520, v: rnd(-.8, .8), i: Math.floor(rnd(0, 999)), y0: 0 });
      if (pe > .5 && e <= .5 && wt < 0) wt = 0; pe = e; if (wt >= 0) { wt += dt / 4.2; if (wt > 1) wt = -1 }
    },
    draw(t, S) {
      const e = S.e; if (TALL) return this.tall(t, S);
      g.save(); g.beginPath(); g.rect(40, 580, 770, 260); g.clip(); frame('m', e, 40, 650, 1740, 306, 40, 590, 770, 135 * 1.75); g.restore();
      tag(40, 560, 'Muscle', '#961e28', { z: 28 });
      const tot = inN + outN, k = tot ? inN / tot : .9; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#162448'; g.font = `700 ${fs(26)}px ${FONT}`; g.fillText('Where the water goes on contraction', 40, 190);
      g.fillStyle = '#ffcf33'; g.fillRect(40, 214, 620 * k, 54); g.fillStyle = '#125cd6'; g.fillRect(40 + 620 * k, 214, 620 * (1 - k), 54);
      g.fillStyle = '#7a5200'; g.font = `700 ${fs(25)}px ${FONT}`; const z = fs(25), y1 = 268 + z * 1.6, y2 = y1 + z * 1.6, y3 = Math.max(440, y2 + z * 1.6); g.fillText('Back to capillaries: about 90%', 40, y1); g.fillStyle = '#125cd6'; g.fillText(SC < .4 ? 'Out of the fascia: about 10%' : 'Out of the fascia (compartment): about 10%', 40, y2);
      g.fillStyle = '#162448'; g.fillText('Muscle pressure', 40, y3); g.fillStyle = '#e8ecf5'; g.fillRect(40, y3 + 18, 620, 26); g.fillStyle = '#c41422'; g.fillRect(40, y3 + 18, 620 * (.12 + .82 * e), 26);
      lens(LX, LY, R, SRC, () => this.inside(t, S))
    },
    tall(t, S) {
      const e = S.e, tot = inN + outN, k = tot ? inN / tot : .9, z = fs(25), tx = (s, x, y, c, al = 'left') => { g.fillStyle = c; g.textAlign = al; g.textBaseline = 'alphabetic'; g.font = `700 ${z}px ${FONT}`; g.fillText(s, x, y) };
      tx('Where the water goes on contraction', 20, 36, '#162448'); g.fillStyle = '#ffcf33'; g.fillRect(20, 54, 960 * k, 44); g.fillStyle = '#125cd6'; g.fillRect(20 + 960 * k, 54, 960 * (1 - k), 44);
      tx('To capillaries: about 90%', 20, 140, '#7a5200'); tx('Out of fascia: about 10%', 980, 140, '#125cd6', 'right');
      tx('Muscle pressure', 20, 200, '#162448'); g.fillStyle = '#e8ecf5'; g.fillRect(340, 174, 640, 28); g.fillStyle = '#c41422'; g.fillRect(340, 174, 640 * (.12 + .82 * e), 28);
      frame('m', e, 40, 650, 1740, 306, 150, 222, 780, 239); tag(20, 256, 'Muscle', '#961e28');
      lens(500, 958, R, [616, 382, 30], () => this.inside(t, S))
    },
    inside(t, S) {
      const e = S.e, q = geo(e), Y = v => CY + v, r = (y0, y1, c) => { g.fillStyle = c; g.fillRect(-R, Math.min(y0, y1), R * 2, Math.abs(y1 - y0)) };
      r(-R, R, '#f8f0d8'); r(-R, q.fa, '#eef5fb');
      for (const sg of [-1, 1]) { const a = Y(sg * q.fib), b = sg < 0 ? q.fa + 52 : R; r(a, b, '#cf5a5c'); r(lerp(a, b, .18), lerp(a, b, .42), '#dd7672'); const gp = 40 - 9 * e; for (let x = -R - (flow * 0); x < R; x += gp) { g.fillStyle = 'rgba(120,28,38,.30)'; g.fillRect(x, Math.min(a, b), 7, Math.abs(b - a)) } line([[-R, a], [R, a]], '#8c2c34', 3); if (sg < 0) line([[-R, b], [R, b]], '#8c2c34', 3) }
      r(q.fa - 24, q.fa, '#f0d696'); line([[-R, q.fa], [R, q.fa]], '#b4904c', 3); line([[-R, q.fa - 24], [R, q.fa - 24]], '#b4904c', 3);
      for (const [x, d, L, ph, sg] of FIB) { const y = Y(sg * (q.wall + 8 + d * (q.gap - 16))); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L * .3, y - 9 * Math.sin(ph), x + L * .7, y + 9 * Math.cos(ph), x + L, y + 4); g.strokeStyle = '#d4b27c'; g.lineWidth = 2.6; g.stroke() }
      r(Y(-q.hl), Y(q.hl), '#fbdcd8'); for (const sg of [-1, 1]) r(Y(sg * q.hl), Y(sg * (q.hl - GL)), '#d8efdc');
      g.beginPath(); for (let x = -R; x < R; x += 9) for (const sg of [-1, 1]) { const w = 3 * Math.sin(t * 3 + x * .05); g.moveTo(x, Y(sg * q.hl)); g.lineTo(x + w + 3, Y(sg * (q.hl - GL * .55))); g.lineTo(x + w - 2, Y(sg * (q.hl - GL))) } g.strokeStyle = '#4a9d62'; g.lineWidth = 2; g.stroke();
      for (const [J, sg] of [[JT, -1], [JB, 1]]) { const E = [-620, ...J, 700]; for (let i = 0; i < E.length - 1; i++) { const a = E[i] + 7, b = E[i + 1] - 7, y0 = Y(sg * q.hl), y1 = Y(sg * q.wall), f = 15; poly([[a + f, y0], [b - f, y0], [b, lerp(y0, y1, .45)], [b - 4, y1], [a + 4, y1], [a, lerp(y0, y1, .45)]], '#f0a09a', '#a8323c', 3); ell((a + b) / 2, (y0 + y1) / 2, Math.min(64, (b - a) * .28), 11, '#cb5c6c', '#a03a4c', 2) }
        for (const x of J) { for (const s of [-1, 1]) ell(x + s * 8, Y(sg * (q.hl + TH * .48)), 6, 10, '#6a1c34'); const n = Math.round(conc * 9); for (let i = 0; i < n; i++) spr('p' + i % 4, x + ((i * 7) % 5 - 2) * 6.5, Y(sg * (q.hl + 3 + Math.floor(i / 4) * -9)), 8) } }
      const lx = (u, v) => ((u * 1040 + flow * v) % 1040) - 520;
      for (const [u, v, i] of PR) spr('p' + i % 4, lx(u, 80), Y(v * (q.hl - GL - 8)), 9);
      for (let i = 0; i < 6; i++) { const x = lx(i / 6, 96), y = Y(16 * Math.sin(i * 2.2)); ell(x, y, 44, 24, '#d5101f', '#8c0a18', 3, -.45); ell(x, y, 21, 9, '#a80a18', null, 0, -.45) }
      const gy = p => p.sg * lerp(q.wall + 14, q.fib - 14, p.d);
      for (const p of W) {
        let x = p.x, y, a = 1;
        if (p.st === 'gap') y = gy(p); else if (p.st === 'lum') y = p.v * (q.hl - GL - 4);
        else if (p.st === 'esc') { const u = p.u; y = lerp(p.sg * lerp(q.wall + 14, q.fib - 14, p.fd), -(CY + R), u); x = p.fx + 16 * Math.sin(u * 5 + p.i); if (Y(y) > q.fa + 52 && -y > q.fib) a = .62 }
        else { const j = near(p.st === 'in' ? p.fx : p.tx, p.sg < 0 ? JT : JB), ins = p.st === 'in', u = ins ? p.u : 1 - p.u, gx = ins ? p.fx : p.tx, d0 = p.sg * lerp(q.wall + 14, q.fib - 14, ins ? p.fd : p.d), dx = ins ? j + p.ox : p.fx + 60, dv = ins ? p.dv : p.fv;
          if (u < .45) { const v = seg(u, 0, .45); x = lerp(gx, j, v); y = lerp(d0, p.sg * (q.wall + 6), v ** 1.6) } else if (u < .72) { x = j; y = p.sg * lerp(q.wall + 6, q.hl - GL * .6, (u - .45) / .27) } else { const v = (u - .72) / .28; x = lerp(j, ins ? dx : p.fx, v); y = lerp(p.sg * (q.hl - GL * .6), dv * (q.hl - GL - 4), v) } if (ins) p.ex = j + p.ox }
        spr(p.y0 ? 'y' : 'd', x, Y(y), p.st === 'esc' ? 19 : 14, a)
      }
      if (wt >= 0) { const j = JT[1]; let x, y, sx = 1, sy = 1, an = 0; if (wt < .35) { x = lerp(-520, j, seg(wt, 0, .35)); y = -(q.hl - GL - 26) } else { const v = seg(wt, .35, 1); x = j + 18 * Math.sin(v * 4); y = lerp(-(q.hl - GL - 26), -(CY + R + 60), v); an = -Math.PI / 2; const k = Math.exp(-(((-y - q.hl - TH / 2) / 40) ** 2)), k2 = Math.exp(-(((Y(y) - q.fa + 12) / 34) ** 2)); sx = 1 - .5 * k - .15 * k2; sy = 1 + .45 * k + .15 * k2 } pac(x, Y(y), 42, an, t * 1.3, 0, sx, sy) }
      if (S.de > .05) for (const x of [-240, 130]) { arrow(x, Y(-q.fib - 46), x, Y(-q.fib + 14), '#6440b4', 20); arrow(x + 60, Y(q.fib + 46), x + 60, Y(q.fib - 14), '#6440b4', 20) }
      if (S.de < -.05) for (const x of [-240, 130]) { arrow(x, Y(-q.fib + 34), x, Y(-q.fib - 30), '#e07818', 20); arrow(x + 60, Y(q.fib - 34), x + 60, Y(q.fib + 30), '#e07818', 20) }
      const L = y => -Math.sqrt(Math.max(0, (R - 26) ** 2 - y * y)) + 6, lab = (y, s, c) => tag(L(Math.abs(y) + 14), y, s, c, { z: 21 });
      tag(0, -414, 'Outside the fascia', '#125cd6', { z: 21, al: 'c' }); tag(150, q.fa - 12, 'Fascia', '#96641e', { z: 21 }); lab(Y(-q.fib - 58), 'Muscle fiber', '#961e28'); lab(Y(-(q.wall + q.gap / 2)), 'Interstitium', '#7a5a14'); lab(Y(-(q.hl + TH / 2)), 'Endothelial cell', '#a02c38'); lab(Y(0), 'Inside the capillary', '#c41422'); tag(SC < .5 ? 425 : 210, Y(q.hl - GL / 2), 'Glycocalyx', '#0e7832', { z: 19, al: SC < .5 ? 'r' : 'l' })
    }
  }
}
