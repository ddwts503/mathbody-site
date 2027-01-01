// 初期リンパ管の取り込み。z = -1(縦の力でつぶれる)〜 0(ふだん)〜 1(横の力で引っ張られる)。o と c はその引っ張り・つぶれの度合い。
// 繋留フィラメントはふだんから張っていて、つぶされたとき(c > 0)だけたわむ
// ボタン結合は留まったまま、管が広がって、その間が、服のボタンの間のようにゆるやかな三角に開く
{
  const $ = i => document.getElementById(i), cv = $('cv'), ctx = cv.getContext('2d');
  const EDGE = '#2f7046', DARK = '#1d5139', BTN = '#e03e48', BTNL = '#82162a', FIL = '#54229e', NUC = '#7780cc', NUCL = '#4a54a6', PULL = '#cd5a1c', FLOW = '#125cd6', INK = '#162448', GRN = '#0e7832', RED = '#96182a';
  const S = { tab: 0, on: true, man: 0, z: 0, o: 0, c: 0, clock: .2 };
  let t = 0, W = 0, H = 0;                         // W・H は、いまの画面を図の単位で測った広さ(まん中が x = 0)
  const gapOf = o => seg(o, .22, 1), lap = o => 1 - seg(o, 0, .3);      // すき間の開き、ふちの重なり
const CYC = 12, cycle = c => seg(c, 1, 2.4) * (1 - seg(c, 5.2, 6.6)) - seg(c, 7.8, 8.8) * (1 - seg(c, 10.2, 11.2));      // 1回12秒: 引っ張る → ふだん → つぶす → ふだん
  const wide = () => 1 + .8 * S.o + .06 * S.c, SLACK = '#4d566b';
  const KD = 'dpdgdpdgw', size = k => (k === 'w' ? 12 : 16) * (LWK < 1 ? .62 : 1);
  const between = (A, B) => [...A, ...[...B].reverse()];
  // コラーゲン線維: 点の並びに沿う、ゆるく曲がった束
  function strand(c, w, a = 1) { const at = (k, q) => c.map(([x, y], i) => { const A = c[Math.max(0, i - 1)], B = c[Math.min(c.length - 1, i + 1)], m = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, d = w * k * Math.sin(i * .55 + q); return [x - (B[1] - A[1]) / m * d, y + (B[0] - A[0]) / m * d] }); g.save(); g.globalAlpha *= a; g.lineCap = g.lineJoin = 'round'; line(c, '#a87a5c', w + 2.2); line(c, '#f9e6ca', w); line(at(.26, 0), '#d6aa84', 1.1); if (w > 7) line(at(.26, 2.4), '#d6aa84', 1.1); g.restore() }
  const vert = (f, a, b) => { const c = []; for (let y = a; y <= b; y += 8) c.push([f(y), y]); return c };
  const jit = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 };      // 毎回同じ、-1〜1 のばらつき
  // 繋留フィラメント1本: a = 細胞の表面、b = コラーゲン線維。ゆるむとたわみ、引かれると張る
  function tether(a, b, id, slack) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, k = (.012 * L + slack * (.2 * L + 7)) * (jit(id + .3) > 0 ? 1 : -1), nx = -dy / L * k, ny = dx / L * k;
    g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(a[0] + dx * .3 + nx, a[1] + dy * .3 + ny, a[0] + dx * .7 - nx * .6, a[1] + dy * .7 - ny * .6, ...b); g.strokeStyle = FIL; g.lineWidth = 1.7 * LWK; g.stroke();
    ell(...a, 3.4 * (LWK < 1 ? .6 : 1), 2 * (LWK < 1 ? .6 : 1), FIL, null, 1, Math.atan2(dy, dx) + Math.PI / 2)
  }
  function measure(x, y, r, c, s) { line([[x - r, y], [x + r, y]], c, 3); for (const q of [-1, 1]) line([[x + q * r, y - 10], [x + q * r, y + 10]], c, 3); tag(x, y - 13 - fs(22) * .75, s, c, { z: 22, al: 'c' }) }
  const times = o => o > .5 ? '広がる' : 'もとの太さ';
  // 流れ込む向き(青): すき間が開いている間だけ
  function inflow(P, wd, w) { if (w < .35) return; g.save(); g.globalAlpha = .9 * seg(w, .35, .75); curved(P, '#2b8cff', wd); g.restore() }
  const leader = (a, b, c) => { line([a, b], '#fff', 5); line([a, b], c, 2) };

  const RR = 98;                                   // 輪切りの半径。全体の絵と同じ幅に見えるよう、enter() で倍率を合わせる
  const OV = { A: 0, B: 0, T: [] };                // 内圧がほぼゼロなので真円にならない。o = 0 で高さは幅の半分、広がっても 0.66
  const raw = a => [OV.A * Math.cos(a), OV.B * Math.sin(a)];
  function oval(o) { OV.A = RR * wide(); OV.B = OV.A * (.5 + .16 * o - .34 * S.c); let L = 0, q = raw(0); const T = [0]; for (let i = 1; i <= 180; i++) { const c = raw(i / 180 * TAU); L += Math.hypot(c[0] - q[0], c[1] - q[1]); T.push(L); q = c } OV.T = T.map(v => v / L * TAU) }
  const par = a => { a = ((a % TAU) + TAU) % TAU; let i = 1; while (i < 180 && OV.T[i] < a) i++; return (i - 1 + (a - OV.T[i - 1]) / (OV.T[i] - OV.T[i - 1])) / 180 * TAU };
  const front6 = u => Math.cos(par(Math.PI / 2 - clamp(u, -Math.PI / 2, Math.PI / 2)));      // 輪切りの上半分にある位置 u を、正面から見た横の位置(-1〜1)

  // ---------------------------------------------------------------- 全体
  const R0 = 84, HC = 156, DU = Math.PI / 3, DOME = 104, TOP = 84;
  const rad = v => { const k = clamp(v / DOME); return R0 * wide() * Math.sqrt(1 - (1 - k) ** 2) };
  const bend = v => clamp(v / 160) * (13 * Math.sin(v / 88 + .5) + 4 * Math.sin(v / 41));      // 少しだけ蛇行(中心線のずれ)
  const twist = v => .4 * Math.sin(v / 250 - .75);                                             // 少しだけねじれ(細胞の並びが回り込む角度)
  const P = (u, v) => [bend(v) + rad(v) * front6(u), TOP + v], inn = p => [bend(p.s) + rad(p.s) * p.v, TOP + p.s];
  const SH = r => r % 2 ? DU / 2 : -DU / 6, wave = (r, q) => .125 * Math.sin(2 * TAU * q);      // SH = 段ごとのずれ(上下の細胞の角が、必ずボタンの所に来る)。wave = ふちの出入り、ボタンの所で 0
  const tri = i => { const r = .22, v = Math.abs(i / 6 - 1); return (Math.hypot(1, r) - Math.hypot(v, r)) / (Math.hypot(1, r) - r) };      // ボタンを頂点にした、ゆるやかな三角
  const EDGES = [];                                // 細胞の境目: 位置の式、区切り、縦向きか
  for (let r = 0; r < 12; r++) {
    const v0 = r * HC - 34, sh = SH(r);
    for (let c = -3; c < 4; c++) { const u0 = c * DU + sh; if (Math.abs(u0) < 2.2) for (let j = r ? 0 : 1; j < 4; j++) EDGES.push([(q, k = 1) => [u0 + k * wave(r, q) + twist(v0 + q * HC), v0 + q * HC], j / 4, true, .25, j]) }      // 縦のふちにフラップ4つ
    if (r) for (let c = -4; c < 4; c++) for (let j = 0; j < 3; j++) EDGES.push([(q, k = 1) => [(c + .5 + q) * DU + twist(v0), v0 + k * (c % 2 ? 10.5 : -10.5) * Math.sin(3 * Math.PI * q)], j / 3, false, 1 / 3, c + j + 9]);      // 横のふちにフラップ3つ
  }
  const EN = EDGES.filter(([f, a, ver, len]) => [0, .5, 1].every(m => { const [u, v] = f(a + m * len); return Math.abs(u) < 1.34 && v > .5 }));
  function seams() {
    const w0 = gapOf(S.o), cut = clamp((1 - HC / 4 / (R0 * wide() * DU / 3)) / 2, 0, .3);      // 横のふちは管と一緒に伸びるので、すき間の長さを縦のふちとそろえる(余りはボタンの下)
    return EN.map(([f, a, ver, len, j], id) => {
      const A = [], B = [], M = []; let u7 = 0; for (let i = 0; i <= 12; i++) { const [u, v] = f(a + i / 12 * len, 1 - w0), [x, y] = P(u, v); if (i === 6) u7 = u; const w = tri(ver ? i : 12 * clamp((i / 12 - cut) / (1 - 2 * cut))) * w0 * (ver ? Math.min(16 * Math.max(.4, Math.cos(u)), v < 37 ? Math.max(0, rad(v) - Math.abs(x - bend(v))) * .8 : 99) : 16);      // 先端の細胞のまわりは広めに開く
        M.push([x, y]); A.push(ver ? [x - w, y] : [x, y - w]); B.push(ver ? [x + w, y] : [x, y + w]) }
      return { id, ver, A, B, M, c: M[6], u: u7, tip: !ver && f(a)[1] < 130, top: j % 2 ? 1 : -1 }
    }).filter(s => s.c[1] < H + 60)
  }
  const fibre = (sg, k, y) => sg * (R0 * wide() + 58 - 12 * S.c + 62 * k) + 9 * Math.sin(y / 88 + 1.4 * k + sg) + .8 * bend(Math.max(0, y - TOP));
  // 手前を縦に走る線維2本と、両わきの束。繋留フィラメントは、どの細胞にも5本前後、面のあちこちに不ぞろいに付ける(ふちに集まるという根拠はない)
  const front = (n, y) => (n ? 1 : -1) * (R0 * wide() + 50 - 8 * S.c) * .56 + 9 * Math.sin(y / 97 + n * 2.3) + 3 * Math.sin(y / 41 + n) + .8 * bend(Math.max(0, y - TOP));
  const TE = [];                                   // 付け根の位置(u, v)、ふちから細胞の内側へ寄せる向き、つなぐ線維(0・1 は手前、-1・4 は両わき)、つなぐ高さのずれ
  const hash = n => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q) };      // 0〜1 の決まったばらつき
  for (let r = 0; r < 12; r++) for (let c = -3; c < 4; c++) for (let k = 0; k < 5; k++) {
    const id = r * 90 + c * 11 + k * 7 + 40, f = (k + .5 + (c % 2 ? .22 : -.22) + .5 * (hash(id) - .5)) / 5, fv = .17 + .68 * f; let fu = .2 + .6 * hash(id + 501); if (Math.abs(fv - .5) < .13 && Math.abs(fu - .5) < .24) fu = fu < .5 ? .22 : .78;      // 核はよける
    const v = r * HC - 34 + fv * HC, wv = wave(r, fv), th = c * DU + SH(r) + wv + fu * DU + twist(v), a = Math.abs(th), sd = th < 0 ? -1 : 1; if (v < 14 || a > 1.85 || a > 1.38 && hash(id + 320) < .5) continue;
    const x = R0 * Math.sin(Math.min(a, 1.57)), near = x < 28, h = hash(id + 77);
    TE.push({ id, wv: a > 1.38 ? 0 : wv, u: a > 1.38 ? sd * Math.PI / 2 : th, v, d: 0, n: near ? (h < .5 ? 0 : 1) : x < 50 && h < .25 ? (sd > 0 ? 0 : 1) : sd < 0 ? -1 : 4, dy: 44 * (hash(id + 9) - .5) })
  }
  for (const n of [-1, 0, 1, 4]) for (let m = 0; m < 30; m++) {      // 線維側の付き先が束にならないよう、近すぎるものを離す
    const L = TE.filter(e => e.n === n).sort((a, b) => a.v + a.dy - b.v - b.dy); for (let i = 1; i < L.length; i++) { const need = 5 + 15 * hash(L[i].id + 60), gap = L[i].v + L[i].dy - L[i - 1].v - L[i - 1].dy; if (gap < need) { L[i].dy += (need - gap) / 2; L[i - 1].dy -= (need - gap) / 2 } }
  }
  const ends = e => { const a = P(e.u - e.wv * gapOf(S.o), e.v); a[0] += e.d * (6 + 24 * gapOf(S.o) * Math.max(.4, Math.cos(e.u))); const y = a[1] + e.dy; return [a, [e.n < 0 ? fibre(-1, 0, y) + 5 : e.n > 3 ? fibre(1, 0, y) - 5 : front(e.n, y), y]] };
  const Q = []; for (let i = 0; i < 84; i++) Q.push({ k: KD[i % 9], i, st: i % 6 ? 0 : 2, x: null, v: 0, s: 0, a: 1, ph: rnd(0, 6) });
  const live = () => Q.slice(0, Math.round(clamp(W * H / 8800, 40, 84)));      // 粒の数は画面の広さに合わせる
  const outside = p => { const e = R0 * 1.8 + 34; p.x = (Math.random() < .5 ? -1 : 1) * rnd(e, Math.max(e + 30, W / 2 - 12)); p.y = rnd(10, H - 10); if (Math.random() < .16) { p.x = rnd(-W * .45, W * .45); p.y = rnd(8, TOP - 26) } p.st = 0; p.a = 0 };
  let CUR = [];
  const whole = {
    step(dt) {
      oval(S.o); CUR = seams(); const open = gapOf(S.o), GP = CUR.filter(s => (s.ver || s.tip) && Math.abs(s.u) < 1.2 && s.c[1] < H - 90), busy = new Set(live().filter(p => p.st === 1).map(p => p.e));
      for (const p of live()) {
        if (p.x === null) { if (p.st === 2) { p.s = rnd(120, H); p.v = rnd(-.6, .6); p.x = 0 } else { outside(p); p.a = 1 } }
        p.a = Math.min(1, p.a + dt * 1.6);
        if (p.st === 0) {
          p.x += Math.sin(p.ph + t * .9) * 4 * dt; p.y += Math.cos(p.ph * 2 + t * .7) * 4 * dt; if (Math.abs(p.x) > W / 2 + 10 || p.y > H + 10) outside(p);
          if (open > .5 && S.o > .55 && busy.size < 16 && Math.random() < dt * 1.5) {      // 近くて、先端寄りのすき間を選ぶ
            let b = 1e9, e = null; for (const s of GP) if (!busy.has(s.id)) { const d = Math.hypot(s.c[0] - p.x, s.c[1] - p.y) + s.c[1] * .25 + rnd(0, 90); if (d < b) { b = d; e = s } }
            if (e) { p.st = 1; p.e = e.id; p.f = 0; p.sx = p.x; p.sy = p.y; busy.add(e.id) }
          }
        } else if (p.st === 1) {
          const s = CUR.find(q => q.id === p.e); if (!s) { outside(p); continue }
          p.f += (open < .45 && p.f < .75 ? -1.6 : 1) * dt * .8; if (p.f <= 0) { p.st = 0; p.x = p.sx; p.y = p.sy; continue }
          const u = clamp(p.f), e = u * u * (3 - 2 * u); p.x = lerp(p.sx, s.c[0], e); p.y = lerp(p.sy, s.c[1], e) - 26 * Math.sin(Math.PI * e);
          if (p.f >= 1) { p.st = 2; p.s = s.c[1] - TOP; p.v = clamp((p.x - bend(p.s)) / rad(p.s), -.8, .8); p.vt = rnd(-.6, .6); p.a = 1 }
        } else { if (p.vt !== undefined) p.v = lerp(p.v, p.vt, dt); p.s += dt * (30 + 46 * (1 - S.o) + 14 * (p.i % 3)) * (1 - .4 * p.v * p.v); if (p.s > H - TOP + 30) outside(p) }
      }
    },
    draw(big) {                                    // big = 拡大図から呼ばれたとき。名札や矢印は拡大図の側で描く
      oval(S.o); const o = S.o, G = CUR.length ? CUR : seams(), h = H + 20;
      for (const sg of [-1, 1]) { for (const k of [1, 0]) strand(vert(y => fibre(sg, k, y), -10, h), 12) }
      for (const p of live()) if (p.st === 0) bit(p.k, p.x, p.y, size(p.k), p.i, p.a, t, Math.atan2(200 - p.y, -p.x));
      const L = [], R = []; for (let v = 0; v < H - TOP + 30; v += v < 30 ? 1.5 : 8) { const [x, y] = P(Math.PI / 2, v); R.push([x, y]); L.push(P(-Math.PI / 2, v)) }
      const m = rad(300), lg = g.createLinearGradient(-m, 0, m, 0); for (const [a, c] of [[0, '#6fb487'], [.2, '#a4d8b3'], [.45, '#cdeed6'], [.75, '#a9dbb7'], [1, '#6cb084']]) lg.addColorStop(a, c); g.save(); g.beginPath(); between(L, R).forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.clip(); g.fillStyle = lg; for (let v = -4; v < H - TOP + 40; v += 6) { g.save(); g.translate(bend(Math.max(0, v)), 0); g.fillRect(-m - 6, TOP + v, 2 * m + 12, 6.8); g.restore() } g.restore();
      const inner = a => { for (const p of live()) if (p.st === 2) { const [x, y] = inn(p); bit(p.k, x, y, size(p.k), p.i, a, t, Math.PI / 2, p.i % 3) } };
      g.save(); g.globalAlpha = .42; if (!big) for (const p of live()) if (p.st === 2) { const [x, y] = inn(p); bit(p.k, x, y, size(p.k), p.i, 1, t, Math.PI / 2, 0) } g.restore();
      for (let r = 0; r < 12; r++) for (let c = -3; c < 4; c++) { const v = r * HC - 34 + HC / 2, u = (c + .5) * DU + SH(r) + twist(v); if (Math.abs(u) < 1.3 && v > 45 && v < H) { const [x, y] = P(u, v); ell(x, y, 12.5 * Math.cos(u) + 1.5, 8.5, NUC, NUCL, 1.3) } }
      g.lineJoin = g.lineCap = 'round'; const w = gapOf(o), q = lap(o);
      if (w < .02) for (const s of G) { if (q > .02) { const hid = s.M.map(([x, y], i) => { const d = s.top * (s.ver ? 12 * Math.max(.35, Math.cos(s.u)) : 12) * q * Math.sin(Math.PI * i / 12); return s.ver ? [x + d, y] : [x, y + d] }); poly(between(s.M, hid), 'rgba(52,120,78,.28)'); line(hid, 'rgba(47,112,70,.5)', 1.3) } line(s.M, EDGE, 2.4) }
      else {                                       // ふちの線を先に、すき間はあとから(角に線を残さない)
        for (const s of G) { line(s.A, EDGE, 3); line(s.B, EDGE, 3) } g.save(); g.beginPath(); for (const s of G) between(s.A, s.B).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fillStyle = DARK; g.fill(); g.clip(); inner(1); g.restore();
        for (const s of G) for (const [E, d] of [[s.A, -1], [s.B, 1]]) { const off = k => E.map(([x, y], i) => { const m = d * k * (s.ver ? Math.max(.4, Math.cos(s.u)) : 1) * w * tri(i); return s.ver ? [x + m, y] : [x, y + m] }); if (big) { for (let k = 0; k < 12; k++) poly(between(off(4 + k * .6), off(20 - k * .75)), 'rgba(30,92,56,.045)'); for (let k = 0; k < 8; k++) poly(between(E, off(1.6 + k)), 'rgba(246,255,248,.2)') } else { poly(between(off(7), off(15)), 'rgba(40,104,66,.2)'); poly(between(E, off(7)), '#eefaf0') } line(E, EDGE, 2) }      // ふちが、外(手前)へ少し反る
      }
      line(L, '#2c6840', 3.4); line(R, '#2c6840', 3.4);
      if (big) for (const s of G) for (const [x, y] of [s.M[0], s.M[12]]) for (const k of [-3, 0, 3]) { const X = x + (s.ver ? 0 : k), Y = y + (s.ver ? k : 0); ell(X, Y, s.ver ? 7 : 1.5, s.ver ? 1.5 : 6, BTN, BTNL, .8); ell(X - (s.ver ? 1.5 : .4), Y - (s.ver ? .4 : 1.5), s.ver ? 3.2 : .4, s.ver ? .4 : 2.6, 'rgba(255,255,255,.5)') }
      else for (const s of G) for (const [x, y] of [s.M[0], s.M[12]]) ell(x, y, s.ver ? 7.5 : 3.2, s.ver ? 3.2 : 6.5, BTN, BTNL, 1);
      for (const n of [0, 1]) strand(vert(y => front(n, y), -10, h), 6);
      const T = TE.filter(e => e.v < H - TOP + 20).map(e => [e, ...ends(e)]); for (const [e, a, b] of T) tether(a, b, e.id, S.c);
      if (!big) for (const sg of [-1, 1]) for (const f of H < 520 ? [.3] : [.3, .62]) {
        const c = G.filter(s => s.ver && s.u * sg > .3 && s.u * sg < .75).sort((a, b) => Math.abs(a.c[1] - H * f) - Math.abs(b.c[1] - H * f))[0]; if (!c) continue;
        const [x, y] = c.c, X = sg * Math.min(R0 * 1.8 + 200, W / 2 - 14); Y = H * (f < .5 ? .215 : .4); inflow([[X, Y], [X - sg * 90, Y - 6], [x + sg * 50, lerp(Y, y, .45)], [x + sg * 5, y - 3]], 9, w)
      }
      for (const p of live()) if (p.st === 1) { const n = seg(p.f, .72, .95), z = size(p.k) * (1 - .12 * n), s = CUR.find(q => q.id === p.e), a = s ? Math.atan2(s.c[1] - p.sy, s.c[0] - p.sx) : 0; if (p.k === 'w') pac(p.x, p.y, z * 1.35, a, t + p.i, 0, 1 - .3 * n, 1 + .1 * n); else bit(p.k, p.x, p.y, z, p.i, 1, t) }
      if (big) return;
      if (o > .02) for (const sg of [-1, 1]) for (const y of [H * .15, H * .8]) { g.globalAlpha = seg(o, .02, .3); const x = R0 * 1.8 + 72; arrow(sg * x, y, sg * lerp(x, Math.min(x + 150, W / 2 - 8), .35 + .65 * o), y, PULL, 14); g.globalAlpha = 1 }
      if (S.c > .3) tag(0, TOP - 40, '上から押されて、つぶれる', SLACK, { z: 22, al: 'c' }); else measure(0, TOP - 22, rad(300), o > .5 ? GRN : INK, times(o));      // 正面の図では、縦の力は画面の奥向き。矢印は輪切りに描く
      const nar = W < 800, lx = nar ? W / 2 - 8 : 250, al = nar ? 'r' : 'l', B = G.filter(s => s.ver && s.u > 0 && s.c[1] > H * .4).sort((a, b) => a.c[1] - b.c[1])[0];
      if (B) { const y = B.M[0][1] - 40; leader(B.M[0], [nar ? lx - 90 : lx + 4, y], RED); tag(lx, y, 'ボタン結合', RED, { z: 22, al }) }
      { const y0 = H * .55, F = T.filter(([e]) => e.n < 0).sort((p, q) => Math.abs(p[1][1] - y0) - Math.abs(q[1][1] - y0))[0], a = [lerp(F[1][0], F[2][0], .8), lerp(F[1][1], F[2][1], .8)], y = y0 + 34; leader(a, [nar ? -W / 2 + 80 : -254, y], FIL); tag(nar ? -W / 2 + 8 : -250, y, '繋留フィラメント', FIL, { z: 22, al: nar ? 'l' : 'r' }) }
      if (w > .35) { const s = G.filter(s => s.ver && s.u < -.1 && s.c[1] > H * .24)[0]; if (s) { g.globalAlpha = seg(w, .35, .7); const y = s.c[1] - 16; leader(s.c, [nar ? -W / 2 + 60 : -254, y], FLOW); tag(nar ? -W / 2 + 8 : -250, y, 'すき間', FLOW, { z: 22, al: nar ? 'l' : 'r' }); g.globalAlpha = 1 } }
    }
  };

  // ---------------------------------------------------------------- 拡大図: 全体図の、まん中の細胞1つのまわりをそのまま拡大する(細胞の並びも繋留フィラメントも全体図と同じもの)
  // 出典: 名札の下に小さく。繋留フィラメント J Cell Biol 36:129-149 / フラップとボタン結合 J Exp Med 204:2349-2362
  function cite(x, y, s, al) { const z = Math.max(14.5, 10 / SC), Y = y + fs(23) * .75 + z * .8; g.font = `600 ${z}px ${FONT}`; const w = g.measureText(s).width, x0 = al === 'r' ? x - w - 5 : x + 5; g.fillStyle = 'rgba(255,255,255,.82)'; g.beginPath(); g.roundRect(x0 - 5, Y - z * .68, w + 10, z * 1.36, 4); g.fill(); g.fillStyle = '#3a4260'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x0, Y) }
  const zoom = {
    Z: 3, C: [0, 0],
    inside(f) { const w = W, h = H; W = 900; H = 560; try { return f() } finally { W = w; H = h } },
    set() { this.Z = 2.8; oval(S.o); this.C = P(twist(HC * 1.5 - 34), HC * 1.5 - 34) },
    m(q) { return [(q[0] - this.C[0]) * this.Z, (q[1] - this.C[1]) * this.Z + H / 2] },
    gaps() { return CUR.filter(s => s.ver && Math.abs(s.u) < .9).map(s => ({ s, c: this.m(s.c), a: this.m(s.M[0]), b: this.m(s.M[12]) })).filter(s => Math.abs(s.c[0]) < W / 2 - 20 && s.c[1] > 20 && s.c[1] < H - 20) },
    step(dt) { this.inside(() => whole.step(dt)) },
    draw() {
      this.set(); const o = S.o, w = gapOf(o), Z = this.Z, nar = W < 800; g.save(); g.translate(0, H / 2); g.scale(Z, Z); g.translate(-this.C[0], -this.C[1]); LWK = .55; this.inside(() => whole.draw(true)); LWK = 1; g.restore();
      const G = this.gaps(), mid = G.filter(q => q.c[1] > H / 2 - 80 * Z && q.c[1] < H / 2 + 80 * Z && Math.abs(q.s.u) > .3), R = mid.filter(q => q.s.u > 0).sort((a, b) => a.c[1] - b.c[1]), L = mid.filter(q => q.s.u < 0).sort((a, b) => a.c[1] - b.c[1]);
      for (const q of [L[1], R[2]]) if (q) { const d = q.s.u < 0 ? -1 : 1, [x, y] = q.c; inflow([[x + d * 190, y + 74], [x + d * 140, y + 74], [x + d * 70, y + 50], [x + d * 6, y + 6]], 12, w) }
      if (o > .02) { g.globalAlpha = seg(o, .02, .3); const n = nar ? 90 : 150; for (const d of [-1, 1]) arrow(d * (W / 2 - 14 - n), H * (nar ? .64 : .5), d * (W / 2 - 14 - n * (1 - .35 - .65 * o)), H * (nar ? .64 : .5), PULL, 16); g.globalAlpha = 1 }
      const lx = -W / 2 + 12, rx = W / 2 - 12;
      if (S.c > .02) { g.globalAlpha = seg(S.c, .02, .3); tag(0, 28, '上から押されて、閉じる', SLACK, { z: 22, al: 'c' }); g.globalAlpha = 1 }
      { const T = TE.filter(e => e.n === 0 || e.n === -1).map(e => ends(e).map(q => this.m(q))).flatMap(([a, b]) => [.15, .3, .45, .6, .75].map(k => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)])), y = nar ? 74 : H * .3, D = q => Math.hypot(q[0] - lx - (nar ? 120 : 230), q[1] - y - 66), e = T.filter(q => q[1] > y + 48).sort((a, b) => D(a) - D(b))[0]; if (e) leader(e, [lx + 90, y], FIL); tag(lx, y, '繋留フィラメント', FIL, { z: 22 }); cite(lx, y, 'Leak & Burke, J Cell Biol 1968', 'l') }
      if (L[2]) { const q = this.m(L[2].s.A[6]), y = nar ? H * .75 : H * .7; leader([q[0] - 5, q[1]], [lx + 60, y], GRN); tag(lx, y, 'フラップ', GRN, { z: 22 }); cite(lx, y, 'Baluk et al., J Exp Med 2007', 'l') }
      if (R[1]) { const b = R[1].b, y = nar ? H / 2 - 88 : H * .4 - 20; leader([b[0] + 14, b[1]], [rx - 60, y], RED); tag(rx, y, 'ボタン結合', RED, { z: 23, al: 'r' }); cite(rx, y, 'Baluk et al., J Exp Med 2007', 'r') }
      if (R[0]) { const c = R[0].c, y = nar ? H / 2 - 160 : H * .16; if (w > .3) { g.globalAlpha = seg(w, .3, .6); leader([c[0] + 10, c[1]], [rx - 40, y], FLOW); tag(rx, y, 'すき間', FLOW, { z: 23, al: 'r' }); g.globalAlpha = 1 } else if (o < .3) { g.globalAlpha = 1 - seg(o, 0, .3); leader([c[0] + 6, c[1]], [rx - 60, y], GRN); tag(rx, y, '重なって閉じる', GRN, { z: 23, al: 'r' }); g.globalAlpha = 1 } }
      tag(0, H / 2 + 9 * Z + fs(20) * 1.1, '内皮細胞', '#3c4f98', { z: 20, al: 'c' })
    }
  };

  // ---------------------------------------------------------------- 輪切り(ボタンとボタンの間)
  const N = 6, C = []; for (let i = 0; i < 40; i++) C.push({ k: KD[i % 9], i, st: 0, x: null, ph: rnd(0, 6), a: 1 });
  const far = p => { for (let n = 0; n < 30; n++) { p.x = rnd(-W / 2 + 14, W / 2 - 14); p.y = rnd(-H / 2 + 14, H / 2 - 14); if (Math.hypot(p.x, p.y) > 268) break } p.st = Math.hypot(p.x, p.y) > 250 ? 0 : 9; p.a = 0 };
  const ang = j => (j + .5) * TAU / N + .3;
  const nrm = a => { const t = par(a), p = raw(t - .02), q = raw(t + .02), m = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / m, -(q[0] - p[0]) / m] };
  const wall = (off, a) => { const p = raw(par(a)), n = nrm(a); return [p[0] + n[0] * off, p[1] + n[1] * off] };      // 壁から外へ off
  const reach = (a, off) => { let q = wall(off, a); while (off > 80 && (Math.abs(q[0]) > W / 2 - 10 || Math.abs(q[1]) > H / 2 - 56)) q = wall(off -= 4, a); return q };
  const ring = {
    step(dt) {
      oval(S.o); const open = gapOf(S.o), busy = new Set(C.filter(p => p.st === 1).map(p => p.j));
      for (const p of C) {
        if (p.x === null) { far(p); p.a = 1 } if (p.st === 9) { far(p); continue }
        if (p.st < 2) p.a = Math.min(1, p.a + dt * 1.6);
        if (p.st === 0) { p.x += Math.sin(p.ph + t * .9) * 4 * dt; if (open > .5 && Math.random() < dt * 1.4) { let b = 1e9, j = -1; for (let n = 0; n < N; n++) { const G = wall(74, ang(n)), d = Math.hypot(G[0] - p.x, G[1] - p.y); if (!busy.has(n) && d < b) { b = d; j = n } } if (j >= 0) { p.st = 1; p.j = j; p.f = 0; p.sx = p.x; p.sy = p.y; busy.add(j) } } }
        else if (p.st === 1) { p.f += (open < .45 && p.f < .7 ? -1.6 : 1) * dt * .75; if (p.f <= 0) { p.st = 0; continue } const u = clamp(p.f), a = ang(p.j), m = wall(74, a), e = wall(-OV.B * .45, a), v = u < .55 ? seg(u, 0, .6) / seg(.55, 0, .6) : (u - .55) / .45;      // まずすき間の正面へ、それからまっすぐ通る
          const [A, B] = u < .55 ? [[p.sx, p.sy], m] : [m, e]; p.x = lerp(A[0], B[0], v); p.y = lerp(A[1], B[1], v); if (p.f >= 1) { p.st = 2; p.q = p.x / OV.A; p.r = p.y / OV.B; p.g = 0; p.tx = rnd(-.5, .5); p.ty = rnd(-.5, .5) } }
        else { p.g += dt * (1 + 2 * S.c); p.q = lerp(p.q, p.tx, dt * .8); p.r = lerp(p.r, p.ty, dt * .8); p.x = p.q * OV.A; p.y = p.r * OV.B; p.a = 1 - seg(p.g, 2.6, 4); if (p.g > 4) far(p) }
      }
    },
    draw() {
      const o = S.o, w = gapOf(o); oval(o); const R = 0, rim = []; for (let i = 0; i < 90; i++) rim.push(wall(2, i / 90 * TAU)); g.save(); g.translate(0, H / 2); const SK = .16 * seg(o, .1, 1); g.transform(1, 0, -SK, 1, 0, 0);      // 横の力で、上下の組織が横にずれる
      for (const p of C) if (p.st === 0) bit(p.k, p.x, p.y, size(p.k) * 1.15, p.i, p.a, t, Math.atan2(-p.y, -p.x));
      poly(rim, '#e4f6e9');
      for (const p of C) if (p.st === 2) { g.globalAlpha = p.a; bit(p.k, p.x, p.y, size(p.k) * 1.15 * lerp(.7, 1, p.a), p.i, 1, t, p.ph); g.globalAlpha = 1 }
      for (let i = 0; i < N; i++) {
        const c = i * TAU / N + .3, ov = Math.PI / N + .15 * lap(o) - .25 * w, lift = q => 2.4 * q * lap(o) + 27 * w * clamp((q - .2) / .8) ** 1.8, up = q => lift(q) + 1.3 + 3.2 * (1 - q * q) + 8 * Math.exp(-((q / .26) ** 2)), U = [], D = [], pl = wall;
        const cr = q => R + 54 - 24 * S.c + 5 * Math.sin(q * 5 + i * 2) + 26 * q * q + 7 * q * jit(i), aw = .36 * 156 / (OV.A + 58), fb = []; for (let n = -14; n <= 14; n++) fb.push(pl(cr(n / 14), c + n / 14 * aw));
        strand(fb, 8); for (let n = 0; n < 5; n++) { const id = i * 9 + n, q = -.8 + .4 * n + .3 * (hash(id * 3 + 5) - .5), k = clamp(q * .9 + .34 * (hash(id * 5 + 2) - .5), -.95, .95); tether(pl(up(q) + 1, c + q * ov), pl(cr(k) - 3, c + k * aw), id, S.c) }
        for (let n = 0; n <= 40; n++) { const q = n / 20 - 1, a = c + q * ov, dn = lift(q) - 1.3 - 3 * (1 - q * q); U.push(pl(up(q), a)); D.push(pl(dn, a)) }
        poly(between(U, D), '#96d0a4', EDGE, 1.6); const [x, y] = pl(R + 4, c); const v = nrm(c); ell(x, y, 17, 5.4, NUC, NUCL, 1.2, Math.atan2(v[1], v[0]) + Math.PI / 2)
      }
      for (let j = 0; j < N; j++) { const a = reach(ang(j), 165), b = wall(-30, ang(j)); inflow([0, .33, .66, 1].map(u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]), 12, w) }
      if (S.c > .02) { g.globalAlpha = seg(S.c, .02, .3); for (const sg of [-1, 1]) for (const x of [-105, 0, 105]) { const a = OV.B + 175, b = OV.B + 68; arrow(x, sg * a, x, sg * lerp(a, b, .35 + .65 * S.c), SLACK, 9) } g.globalAlpha = 1 }
      if (o > .02) { g.globalAlpha = seg(o, .02, .3); for (const i of [1, 4]) { const p = wall(96, i * TAU / N + .3), sg = p[1] < 0 ? 1 : -1; arrow(p[0] - sg * 62, p[1], p[0] - sg * 62 + sg * 124 * (.35 + .65 * o), p[1], PULL, 13) } g.globalAlpha = 1 }
      for (const p of C) if (p.st === 1) { const G = wall(0, ang(p.j)), v = nrm(ang(p.j)), n = Math.exp(-((Math.hypot(p.x - G[0], p.y - G[1]) / 34) ** 2)), z = size(p.k) * 1.15, a = Math.atan2(-v[1], -v[0]); if (p.k === 'w') pac(p.x, p.y, z * 1.35, a, t + p.i, 0); else bit(p.k, p.x, p.y, z * (1 - .08 * n), p.i, 1, t) }
      g.transform(1, 0, SK, 1, 0, 0); if (S.c < .15) measure(0, 15, OV.A - 16, o > .5 ? GRN : INK, times(o)); g.restore();
      const y = H / 2 - RR * 1.8 * .66 - 200 - fs(20) * .4; tag(0, Math.max(26, y), S.c > .3 ? '垂直応力（縦の力）で、つぶれて閉じる' : o < .3 ? '張ったフィラメントが内腔を保つ' : w < .8 ? 'ずり応力（横の力）で、管が広がる' : '管が広がりながら、すき間ができる', INK, { z: 22, al: 'c' })
    }
  };

  // ---------------------------------------------------------------- 再吸収: 左が初期リンパ管、右が毛細血管。タンパク質などが取り込まれて減ると、余分な水分が毛細血管へ戻る
  const VK = 'pdgdpdwdpdgdpdpdgd', E = []; for (let i = 0; i < 54; i++) E.push({ k: VK[i % 18], i, st: 0, x: null, ph: rnd(0, 6), a: 1 });
  const osmo = {
    m: 0,                                          // 閉じたままの間に、間質にたまったタンパク質など(0〜1)
    k: 1,                                          // 間質に残っているタンパク質などの割合(0〜1) = 膠質浸透圧の目安
    geo() { const c = Math.min(W / 2 - 96, 330); return { L: -c, C: c, r: 44 * (1 + .6 * S.o + .06 * S.c) * (1 - .12 * S.c), top: H * .2 } },
    put(p) { const c = Math.min(W / 2 - 96, 330); p.x = rnd(-c + 128, c - 66); p.y = rnd(H * .27, H - 70); p.st = 0; p.a = 0 },
    step(dt) {
      const G = this.geo(), open = gapOf(S.o), sol = E.filter(p => p.k !== 'd'), left = sol.filter(p => p.st === 0).length / sol.length, water = E.filter(p => p.k === 'd' && p.st === 0).length; this.k = lerp(this.k, left, Math.min(1, dt * 2.2)); this.m = clamp(this.m + dt * (S.c > .5 ? .15 : S.o > .3 ? -.5 : -.08));
      const rows = Math.max(3, Math.floor((H - G.top - 60) / 74)); let n = E.filter(p => p.st === 1).length;
      for (const p of E) {
        if (p.x === null) { this.put(p); p.a = 1 } p.a = Math.min(1, p.a + dt * 1.4);
        if (p.st === 0) {
          p.x += Math.sin(p.ph + t * .9) * 5 * dt; p.y += Math.cos(p.ph * 2 + t * .7) * 5 * dt;
          if (p.k !== 'd' || p.i % 6 === 1) { if (open > .5 && n < 12 && left > .26 && Math.random() < dt * .36) { p.st = 1; p.f = 0; p.sx = p.x; p.sy = p.y; p.ty = G.top + 37 + 74 * clamp(Math.round((p.y - G.top - 37) / 74), 0, rows - 1); n++ } }
          else if (this.k < .5 && water > 6 && Math.random() < dt * .24) { p.st = 3; p.f = 0; p.sx = p.x; p.sy = p.y; p.ty = clamp(p.y + rnd(-20, 20), 40, H - 90) }
        } else if (p.st === 1) {
          p.f += dt * (open < .45 && p.f < .75 ? -1.5 : .62); if (p.f <= 0) { p.st = 0; p.x = p.sx; p.y = p.sy; continue } const u = clamp(p.f), e = u * u * (3 - 2 * u); p.x = lerp(p.sx, G.L + G.r * .35, e); p.y = lerp(p.sy, p.ty, Math.min(1, e * 1.5)); if (p.f >= 1) { p.st = 2; p.v = .35; p.vt = rnd(-.5, .5) }
        } else if (p.st === 3) { p.f += dt * .5; const u = clamp(p.f), e = u * u * (3 - 2 * u); p.x = lerp(p.sx, G.C - 14, e); p.y = lerp(p.sy, p.ty, e); if (p.f >= 1) { p.st = 4; p.q = p.x - G.C; p.qt = rnd(-22, 22) } }
        else if (p.st === 2) { p.v = lerp(p.v, p.vt, dt); p.x = G.L + G.r * p.v; p.y += dt * 62; if (p.y > H + 20) p.st = 9 }
        else if (p.st === 4) { p.q = lerp(p.q, p.qt, dt); p.x = G.C + p.q; p.y += dt * 105; if (p.y > H + 20) p.st = 9 }
        else if (open < .1 && Math.random() < dt * .55) this.put(p)      // 閉じている間に、毛細血管からしみ出した分がまたたまる
      }
    },
    draw() {
      const G = this.geo(), o = S.o, w = gapOf(o), { L, C: cx, r, top } = G, bot = H + 30, slack = S.c; g.lineCap = g.lineJoin = 'round';
      // 毛細血管
      const bg = g.createLinearGradient(cx - 40, 0, cx + 40, 0); for (const [a, c] of [[0, '#f0a49c'], [.5, '#fbd0c8'], [1, '#ec9a92']]) bg.addColorStop(a, c); g.fillStyle = bg; g.fillRect(cx - 40, -20, 80, H + 40);
      const M = Math.ceil(H / 78) + 2; for (let i = 0; i < M; i++) { const y = (i * 78 + t * 105) % (M * 78) - 78; ell(cx + 5 * Math.sin(i * 2.1), y, 27, 13, '#d8343c', '#8e1a26', 2, .5); ell(cx + 5 * Math.sin(i * 2.1), y, 13, 5, '#b8242e', null, 1, .5);
        // 血管内のタンパク質(大きさは間質・リンパ管の中と同じ)と、ところどころに白血球(顔は流れる方向)
        const wy = i % 3 === 1, lx = cx + 8 * Math.sin(i * 1.7); if (wy) bit('w', lx, y + 39, size('w'), i, 1, t, Math.PI / 2);
        for (const [n, [a, b]] of [[-25, 25], [0, 29], [25, 24], [-27, 49], [-4, 51], [20, 47]].entries()) { const x = cx + a + 2 * jit(i * 31 + n), Y = y + b + 2 * jit(i * 17 + n + 90) + 1.5 * Math.sin(t * 2 + n); if (!wy || Math.hypot(x - lx, Y - y - 39) > 24) spr('p' + (i + n) % 4, x, Y, size('p')) } }
      for (const sg of [-1, 1]) for (let y = -40, i = 0; y < bot; y += 92, i++) { line([[cx + sg * 42, y + 4], [cx + sg * 42, y + 88]], '#a8323c', 9); line([[cx + sg * 42, y + 4], [cx + sg * 42, y + 88]], '#e77f7c', 6); ell(cx + sg * 43, y + 46, 5, 15, NUC, NUCL, 1.2) }
      // 初期リンパ管(先端は閉じた袋)
      const wallX = y => r * Math.sqrt(1 - (1 - clamp((y - top) / 74)) ** 2), side = sg => { const c = []; for (let y = top; y <= bot; y += y < top + 20 ? 2 : 6) c.push([L + sg * wallX(y), y]); return c };
      const lg = g.createLinearGradient(L - r, 0, L + r, 0); for (const [a, c] of [[0, '#a9dbb7'], [.5, '#e4f6e9'], [1, '#a9dbb7']]) lg.addColorStop(a, c); poly(between(side(-1), side(1)), lg);
      for (const sg of [-1, 1]) strand(vert(y => L + sg * (r + 42 - 6 * slack) + 5 * Math.sin(y / 60 + sg), top - 30, bot), 8);
      for (const p of E) if (p.st === 2) bit(p.k, p.x, p.y, size(p.k), p.i, 1, t, Math.PI / 2); else if (p.st === 4) bit(p.k, p.x, p.y, size(p.k), p.i, 1, t);
      for (const sg of [-1, 1]) for (let y = top, i = 0; y < bot; y += 74, i++) {      // 壁の細胞。ふだんは端が重なり、広がると間が開く
        const a = y + (i ? 15 * w - 5 * lap(o) : 3 * w), b = y + 74 - 15 * w + 5 * lap(o), c = []; for (let k = 0; k <= 16; k++) { const v = lerp(a, b, k / 16); c.push([L + sg * (wallX(v) + 2.5 * lap(o) * (k / 8 - 1) + 15 * w * clamp((k / 16 - .55) / .45) ** 1.7), v]) } line(c, EDGE, 9); line(c, '#96d0a4', 6); const m = c[8]; ell(m[0], m[1], 5, 13, NUC, NUCL, 1.2);
        for (const k of [3, 8, 13]) { const q = c[k], id = i * 7 + k + (sg > 0 ? 300 : 0), yb = q[1] + 14 * jit(id); tether([q[0] + sg * 5, q[1]], [L + sg * (r + 38 - 6 * slack) + 5 * Math.sin(yb / 60 + sg), yb], id, slack) }
      }
      for (const p of E) if (p.st < 2 || p.st === 3) bit(p.k, p.x, p.y, size(p.k) * (p.k === 'd' ? 1.1 : 1), p.i, p.a, t, Math.PI);
      // 閉じたままだと、タンパク質などがたまっていく
      if (this.m > 0) for (let i = 0, N = 77, a = L + r + 66, b = cx - 62; i < N; i++) { const q = clamp(this.m * (N + 6) - i, 0, 6) / 6; if (q > 0) { const k = 'pdpgpdp'[(i * 3 + (i / 7 | 0)) % 7]; bit(k, lerp(a, b, ((i * 5 % 11) + .5 + .42 * jit(i + 7)) / 11) + 5 * Math.sin(t * .8 + i), lerp(H * .29, H - 66, ((i * 5 % 7) + .5 + .42 * jit(i * 3 + 50)) / 7) + 5 * Math.cos(t * .6 + i * 2), size(k), i, q, t) } }
      const back = seg(1 - this.k, .42, .66), mx = (L + cx) / 2, jam = seg(this.m, .45, .8);
      for (const f of [.46, .75]) {                // リンパ管へ入る分は少ない: 細く長い黄色の矢印
        if (w < .35) continue; const y = top + 74 * Math.round((H * f - top) / 74), x = L + r - 14, X = lerp(x, mx + 14, .6), P = [[X, y - 18], [lerp(X, x, .35), y - 20.4], [lerp(X, x, .7), y - 13.2], [x, y]];
        g.save(); g.globalAlpha = seg(w, .35, .75); curved(P, '#ffd400', 4, 0, '#7a5200'); g.restore()
      }
      if (back > .02) { g.globalAlpha = back; for (const f of [.4, .66]) { const y = H * f; curved([[mx + 24, y + 22], [mx + 70, y + 30], [cx - 90, y + 20], [cx - 14, y + 4]], '#125cd6', 16) } g.globalAlpha = 1 }
      if (jam > 0) { g.globalAlpha = jam; for (const f of [.4, .66]) { const y = H * f; curved([[mx + 64, y + 20], [mx + 100, y + 25], [cx - 130, y + 20], [cx - 76, y + 9]], '#125cd6', 5) } tag(cx + 84, H * .5 + 14, '水分が戻りにくい', FLOW, { z: 22, al: 'r' }); g.globalAlpha = 1 }
      tag(L, top - 34, '初期リンパ管', GRN, { z: 22, al: 'c' }); tag(cx, W < 800 ? 84 : 26, '毛細血管', RED, { z: 22, al: 'c' });
      if (back > .3) { g.globalAlpha = seg(back, .3, .8); tag(cx + 84, H * .5 + 14, '水分が再吸収', FLOW, { z: 22, al: 'r' }); g.globalAlpha = 1 }
      // 膠質浸透圧の目盛り: 血管内は変わらず、間質液だけ下がるので、差が大きくなる
      const z = fs(20), bw = 170, x0 = mx - 44, v = .12 + .5 * clamp(this.k) + .19 * this.m, V = .88, ya = 26 + z * 1.75, yb = ya + z * 1.45; tag(mx + 8, 24, '膠質浸透圧', INK, { z: 20, al: 'c' });
      for (const [y, q, s, c, d] of [[ya, V, '血管内', '#e0605c', RED], [yb, v, '間質液', '#9a6cc8', '#6a3a9c']]) { g.beginPath(); g.roundRect(x0, y - 9, bw, 18, 9); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = d; g.lineWidth = 2; g.stroke(); g.beginPath(); g.roundRect(x0 + 3, y - 6, (bw - 6) * q, 12, 6); g.fillStyle = c; g.fill(); g.font = `700 ${z}px ${FONT}`; g.fillStyle = d; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(s, x0 - 8, y + 1) }
      const xa = x0 + 3 + (bw - 6) * v, xb = x0 + 3 + (bw - 6) * V, yd = yb + z * .95; line([[xa, yb + 2], [xa, yd + 5]], INK, 2); line([[xb, ya + 4], [xb, yd + 5]], INK, 2); line([[xa, yd], [xb, yd]], INK, 3); tag((xa + xb) / 2, yd + z * 1.05, this.m > .5 ? '差が小さい' : this.k < .6 ? '差が大きい' : '差', INK, { z: 20, al: 'c' })
    }
  };

  // ---------------------------------------------------------------- 画面と時間
  // 「全体」は輪切りと並べて同時に動かす(横長なら左右、縦長なら上下)。w・h は画面上の大きさ、mw・mh は最低限入れる広さ
  function panes() {
    const w = cv.clientWidth, h = cv.clientHeight, one = (v, mw, mh) => [{ v, x: 0, y: 0, w, h, mw, mh, key: true }];
    if (S.tab === 1) return one(zoom, 640, 560); if (S.tab === 2) return one(ring, 640, 640); if (S.tab === 4) return one(osmo, 640, 560);
    if (w > h * 1.15) { const a = Math.round(w * .56); return [{ v: whole, x: 0, y: 0, w: a, h, mw: 560, mh: 560, key: true }, { v: ring, x: a, y: 0, w: w - a, h, mw: 620, mh: 560 }] }
    const a = Math.round(h * .55); return [{ v: whole, x: 0, y: 0, w, h: a, mw: 560, mh: 400 }, { v: ring, x: 0, y: a, w, h: h - a, mw: 620, mh: 560, key: true }]
  }
  function enter(p, L) { const fit = p => Math.min(p.w / p.mw, p.h / p.mh) * (p.v === ring ? RR / R0 : 1); SC = L.length > 1 ? Math.min(...L.map(fit)) * (p.v === ring ? R0 / RR : 1) : Math.min(p.w / p.mw, p.h / p.mh); W = p.w / SC; H = p.h / SC; const o = p.v.at; if (!o || Math.abs(o[0] - W) + Math.abs(o[1] - H) > 1) { p.v.at = [W, H]; for (const q of p.v === whole ? Q : p.v === ring ? C : p.v === osmo ? E : []) q.x = null } }
  const NAME = [['d', '水'], ['p', 'タンパク質'], ['w', '白血球'], ['g', '老廃物']];
  function names() {                               // 粒の名前: 下にまとめて1列
    const z = fs(20), r = z * .72; g.font = `700 ${z}px ${FONT}`; const ws = NAME.map(([, s]) => r * 2 + 6 + g.measureText(s).width + z * .8), tot = ws.reduce((a, b) => a + b); let x = -W / 2 + 12; const y = H - z * 1.2;
    g.beginPath(); g.roundRect(x - 4, y - z * .95, tot + 8, z * 1.9, z * .4); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
    NAME.forEach(([k, s], i) => { bit(k, x + r + 2, y, k === 'w' ? r * .72 : r, 1, 1, 1); g.font = `700 ${z}px ${FONT}`; g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x + r * 2 + 6, y + 1); x += ws[i] })
  }
  let said = '';
  const say = () => S.c > .5 ? '繋留フィラメントがたるみ、つぶれてすき間が閉じる。まわりの水分や老廃物は回収されない' : S.c > .06 ? S.up ? '縦の力がなくなると、フィラメントが張って元の形に戻る' : 'ごく弱い垂直応力（縦の力）が加わっただけで、つぶれはじめる' : S.o < .06 ? 'ふだんは繋留フィラメントが張っている。ふちは重なって閉じている' : !S.up && S.o < .9 ? '引っ張る力がなくなると元の太さに戻り、すき間が閉じる' : gapOf(S.o) < .6 ? 'ごく弱いずり応力（横の力）でずらすと、繋留フィラメントに引かれて広がる' : S.tab === 4 ? osmo.k < .55 ? '血管内との膠質浸透圧の差が大きくなり、余分な水分が毛細血管に取り込まれる' : 'タンパク質や白血球、老廃物などが、水分とともに取り込まれる' : 'ボタン結合の間のすき間から、タンパク質や白血球、老廃物などが、水分とともに流れ込む';
  function step(dt) {
    if (S.tab === 3) return;
    t += dt; if (S.on) S.clock = (S.clock + dt) % CYC; const to = S.on ? cycle(S.clock) : S.man, z = S.z; S.z += clamp(to - z, -1.6 * dt, 1.6 * dt); if (Math.abs(S.z - z) > 1e-4) S.up = S.z > z;
    S.o = Math.max(0, S.z); S.c = Math.max(0, -S.z); if (S.on) $('rng').value = 100 * S.z; if (!cv.clientWidth || !cv.clientHeight) return; const L = panes(); for (const p of L) { enter(p, L); p.v.step(dt) }
  }
  function paint() {
    if (S.tab === 3) { const s = '声の解説つき。2分57秒'; if (s !== said) $('say').textContent = said = s; return }
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fbe3dc'; g.fillRect(0, 0, w, h); const L = panes();
    for (const p of L) {
      enter(p, L); g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.beginPath(); g.rect(p.x, p.y, p.w, p.h); g.clip(); g.setTransform(SC * dpr, 0, 0, SC * dpr, (p.x + p.w / 2) * dpr, p.y * dpr); p.v.draw(); if (p.key) names();
      if (p.v === ring && L.length > 1) tag(-W / 2 + 10, fs(20), '輪切り', '#fff', { z: 20, bg: INK, bd: INK }); g.restore()
    }
    if (L.length > 1) { const p = L[1]; g.setTransform(dpr, 0, 0, dpr, 0, 0); line(p.x ? [[p.x, 0], [p.x, p.h]] : [[0, p.y], [p.w, p.y]], '#fff', 5) }
    const s = say(); if (s !== said) $('say').textContent = said = s
  }
  const sync = () => { const mv = $('mov'); if (mv) { mv.hidden = S.tab !== 3; cv.hidden = $('copy').hidden = !mv.hidden; $('bar').hidden = !mv.hidden; if (mv.hidden) mv.pause() } $('go').setAttribute('aria-pressed', S.on); $('go').textContent = S.on ? '止める' : '動かす'; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', +b.dataset.t === S.tab)) };
  $('go').onclick = () => { S.on = !S.on; if (S.on) S.clock = S.z > .5 ? 2.4 : S.z < -.5 ? 8.8 : .4; else S.man = S.z; sync() };
  $('rng').oninput = e => { S.on = false; S.man = Math.abs(e.target.value) < 8 ? 0 : e.target.value / 100; sync() };
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => { S.tab = +b.dataset.t; sync() });
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { S.on = false; S.man = S.z = 1 }
  window.seamPts = () => { const L = panes(); enter(L[0], L); zoom.set(); const c = q => [q[0] * SC + cv.clientWidth / 2, q[1] * SC], G = zoom.gaps(); return { lobes: G.map(s => c(s.c)), buttons: [...new Map(G.flatMap(s => [s.a, s.b]).map(q => [q.map(Math.round).join(), c(q)])).values()], sc: SC } };
  window.probe = (tab, o, sec) => { S.tab = tab; S.on = o === null; if (!S.on) { S.man = o; $('rng').value = 100 * o } sync(); for (let i = 0; i < sec * 30; i++) step(1 / 30); paint() };      // 検査用: 時間を進めて1枚描く
  let last = 0; const loop = now => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; step(dt); paint(); requestAnimationFrame(loop) };
  $('rng').value = 0; sync(); requestAnimationFrame(loop)
}
