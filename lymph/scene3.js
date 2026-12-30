// ③ 毛細リンパ管: 盲端(指の形)、カシの葉の形をした内皮細胞、重なりの蓋、係留フィラメント
// 縮尺はおよそ 2.9 ドット = 1μm。管の太さ 約75μm、内皮細胞の長さ 約65μm、フィラメント 約10μm、コラーゲン線維束 約5μm
{
  const R = 480, LX = 1290, LY = 500, TOP = -318, CELL = 186, END = 900;
  const r0 = s => 112 * Math.sqrt(1 - (1 - Math.min(1, s / 112)) ** 2) * (1 + .055 * Math.sin(s / 63 + 1) + .03 * Math.sin(s / 29)) * (1 - .10 * seg(s, 120, 330));
  let G = 0, D = 0, PU = 0, P = 0, OFF = 0;       // 開き、皮膚のずれ(-1〜1)、筋肉の引き(0〜1)、押す力(0〜1)、全体の下がり
  // 押すと、係留フィラメントがたるみ、管の中がつぶれる。蓋は閉じたままで、しぼる波(WV)が先へ進み、中身だけが送られる(ミルキングアクション)
  let WV = -400, MK = 0, RUN = 0, was = false; const WT = 1.7, bump = s => { const x = (s - WV) / 190; return Math.abs(x) < 1 ? Math.cos(x * Math.PI / 2) ** 2 : 0 };
  const rr = s => r0(s) * (1 - .5 * P) * (1 - .42 * P * bump(s));
  const shear = y => D * 74 * (1 - .55 * (y + R) / (2 * R));      // 上(皮膚側)ほど大きくずれる
  const cx = s => 26 * Math.sin(s / 190 + .3) + 7 * Math.sin(s / 71) - 14;
  const pt = (s, v) => { const y = TOP + s + OFF; return [cx(s) + shear(y) + v * rr(s) * (1 + .07 * G), y] };
  // 壁の外側(k = 外へ何ドット)
  const wall = (s, sg, k) => { const [x, y] = pt(s, sg), f = s < 112 ? (112 - s) / 112 : 0; return [x + sg * k * (1 - f * .5), y - k * f] };
  const J = { '-1': [150, 336, 522, 708, 894], '1': [218, 404, 590, 776, 962] };      // つなぎ目(左右でずらす)
  const COLL = []; { const r = seeded(11); for (let i = 0; i < 15; i++) COLL.push([-430 + i * 62 + r() * 22, r() * 6, 9 + r() * 7, r() * 26 - 13]) }
  const THIN = []; { const r = seeded(5); for (let i = 0; i < 60; i++) THIN.push([r() * 1000 - 500, r() * 1000 - 500, r() * 2 - 1, 90 + r() * 160]) }
  const side = (sg, y) => { const s = y - TOP - OFF, b = s < 0 ? 0 : rr(s); return cx(Math.max(0, s)) + shear(y) + sg * (b + 44 - 10 * P + 9 * Math.sin(y / 88 + sg) + 16 * G + 60 * (1 - seg(s, -60, 110))) };
  // 係留フィラメント。押すとたるむ
  const fil = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26 * P, b[0], b[1]); g.strokeStyle = '#6a3a9c'; g.lineWidth = 1.8; g.stroke() };
  const MOUTH = [{ tip: 1 }, { tip: 1 }, ...[-1, 1].flatMap(sg => J[sg].slice(0, 4).map(s => ({ s, sg })))];
  const mouth = (m, k) => { if (m.tip) { const [x, y] = pt(0, 0); return [[x, y - 74], [x, y - 14], [x, y + 60]][k] } return [wall(m.s - 52, m.sg, 62), wall(m.s - 14, m.sg, 22), wall(m.s + 34, m.sg, -46)][k] };
  const Q = [], KD = 'ddddppggw';
  const place = p => { for (let n = 0; n < 40; n++) { p.x = rnd(-470, 470); p.y = rnd(-470, 440); const s = p.y - TOP, w = s > -50 ? r0(Math.max(0, s)) + 46 : 0; if (Math.abs(p.x - cx(s)) > w + 14) break } p.st = 0; p.a = 0 };
  for (let i = 0; i < 170; i++) { const p = { k: KD[i % 9], i, ph: rnd(0, 6), had: i % 4 }; place(p); p.a = 1; if (i % 5 === 0) { p.st = 2; p.s = rnd(120, 880); p.v = rnd(-.65, .65) } Q.push(p) }
  const size = k => k === 'w' ? 15 : k === 'd' ? 15 : 14;
  let sayT = '';
  SCENES[3] = {
    get w() { return TALL ? 1000 : 1800 }, get h() { return TALL ? 1430 : 1000 }, title: '毛細リンパ管の中：蓋の開閉（仮説）', skin: true, fast: false,
    say(e, de, S) { if (S.skin && S.push) return 'すこし押してずらす：蓋は閉じたまま、ミルキングアクションだけになる'; const g_ = Math.max(e, Math.abs(S.d)); if (g_ > .4) return Math.abs(S.d) > e ? '皮膚をずらす：コラーゲン線維が引かれ、蓋が開き、間質液が入る' : '筋肉が縮む：コラーゲン線維が引かれ、蓋が開き、間質液が入る'; return S.on || S.skin ? '力がゆるむ：蓋が閉じ、中の液は先へ流れる' : 'スイッチを押すと、蓋が開きます' },
    step(dt, S) {
      D = S.d; PU = S.e; P = S.p; OFF = 10 * PU + 12 * P; G = Math.max(S.e, Math.abs(S.d) * (S.push ? 0 : 1 - P)); const open = seg(G, .4, .85), mv = Math.min(1, S.act + Math.abs(S.dd) * .8);
      const pu = S.skin && S.push; if (pu && !was) { MK = 0; let n = Q.filter(p => p.st === 2).length; for (const p of Q) if (n < 34 && p.st === 0) { p.st = 2; p.s = rnd(60, 760); p.v = rnd(-.65, .65); p.vt = undefined; p.a = 0; n++ } } was = pu;
      if (S.mans === null || Math.abs(S.dd) > .05) MK += dt; const f = (MK + 2) % 2.5; RUN = P > .3 && f < WT ? 1 : 0; WV = RUN ? lerp(-190, END + 190, f / WT) : -400;   // ずらす動き(2.5秒ごと)に合わせて1回ずつ
      for (const p of Q) {
        p.a = Math.min(1, p.a + dt * 1.4);
        if (p.st === 0) {
          p.x += Math.sin(p.ph + performance.now() / 900) * 5 * dt;
          if (open > .1) { if (!p.m || Math.random() < .004) { let b = 1e9; for (const m of MOUTH) { const q = mouth(m, 0), d = Math.hypot(q[0] - p.x, q[1] - p.y) * (m.tip ? .72 : 1); if ((m.tip || Math.sign(p.x - cx(0) - shear(p.y)) === m.sg) && d < b) { b = d; p.m = m } } }
            const q = mouth(p.m, 0), dx = q[0] - p.x, dy = q[1] - p.y, L = Math.hypot(dx, dy) || 1, v = open * (60 + 5200 / (L + 26)) * dt; if (L < 16 || v > L) { p.st = 1; p.u = 0; p.sx = p.x; p.sy = p.y } else { p.x += dx / L * v; p.y += dy / L * v } }
        } else if (p.st === 1) { if (open < .25 && p.u < .3) { p.st = 0; p.m = null; continue } p.u += dt * 1.5; const u = clamp(p.u), q = [[p.sx, p.sy], mouth(p.m, 1), mouth(p.m, 2)], w = 1 - u; p.x = w * w * q[0][0] + 2 * w * u * q[1][0] + u * u * q[2][0]; p.y = w * w * q[0][1] + 2 * w * u * q[1][1] + u * u * q[2][1]; if (u >= 1) { p.st = 2; p.s = p.y - TOP - OFF; p.v = clamp((p.x - pt(p.s, 0)[0]) / rr(p.s), -.72, .72); p.vt = rnd(-.72, .72) } }
        else { if (p.vt !== undefined) p.v = lerp(p.v, p.vt, dt * 1.3); p.s += dt * (.75 + .5 * ((p.i * .618) % 1)) * ((22 + 170 * mv) * (1 - P) + 50 * open) * (1 - .45 * p.v * p.v) + dt * P * .22 * (END + 380) / WT * bump(p.s); if (p.s > END) { place(p); p.m = null } }
      }
    },
    draw(t, S) {
      // 左: 全体のどこを見ているか
      const q = TALL ? .74 : 1, ox = TALL ? 20 : 30, oy = TALL ? 16 : lerp(170, 20, P), w = 690 * q, h = 560 * q; g.save(); g.beginPath(); g.rect(ox, oy, w, h); g.clip();
      if (Math.abs(S.d) > .002 || S.skin) frame(S.push ? S.d < 0 ? 'q' : 'p' : S.d < 0 ? 'l' : 's', Math.abs(S.d), 330, 0, 690, 560, ox, oy, w, h); else { g.fillStyle = '#fff'; g.fillRect(ox, oy, w, h); frame('m', S.e, 540, 0, 1129, 816, ox, oy + 61 * q, w, 499 * q) }
      g.restore(); g.strokeStyle = '#9aa3bb'; g.lineWidth = 2; g.strokeRect(ox, oy, w, h);
      const f = S.d < 0 ? -1 : 1, tx = ox + (174 + S.d * 38) * q, ty = oy + 166 * q;
      tag(ox + 10, oy + 112 * q, '皮膚', '#96466a', { z: 24 }); tag(ox + 10, oy + 526 * q, '筋肉', '#961e28', { z: 24 }); tag(ox + 10, oy + 430 * q, 'ファシア空間', '#a66428', { z: 24 });
      if (Math.abs(S.d) > .03) arrow(ox + 480 * q, oy + 34 * q, ox + (480 + f * (30 + 90 * Math.abs(S.d))) * q, oy + 30 * q, '#0e7832', 24);
      if (P > .86) this.milk(t, ox + 345 * q, oy + 354 * q, 26 * q);
      // 粒の名前。縦長の画面では右に縦へ並べ、入りきらない時は折り返す
      const z = fs(23); let X = TALL ? 600 : ox, Y = TALL ? 70 : oy + 610; g.font = `600 ${z}px ${FONT}`;
      if (!TALL && P > .02) { g.fillStyle = '#fff'; g.fillRect(ox - 4, Y - z * .8, 545, z * 1.6) }
      for (const [n, s] of [['d', '水'], ['w', '白血球'], ['p', 'タンパク質'], ['g', '老廃物']]) {
        const W = 66 + g.measureText(s).width; if (!TALL && X > ox && X + W > ox + 720) { X = ox; Y += z * 1.6 }
        if (TALL && P > .5) { X = n === 'd' || n === 'w' ? 545 : 730; Y = n === 'd' || n === 'p' ? 50 : 122 } bit(n, X + 14, Y, n === 'w' ? 13 : 16, 1, 1, 1); g.font = `600 ${z}px ${FONT}`; g.fillStyle = '#162448'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, X + 38, Y + 1); if (TALL) Y += 72; else X += W
      }
      lens(TALL ? 500 : LX, TALL ? 938 : LY, R, [tx, ty, 22], () => this.inside(t, S))
    },
    // 集合リンパ管の図(動画の milkview と同じ形)。押されると全部の弁が開いて中身が次の部屋へ、ゆるんで管が広がる時に弁が閉じる
    milk(t, mx, my, mr) {
      const [x0, y0, w, h, r, N] = TALL ? [545, 180, 440, 258, 40, 3] : [30, 668, 690, 312, 54, 4], L = w / (N + .35), cyy = x => y0 + h * .55 + 9 * Math.sin((x - x0) / w * 4 + 2), o = seg(P, .86, 1);
      const T = MK + 2, c = Math.floor(T / 2.5), f = T - c * 2.5, loc = x => f - .25 * clamp((x - x0) / w), sq = x => { const u = loc(x); return seg(u, .1, .7) * (1 - seg(u, 1.3, 1.95)) * P }, op = x => { const u = loc(x); return seg(u, .1, .4) * (1 - seg(u, 1.35, 1.85)) };
      const off = -.18 * L, rad = x => { let u = ((x - x0 - off) / L) % 1; if (u < 0) u++; return r * (.80 + (.36 - .62 * sq(x)) * Math.sin(Math.PI * Math.min(1, u * 1.06)) ** .8) };
      g.save(); g.globalAlpha = o; g.setLineDash([10, 8]); for (const [a, b] of TALL ? [[x0, y0], [x0, y0 + h]] : [[x0, y0], [x0 + w, y0]]) { const A = Math.atan2(b - my, a - mx); line([[mx + mr * Math.cos(A), my + mr * Math.sin(A)], [a, b]], '#46507a', 2) } g.setLineDash([]); ell(mx, my, mr, mr, null, '#162448', 4);
      g.beginPath(); g.rect(x0, y0, w, h); g.fillStyle = '#fafbfc'; g.fill(); g.clip();
      for (let i = 0; i < 16; i++) { const X = x0 + (i + .5) * w / 16 + 6 * Math.sin(i * 5), a = []; for (let y = y0; y <= y0 + h; y += 12) a.push([X + 5 * Math.sin(y / 34 + i), y]); line(a, '#ecd6be', 3.5) }
      const xs = []; for (let x = x0 - 6; x <= x0 + w + 6; x += 6) xs.push(x); const band = (a, b, k, col, ln) => poly([...xs.map(x => [x, cyy(x) + a * (rad(x) + k)]), ...[...xs].reverse().map(x => [x, cyy(x) + b * (rad(x) + k)])], col, ln, 3);
      band(-1, 1, 12, '#2c6440'); band(-1, .1, 9, '#8fc8a0'); band(.1, 1, 9, '#4a8e61'); band(-1, 1, 0, '#bce2c8', '#245c38'); band(-.62, .3, 0, '#e8f8ed');
      const IT = [['d', .30, -.5], ['g', .36, .45], ['w', .50, -.12], ['p', .64, .4], ['d', .72, -.42], ['d', .80, .3]];
      for (let n = -2; n <= N + 1; n++) IT.forEach(([k, u, v], i) => { const X0 = x0 + off + (n + u) * L, m = seg(loc(X0) - .12 * (1 - u), .2, 1.15), X = X0 + m * L + 2 * Math.sin(t * 1.7 + i + n), id = (((n - c) % 8) + 8) % 8; if (k === 'w' && id % 2) k = 'g'; let e = (((X - x0 - off) / L) % 1 + 1) % 1; e = Math.min(e, 1 - e); bit(k, X, cyy(X) + v * rad(X) * lerp(.45, .85, seg(e, .05, .3)), k === 'w' ? r * .2 : r * .27, i + id, o, t, 0, 1) });
      for (let n = 0; n <= N + 1; n++) { const X = x0 + off + n * L, R0 = rad(X + 3), a = op(X), C = cyy(X); for (const sg of [-1, 1]) { const q = []; for (let i = 0; i <= 12; i++) { const u = i / 12, v = 1 - u, b = (A, B, C_, D_) => v * v * v * A + 3 * v * v * u * B + 3 * v * u * u * C_ + u * u * u * D_; q.push([b(X - 4, X + R0 * .5, X + R0, X + R0 * 1.55), C + sg * R0 * b(.97, .86, lerp(.14, .82, a), lerp(.03, .66, a))]) } line(q, '#1e5832', 8); line(q, '#96d2a4', 4) } }
      for (let i = 0; i < N * 2; i++) { const X = x0 + (i + .6) * w / (N * 2), k = sq(X); if (k > .06) for (const sg of [-1, 1]) { const Y = cyy(X) + sg * (rad(X) + 14); g.globalAlpha = o * seg(k, .05, .4); arrow(X, Y + sg * (16 + 24 * k), X, Y, '#6440b4', 9) } }
      g.globalAlpha = o; const on = op(x0 + w / 2) > .5; tag(x0 + 10, y0 + (TALL ? 30 : 28), '集合リンパ管', '#0e5c2c', { z: 24 }); tag(x0 + w - 10, y0 + h - (TALL ? 28 : 26), on ? '弁が開き、先へ送る' : '弁が閉じ、もどらない', '#fff', { z: 22, bg: on ? '#0e7832' : '#46526e', bd: '#fff', al: 'r' });
      g.restore(); g.globalAlpha = o; g.strokeStyle = '#788090'; g.lineWidth = 2; g.strokeRect(x0, y0, w, h); g.globalAlpha = 1
    },
    inside(t) {
      const bg = g.createLinearGradient(0, -R, 0, R); bg.addColorStop(0, '#fbdcd8'); bg.addColorStop(1, '#f9e8e0'); g.fillStyle = bg; g.fillRect(-R, -R, 2 * R, 2 * R);
      g.lineCap = 'round'; for (const [x, y, a, L] of THIN) { const X = x + shear(y); g.beginPath(); g.moveTo(X, y); g.quadraticCurveTo(X + a * 40, y + L / 2, X + a * 26 - D * 24, y + L); g.strokeStyle = 'rgba(206,160,128,.45)'; g.lineWidth = 1.6; g.stroke() }
      const bundle = (fx, w) => { const p = []; for (let y = -R - 10; y <= R + 10; y += 22) p.push([fx(y), y]); line(p, '#c89a62', w + 3); line(p, '#f0d8b0', w); line(p.map(([x, y]) => [x - w * .22, y]), 'rgba(255,250,236,.8)', w * .2) };
      for (const [x, ph, w, lean] of COLL) if (Math.abs(x) > 215 || true) bundle(y => { const s = y - TOP, mid = cx(Math.max(0, s)); let X = x + lean * y / 200 + 12 * Math.sin(y / 130 + ph); const lim = s > -40 ? rr(Math.max(0, s)) + 78 : 0; if (Math.abs(X - mid) < lim) X = mid + Math.sign(x || 1) * lim; return X + shear(y) + Math.sign(x) * 12 * PU }, w);
      for (const sg of [-1, 1]) bundle(y => side(sg, y), 14);
      for (const p of Q) if (p.st === 0) bit(p.k, p.x, p.y, size(p.k), p.i, p.a, t, Math.atan2(TOP - p.y, cx(0) - p.x), p.had);
      // 管の奥の壁
      const ring = (k = 0) => { const a = []; for (let s = 0; s <= END; s += s < 112 ? 5 : 16) a.push(wall(s, -1, k)); const b = []; for (let s = 0; s <= END; s += s < 112 ? 5 : 16) b.push(wall(s, 1, k)); return [...a.reverse(), ...b] };
      const lg = g.createLinearGradient(cx(200) - 120 + D * 50, 0, cx(200) + 120 + D * 50, 0); lg.addColorStop(0, '#8fcaa2'); lg.addColorStop(.28, '#cfeed9'); lg.addColorStop(.55, '#dcf5e4'); lg.addColorStop(1, '#8cc6a0'); poly(ring(), lg);
      this.leaves();
      for (const p of Q) if (p.st === 2) { const [x, y] = pt(p.s, p.v * .9); bit(p.k, x, y, size(p.k) * .95, p.i, p.a, t, Math.PI / 2, p.had) }
      this.walls();
      for (const p of Q) if (p.st === 1) { const m = mouth(p.m, 2); bit(p.k, p.x, p.y, size(p.k), p.i, 1, t, Math.atan2(m[1] - p.y, m[0] - p.x), p.had) }
      if (G > .3) { const o = seg(G, .3, .8); g.globalAlpha = o; for (const m of [MOUTH[0], ...MOUTH.filter(m => !m.tip && m.s < 640)]) { const a = mouth(m, 0), b = mouth(m, 1); arrow(a[0], a[1], lerp(a[0], b[0], 1.1), lerp(a[1], b[1], 1.1), '#125cd6', 13) } g.globalAlpha = 1 }
      if (P > .05) {                                 // 押す力: 上と両わきから、管を閉じる向き
        g.globalAlpha = seg(P, .05, .6); const n = 10 * Math.sin(t * 3), T = pt(0, 0); arrow(T[0], T[1] - 118 + n, T[0], T[1] - 34 + n, '#6440b4', 20);
        for (const sg of [-1, 1]) for (const s of [185, 500]) { const a = wall(s, sg, 128 - n), b = wall(s, sg, 44 - n); arrow(a[0], a[1], b[0], b[1], '#6440b4', 20) }
        const o = P * seg(WV, 80, 300) * (1 - seg(WV, 760, 1000)); if (o > .01) { g.globalAlpha = o; const a = pt(clamp(WV, 430, 540), 0), b = pt(clamp(WV, 430, 540) + 110, 0); arrow(a[0], a[1], b[0], b[1], '#0e7832', 24) } g.globalAlpha = 1
      }
      const [lx, ly] = pt(300, 0); tag(lx, 90, '毛細リンパ管の中', '#0e7832', { z: 22, al: 'c' }); const [ax, ay] = wall(255, -1, 34); line([[ax, ay], [-235, ay + 12]], '#6a3a9c', 2.5); tag(-425, ay + 14, '係留フィラメント', '#6a3a9c', { z: 20 }); tag(SC < .5 ? 335 : 180, -330, 'コラーゲン線維', '#8a5a1e', { z: 20, al: SC < .5 ? 'r' : 'l' });
      const [ex, ey] = wall(J[1][1] + 70, 1, 12); line([[ex, ey], [235, ey + 44]], '#0e5c2c', 2.5); tag(212, ey + 52, '内皮細胞', '#0e5c2c', { z: 20 });
      if (P > .4) { const [x, y] = wall(TALL ? 325 : J[1][0] - 60, 1, 60); tag(x + (TALL ? -12 : 36), y - (TALL ? 6 : 50), '圧力で閉じたまま', '#fff', { z: 22, bg: '#c41422', bd: '#fff' }); tag(pt(710, 0)[0], 392, 'ミルキングアクション', '#fff', { z: 22, bg: '#0e7832', bd: '#fff', al: 'c' }) }
      if (G > .4) { const [x, y] = wall(J[1][0] - 40, 1, 60); tag(x + 26, y - 6, '蓋が開く', '#fff', { z: 22, bg: '#0e7832', bd: '#fff' }) }
    },
    // カシの葉のような輪郭でかみ合う細胞。ふちは点々のボタンで留まり、その間が開く
    leaves() {
      const rows = [[60, 0], [CELL + 40, .5], [CELL * 2 + 40, 0], [CELL * 3 + 40, .5], [CELL * 4 + 40, 0]], V = [-1.05, -.36, .36, 1.05], V2 = [-1.05, -.7, 0, .7, 1.05];
      const M = (s, v) => pt(clamp(s, 2, END), Math.sin(clamp(v, -1, 1) * 1.45)), lob = (u, n, a) => a * Math.sin(u * TAU * n) + a * .35 * Math.sin(u * TAU * n * 2 + 1);
      g.lineJoin = 'round';
      rows.forEach(([s0, o], i) => {
        const v = o ? V2 : V, s1 = s0 + CELL;
        for (const a of v.slice(1, -1)) { const p = [], bt = []; for (let n = 0; n <= 48; n++) { const u = n / 48, q = M(s0 + u * CELL, a + lob(u, 5, .075)); p.push(q); if (n % 5 === 2) bt.push(q) } this.seam(p, bt) }
        const p = [], bt = []; for (let n = 0; n <= 60; n++) { const u = n / 60, q = M(s0 + lob(u, 7, 9), lerp(-1, 1, u)); p.push(q); if (n % 4 === 2) bt.push(q) } this.seam(p, bt);
        for (let c = 0; c < v.length - 1; c++) { const m = clamp((v[c] + v[c + 1]) / 2, -.9, .9), q = M((s0 + s1) / 2, m); if (q[1] < R + 30 && Math.abs(m) < .85) ell(q[0], q[1], 11 * Math.cos(m * 1.2) + 3, 21, '#a7bfe0', '#6f8fc0', 1.6) }
      })
    },
    seam(p, bt) { if (G > .05) { line(p, '#2f7d4b', 2 + 8 * G); line(p, '#f3fff6', 8 * G) } else line(p, '#6db585', 2.4); for (const [x, y] of bt) ell(x, y, 2.4 + 2.4 * G, 2.4 + 2.4 * G, G > .05 ? '#8fcaa2' : '#3f8f5c', G > .05 ? '#2f7d4b' : null, 1.2) },
    // 左右の壁の断面: どの細胞も上の端が外側、下の端が内側。上の端が外へ開く
    walls() {
      const cellW = (sg, a, b, n) => {
        const o = [], i = [], L = b - a; for (let k = 0; k <= 26; k++) { const u = k / 26, s = lerp(a, b, u), lift = (9 + 50 * G) * (1 - seg(u, 0, .30)) - 7 * seg(u, .82, 1), th = 15 * Math.sin(Math.PI * clamp(.09 + u * .82)) ** .55; o.push(wall(s, sg, lift + th * .5)); i.push(wall(s, sg, lift - th * .5)) }
        // 係留フィラメント: 1細胞に5本、ごく細い
        for (let k = 0; k < 5; k++) { const q = o[Math.round(2 + k * 5.4)], y = q[1] + 5 - 10 * PU; fil(q, [side(sg, y) - sg * 6, y]) }
        poly([...o, ...i.reverse()], '#6fc08a', '#1f6b3c', 2.6); const c = wall(lerp(a, b, .55), sg, 2), c2 = wall(lerp(a, b, .57), sg, 2); ell(c[0], c[1], 7.5, 23, '#6f86cc', '#3c4f98', 2, Math.atan2(c2[1] - c[1], c2[0] - c[0]) - Math.PI / 2)
      };
      for (const sg of [-1, 1]) { const q = J[sg]; for (let n = q.length - 2; n >= 0; n--) cellW(sg, q[n] - 34, q[n + 1] + 10, n) }
      // 先端: 左右2枚の扉。真ん中が両側へ開く
      for (const sg of [-1, 1]) {
        const o = [], i = [], end = J[sg][0] + 10; for (let k = 0; k <= 30; k++) { const u = k / 30, s = lerp(0, end, u ** 1.7), lift = 44 * G * (1 - seg(u, 0, .55)) - 7 * seg(u, .86, 1) + (sg > 0 ? 5 : 0) * (1 - seg(u, 0, .2)), th = 15 * Math.sin(Math.PI * clamp(.09 + u * .82)) ** .55, pu = 34 * G * (1 - seg(u, 0, .5)), a = wall(s, sg, lift + th * .5), b = wall(s, sg, lift - th * .5); o.push([a[0] + sg * pu, a[1]]); i.push([b[0] + sg * pu, b[1]]) }
        const A = o[4], B = o[13], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, nx = uy * sg, ny = -ux * sg, F = u => [A[0] + ux * u + nx * 34, A[1] + uy * u + ny * 34 + (u - L / 2) ** 2 / 420];
        const fb = []; for (let u = -90; u <= L + 80; u += 10) fb.push(F(u)); line(fb, '#c89a62', 13); line(fb, '#f0d8b0', 10);
        for (const k of [4, 8.5, 13, 20, 25]) { const q = o[Math.round(k)], y = q[1] + 4; fil(q, k < 14 ? F((q[0] - A[0]) * ux + (q[1] - A[1]) * uy) : [side(sg, y) - sg * 6, y]) }
        poly([...o, ...i.reverse()], '#6fc08a', '#1f6b3c', 2.6); const c = wall(74, sg, 2); ell(c[0], c[1], 7.5, 21, '#6f86cc', '#3c4f98', 2, sg * -.42)
      }
    }
  }
}
