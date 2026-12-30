// 解説動画(~/waistdown_video の make_video / make_collapse / make_pec / make_katakori)と同じ式・同じ絵を、画面の上で動かす
'use strict';
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = t => Math.min(1, Math.max(0, t));
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t) }, seg = (t, a, b) => ease((t - a) / (b - a));
const mix = (c, d, t) => c.map((v, i) => Math.round(lerp(v, d[i], t))), css = c => `rgb(${c})`;
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const BG = [250, 247, 241], INK = [43, 45, 54], SUB = [110, 112, 122], WAIST = [18, 128, 142], CHEST = [217, 84, 77], SKIN = [226, 208, 190], WHITE = [255, 255, 255];
const PINK = [214, 60, 160], MUS = [222, 128, 126], MUSD = [190, 44, 48], BONE = [241, 231, 205], BD = [150, 130, 95], LUNG = [184, 192, 230], LD = [110, 120, 180], HEART = [186, 40, 52], BLUE = [74, 112, 196], ORG = [238, 170, 30];

// ---- 論文の式 (楕円断面 k=a/b、Ramanujan の近似)
const Fk = k => { const a = Math.sqrt(k), b = 1 / a; return (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) / 2 };
const areaC = (C, k) => C * C / (4 * Math.PI * Fk(k) ** 2), CofA = (A, k) => 2 * Math.sqrt(Math.PI * A) * Fk(k);
const ab = (A, k) => { const r = Math.sqrt(A / Math.PI); return [r * Math.sqrt(k), r / Math.sqrt(k)] };
const K0 = 1.6, K1 = 1.1, AT0 = areaC(90, K0), AA0 = areaC(80, K0);
function bodyModel(p) { const k = lerp(K0, K1, p), AT = areaC(90, k), AA = AA0 * (1 - (AT - AT0) / AA0); return { k, AT, AA, Cw: CofA(AA, k), Cr: CofA(AA0, k) } }

// ---- なめらかな曲線 (scipy の PchipInterpolator と同じ)
function pchip(x, y) {
  const n = x.length, h = [], m = [], d = Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; m[i] = (y[i + 1] - y[i]) / h[i] }
  const edge = (h0, h1, m0, m1) => { const v = ((2 * h0 + h1) * m0 - h0 * m1) / (h0 + h1); return Math.sign(v) !== Math.sign(m0) ? 0 : Math.sign(m0) !== Math.sign(m1) && Math.abs(v) > 3 * Math.abs(m0) ? 3 * m0 : v };
  d[0] = edge(h[0], h[1], m[0], m[1]); d[n - 1] = edge(h[n - 2], h[n - 3], m[n - 2], m[n - 3]);
  for (let i = 1; i < n - 1; i++) { if (m[i - 1] * m[i] <= 0) { d[i] = 0; continue } const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; d[i] = (a + b) / (a / m[i - 1] + b / m[i]) }
  return q => { let i = 0; while (i < n - 2 && q >= x[i + 1]) i++; const s = (q - x[i]) / h[i], s2 = s * s, s3 = s2 * s; return y[i] * (2 * s3 - 3 * s2 + 1) + h[i] * d[i] * (s3 - 2 * s2 + s) + y[i + 1] * (3 * s2 - 2 * s3) + h[i] * d[i + 1] * (s3 - s2) };
}
const interp = (q, xs, ys) => { if (q <= xs[0]) return ys[0]; const n = xs.length; if (q >= xs[n - 1]) return ys[n - 1]; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; xs[m] <= q ? a = m : b = m } return lerp(ys[a], ys[b], (q - xs[a]) / (xs[b] - xs[a])) };

// ---- 描く道具
class Pen {
  constructor(g) { this.g = g; this.k = 1 }
  poly(p, c) { const g = this.g; g.fillStyle = css(c); g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill() }
  line(p, c, w) { const g = this.g; g.strokeStyle = css(c); g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke() }
  dash(p, c, w) { this.g.setLineDash([12, 12]); this.line(p, c, w); this.g.setLineDash([]) }
  arrow(x0, y0, x1, y1, c, w) {
    const L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return; const u = (x1 - x0) / L, v = (y1 - y0) / L, h = w * 2.4, bx = x1 - u * h, by = y1 - v * h;
    if (L > h) this.line([[x0, y0], [bx, by]], c, w); this.poly([[x1, y1], [bx - v * h * .75, by + u * h * .75], [bx + v * h * .75, by - u * h * .75]], c)
  }
  // 字の大きさは、画面で見た時の大きさ(px)で決める
  text(x, y, s, px, c = INK, an = 'center', w = 700) { const g = this.g; g.font = `${w} ${px / this.k}px "Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif`; g.textAlign = an; g.textBaseline = 'middle'; g.fillStyle = css(c); g.fillText(s, x, y) }
}
const ell = (cx, cy, a, b, n = 90) => Array.from({ length: n + 3 }, (_, i) => [cx + a * Math.cos(TAU * i / n), cy + b * Math.sin(TAU * i / n)]);

// ---- 1. 身体を筒にする
const ZK = [0, 10, 26, 44, 54, 58, 61, 67], ZS = lin(0, 67, 90), TH = lin(0, TAU, 73);
function torso(cv, cx, base, sc, p, yaw) {
  const m = bodyModel(p), [aw, bw] = ab(m.AA, m.k), [at, bt] = ab(m.AT, m.k), [a0, b0] = ab(areaC(90, 1.4), 1.4), [a1, b1] = ab(areaC(94, 1.4), 1.4);
  const fa = pchip(ZK, [a0, a1, aw, at, 17.2, 10.5, 6, 5.4]), fb = pchip(ZK, [b0, b1, bw, bt, lerp(7.6, 8.6, p), 6.6, 5.6, 5.2]);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), tl = 14 * Math.PI / 180, te = Math.sin(tl), ce = Math.cos(tl), Ln = Math.hypot(.5, .72, .48), L = [-.5 / Ln, -.72 / Ln, .48 / Ln];
  const R = ZS.map(z => { const a = fa(z), b = fb(z); return TH.map(t => { const X = a * Math.cos(t), Y = b * Math.sin(t), x = X * cy - Y * sy, y = X * sy + Y * cy; return [x, y, z, cx + sc * x, base - sc * (z * ce + y * te)] }) });
  // 1段ずつ帯にして、横方向の明るさの変化はグラデーションで塗る(見える面だけ)
  const g = cv.g, N = TH.length - 1, front = []; g.lineWidth = 1; g.lineJoin = 'round';
  for (let i = 0; i < ZS.length - 1; i++) {
    const z = ZS[i], col = mix(mix(SKIN, WAIST, .55 * Math.exp(-(((z - 26) / 5.5) ** 2))), CHEST, .5 * Math.exp(-(((z - 44) / 5.5) ** 2))), lit = [];
    for (let j = 0; j < N; j++) {
      const A = R[i][j], B = R[i][j + 1], C = R[i + 1][j], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) + 1e-9;
      lit.push((-n[1] * ce + n[2] * te) / l > -.02 ? .56 + .5 * clamp((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / l) : 0)
    }
    let s = 0; while (s < N && !(lit[s] && !lit[(s + N - 1) % N])) s++; const run = []; for (let k = 0; k < N && lit[(s + k) % N]; k++) run.push((s + k) % N);
    front.push(run); if (run.length < 2) continue;
    if (run.length > N * .54) { // 肩など、後ろ側まで見える段は、面を1枚ずつ奥から塗る
      lit.map((v, j) => [R[i][j][1], j, v]).filter(e => e[2]).sort((a, b) => b[0] - a[0]).forEach(([, j, v]) => { g.fillStyle = g.strokeStyle = css(col.map(e => Math.min(255, Math.round(e * v)))); g.beginPath(); [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]].forEach((e, k) => k ? g.lineTo(e[3], e[4]) : g.moveTo(e[3], e[4])); g.closePath(); g.fill(); g.stroke() }); continue
    }
    const lo = run.concat(run.at(-1) + 1).map(j => R[i][j]), hi = run.concat(run.at(-1) + 1).map(j => R[i + 1][j]), x0 = lo[0][3], x1 = lo.at(-1)[3], gr = g.createLinearGradient(x0, 0, x1, 0);
    run.forEach((j, k) => { if (k % 3 && k !== run.length - 1) return; gr.addColorStop(clamp(((lo[k][3] + lo[k + 1][3]) / 2 - x0) / (x1 - x0)), css(col.map(e => Math.min(255, Math.round(e * lit[j]))))) });
    g.fillStyle = g.strokeStyle = gr; g.beginPath(); lo.forEach((e, k) => k ? g.lineTo(e[3], e[4]) : g.moveTo(e[3], e[4])); hi.reverse().forEach(e => g.lineTo(e[3], e[4])); g.closePath(); g.fill(); g.stroke()
  }
  cv.poly(R.at(-1).map(e => [e[3], e[4]]), SKIN.map(v => Math.min(255, Math.round(v * 1.06))));
  for (const [zz, c] of [[26, WAIST], [44, CHEST]]) {
    const i = ZS.reduce((b, z, k) => Math.abs(z - zz) < Math.abs(ZS[b] - zz) ? k : b, 0), r = front[i]; cv.line(r.concat(r.at(-1) + 1).map(j => [R[i][j][3], R[i][j][4]]), c, 7)
  }
  return m
}
function sectionEll(cv, cx, cy, A, k, A0, col, name) {
  const f = 8, [a, b] = ab(A, k), [a0, b0] = ab(A0, K0); cv.poly(ell(cx, cy, a * f, b * f), mix(BG, col, .28)); cv.line(ell(cx, cy, a * f, b * f), col, 7); cv.dash(ell(cx, cy, a0 * f, b0 * f), SUB, 3); cv.text(cx, cy, name, 15, col)
}
function drawTube(cv, t, p, o = {}) {
  const m = torso(cv, 0, 0, 10, p, o.yaw || 0); sectionEll(cv, 385, -480, m.AT, m.k, AT0, CHEST, '胸'); sectionEll(cv, 385, -190, m.AA, m.k, AA0, WAIST, 'ウエスト');
  if (o.move > .05) for (const dx of [-34, 0, 34]) { const y = -215 - 60 * ((t * .9) % 1); cv.g.globalAlpha = o.move; cv.arrow(dx, y, dx, y - 80, WHITE, 9); cv.g.globalAlpha = 1 }
}
drawTube.box = [-215, -745, 755, 800];

// ---- 2. 胸郭とお腹 (中身の体積は一定)
const solved = new Map();
const BODY = {
  z: [-20, -10, 0, 10, 22, 32, 43, 51, 58, 67], b: [[-6.5, -8.5, -13.5, -11, -7, -8.5, -10.5, -9.5, -5.5, -4.5], [-6, -8.5, -14.5, -11.5, -6.5, -10.5, -13.5, -10.5, -3, 1]],
  f: [[8.5, 9, 9.5, 10, 10.2, 11.5, 13.5, 10, 5, 4.5], [9, 9.5, 9.5, 10, 9.5, 8, 6.8, 6.5, 6.5, 9.5]], w: [15, 16, 16.5, 15.5, 13, 14, 14.5, 14, 9, 6], zc: [1, 55], zd: 27, bump: [13, 10, 2.4], inset: 2, V0: null,
  solve(p) {
    const key = Math.round(p * 2000); if (this.V0 !== null && solved.has(key)) return solved.get(key);
    const mk = q => pchip(this.z, q[0].map((a, i) => lerp(a, q[1][i], p))), zs = lin(...this.zc, 240), dz = zs[1] - zs[0], fb = mk(this.b), ff = mk(this.f), fw = pchip(this.z, this.w), [c0, c1] = this.zc, bu = this.bump;
    const bp = z => Math.exp(-((Math.abs(z - bu[0]) / bu[1]) ** bu[2])), cap = zs.map(z => Math.sqrt(Math.max(0, 1 - Math.abs(2 * (z - c0) / (c1 - c0) - 1) ** 5))), b = zs.map(z => fb(z) + this.inset), f = zs.map(z => ff(z) - this.inset), g = zs.map((z, i) => Math.PI / 2 * fw(z) * cap[i] ** 2);
    let V = 0, U = 0; zs.forEach((z, i) => { V += g[i] * (f[i] - b[i]) * dz; U += g[i] * bp(z) * dz }); const B = this.V0 === null ? 0 : (this.V0 - V) / U;
    let S = 0, VT = 0, VA = 0; const cum = [], cb = [], cf = [];
    zs.forEach((z, i) => { const F = f[i] + B * bp(z), A = g[i] * (F - b[i]), h = (F - b[i]) / 2 * cap[i], m = (b[i] + F) / 2; S += A; cum.push(S); cb.push(m - h); cf.push(m + h); z >= this.zd ? VT += A * dz : VA += A * dz });
    const r = { V: S * dz, VT, VA, B, zs, cb, cf, cum: cum.map(v => v / S), back: fb, front: z => ff(z) + B * bp(z) }; if (this.V0 !== null) { if (solved.size > 300) solved.clear(); solved.set(key, r) } return r
  }
};
BODY.V0 = BODY.solve(0).V;
const DOT = (() => { let s = 4; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, u = [...Array(64).keys()]; for (let i = 63; i > 0; i--) { const j = Math.floor(r() * (i + 1));[u[i], u[j]] = [u[j], u[i]] } return u.map((v, i) => [(i + .5) / 64, (v + .5) / 64]) })();
function person(cv, cx, base, sc, p) {
  const P = (x, z) => [cx + x * sc, base - z * sc], m = BODY.solve(p), hx = lerp(1.2, 9.5, p), hz = lerp(78, 75.5, p), ta = lerp(0, -.12, p), dk = mix(SKIN, INK, .28), head = [];
  for (let i = 0; i <= 120; i++) { const a = TAU * i / 120; let x = 8.8 * Math.cos(a) + 1.7 * Math.exp(-(((a - 6.18) / .14) ** 2)) + 1.7 * Math.exp(-(((a + .1) / .14) ** 2)), z = 11.2 * Math.sin(a); head.push(P(hx + x * Math.cos(ta) - z * Math.sin(ta), hz + x * Math.sin(ta) + z * Math.cos(ta))) }
  const z = lin(-20, 67, 100), Fr = z.map(q => P(m.front(q), q)), Bk = z.map(q => P(m.back(q), q));
  cv.poly([...Fr, ...Bk.slice().reverse()], SKIN); cv.poly([P(m.back(67), 66.8), P(m.front(67), 66.8), P(hx + 3.5, 72), P(hx - 5.5, 72)], SKIN);
  const kd = m.zs.findIndex(q => q >= BODY.zd);
  for (let i = 0; i < 16; i++) {
    const e = i / 16, o = 1 - e, g = e * .38, L = [], R = []; m.zs.forEach((q, j) => { const mid = m.cb[j] + (m.cf[j] - m.cb[j]) * .38; L.push(P(mid + (m.cb[j] - mid) * o, q)); R.push(P(mid + (m.cf[j] - mid) * o, q)) });
    for (const [a, b, c] of [[0, kd + 1, mix(WAIST, [225, 245, 245], .3 + g)], [kd, 999, mix(CHEST, [255, 235, 230], .3 + g)]]) cv.poly([...L.slice(a, b), ...R.slice(a, b).reverse()], c)
  }
  cv.g.fillStyle = '#fff'; for (const [v, u] of DOT) { const q = interp(v, m.cum, m.zs), b = interp(q, m.zs, m.cb), f = interp(q, m.zs, m.cf), [x, y] = P(b + (f - b) * (.1 + .8 * u), q); cv.g.beginPath(); cv.g.arc(x, y, 4, 0, TAU); cv.g.fill() }
  for (const q of [52, 47.5, 43, 38.5, 34]) cv.line(lin(.08, 1, 24).map(s => { const a = q - (2.2 + 2.4 * p) * s ** 1.4 + 1; return P(lerp(m.back(a) + 1.6, m.front(a) - 1.6, s), a) }), mix(CHEST, INK, .45), 5);
  cv.line([P(interp(BODY.zd, m.zs, m.cb), BODY.zd), P(interp(BODY.zd, m.zs, m.cf), BODY.zd)], INK, 5); cv.line(Fr, dk, 6); cv.line(Bk, dk, 6);
  cv.line([P(m.back(67), 67), P(hx - 5.5, 72)], dk, 6); cv.line([P(m.front(67), 67), P(hx + 3.5, 72)], dk, 6); cv.poly(head, SKIN); cv.line(head.concat([head[1]]), dk, 6); return [P, m, hx, hz]
}
const squash = (cv, P, m, a, zs) => { if (a > .05) for (const q of zs) { const x = m.front(q); cv.arrow(...P(x + 3 + 9 * a, q + 3 * a), ...P(x + 2.4, q), CHEST, 12) } };
const push = (cv, P, m, a, c, inward) => { if (a > .02) for (const q of [8, 13, 18]) { const x = m.front(q), L = 9 * a; inward ? cv.arrow(...P(x + 2 + L, q), ...P(x + 2, q), c, 11) : cv.arrow(...P(x + 1.5, q), ...P(x + 1.5 + L, q), c, 11) } };
const flow = (cv, P, m, t, up) => { const h = (t * .8) % 1, [q0, q1] = up ? [24, 38] : [38, 24], q = lerp(0, 5, h) * (up ? 1 : -1); for (const u of [.36, .62]) { const x = lerp(m.back(30), m.front(30), u); cv.arrow(...P(x, q0 + q - (up ? 2 : -2)), ...P(x, q1 + q), [255, 236, 80], 15) } };
// dir: 1=つぶしている 2=広げている 0=止まっている
function drawBelly(cv, t, p, o = {}) {
  const [P, m] = person(cv, 0, 0, 7, p); if (p > .03) { const z = BODY.solve(0); cv.dash(lin(3, 50, 50).map(q => P(z.front(q), q)), INK, 3) }
  if (o.dir === 1) { squash(cv, P, m, Math.min(1, p * 4), [47, 41]); flow(cv, P, m, t, false); push(cv, P, m, seg(p, .3, 1), WAIST) }
  if (o.dir === 2) { flow(cv, P, m, t, true); push(cv, P, m, 1 - .4 * p, PINK, true) }
  if (!o.dir && p > .3) push(cv, P, m, seg(p, .3, 1), WAIST);
  cv.text(...P(m.back(44) - 4, 44), '胸郭', 15, CHEST, 'right'); cv.text(...P(m.back(14) - 6, 14), 'お腹', 15, WAIST, 'right')
}
drawBelly.box = [-270, -640, 540, 790];

// ---- 3. 胸の輪切り (大胸筋と背中の筋肉)
const geo = p => { const k = lerp(1.3, 1.8, p), A = areaC(90, k), [a, b] = ab(A, k); return [a, b, A] }, G0 = geo(0), G1 = geo(1), P1 = .6;
const bez = (a, b, c, n = 40) => lin(0, 1, n).map(t => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]));
const plen = c => c.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - c[i][0], q[1] - c[i][1]), 0);
function pec(p, sd) { const top = 2 * geo(p)[1] - G0[1], c = bez([1.6, top + 1.7], [lerp(13.5, 12.5, p), top + lerp(2.6, 3.6, p)], [lerp(21.2, 19.6, p), lerp(3.2, 8.6, p)]); return [c.map(q => [q[0] * sd, q[1]]), plen(c)] }
function backmus(p, sd) { const [a, b] = geo(p), yc = b - G0[1], arc = (u, v, o) => lin(u, v, 40).map(z => { z *= Math.PI / 180; return [sd * (a + o) * Math.sin(z), yc - .4 - (b + o) * Math.cos(z)] }), m = arc(4, 36, 2.6); return [m, arc(35, 67, 2.5), plen(m)] }
const L0 = pec(0, 1)[1], BL0 = backmus(0, 1)[2];
const normals = c => c.map((_, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l] });
function cut(cv, cx, cy, sc, p, t, tens) {
  const [a, b, A] = geo(p), yc = b - G0[1], P = (x, y) => [cx + x * sc, cy - y * sc], PM = c => c.map(q => P(...q)), E = (x, y, u, v, n) => ell(...P(x, y), u * sc, v * sc, n), breath = 1 - .7 * p;
  const skin = mix(SKIN, [255, 240, 215], .4), sl = mix(SKIN, INK, .3);
  const tube = (c, w, col) => { const n = normals(c); cv.poly(PM([...c.map((q, i) => [q[0] + n[i][0] * w, q[1] + n[i][1] * w]), ...c.map((q, i) => [q[0] - n[i][0] * w, q[1] - n[i][1] * w]).reverse()]), col); for (const v of [c[0], c.at(-1)]) cv.poly(E(...v, w, w, 40), col) };
  const pcs = [-1, 1].map(sd => { const [c, L] = pec(p, sd), n = normals(c), N = c.length, w = lin(.22, Math.PI - .28, N).map(v => 1.25 * (L0 / L) ** 1.8 * Math.sin(v) ** .7); return [c, c.map((q, i) => [q[0] + n[i][0] * w[i], q[1] + n[i][1] * w[i]]), c.map((q, i) => [q[0] - n[i][0] * w[i], q[1] - n[i][1] * w[i]])] });
  const arm = [-1, 1].map(sd => [sd * lerp(24.2, 23.4, p), lerp(-1, 6.2, p)]);
  for (const [g, col] of [[.35, sl], [0, skin]]) {
    cv.poly(E(0, yc - .5, a + 3 + g, b + 3 + g), col); for (const [x, y] of arm) cv.poly(E(x, y, 5 + g, 5.4 + g), col);
    pcs.forEach(([c], i) => { const [x, y] = arm[i], h = c[20], z = c.at(-1), s = Math.sign(x); tube(bez(c[0], [0, 1].map(k => h[k] * 2 - (c[0][k] + z[k]) / 2), z, 60), 2.3 + g, col); tube([[x, y], [s * a * .8, yc + b * .3]], 3.2 + g, col); cv.poly(PM([[x, y], [s * a * .8, yc + b * .3], [s * a * .45, yc + b * .85], h]), col) });
    cv.poly(PM([[-3, yc + b + 4 + g], [3, yc + b + 4 + g], [3, yc], [-3, yc]]), col)
  }
  if (tens !== null) for (const [g, col] of [[.35, sl], [0, skin]]) { for (const sd of [-1, 1]) { const [m, s] = backmus(p, sd); tube(m, 1.75 + g, col); tube(s, 1.75 + g, col) } if (!g) cv.poly(E(0, yc - .5, a + 3, b + 3), skin) }
  for (const [x, y] of arm) { cv.poly(E(x, y, 4, 4.4), MUS); cv.poly(E(x, y, 1.6, 1.6), BD); cv.poly(E(x, y, 1.35, 1.35), BONE) }
  const back = yc - b; for (const sd of [-1, 1]) cv.poly(E(sd * 4.4, back - .9, 2.8, tens === null ? 1.5 : 1.2), mix(MUS, BLUE, .75 * (tens || 0)));
  cv.poly(E(0, yc, a, b), mix(BG, CHEST, .13)); const br = 1 + breath * .05 * Math.sin(t * 2.2), hb = 1 + .05 * breath * Math.max(0, Math.sin(t * 7)) ** 3;
  for (const sd of [-1, 1]) { const e = E(sd * a * (sd > 0 ? .52 : .56), yc - b * .03, a * (sd > 0 ? .38 : .33) * br, b * .74 * br); cv.poly(e, LUNG); cv.line(e, LD, 3) }
  const hx = -a * .1, hy = yc + b * .27, he = E(hx, hy, a * .27 * hb, b * .36 * hb); cv.poly(he, HEART); cv.line(he, mix(HEART, INK, .4), 3);
  const ring = E(0, yc, a + .5, b + .5, 180), r2 = ring.concat(ring.slice(1)); cv.line(ring, MUS, sc);
  for (let i = 8; i < 180; i += 18) if (Math.abs(i - 135) > 5) { const c = r2.slice(i - 4, i + 5); cv.line(c, BD, 1.45 * sc); cv.line(c, BONE, 1.05 * sc) }
  const f = yc + b + .5; cv.poly(PM([[-2.9, f + .8], [2.9, f + .8], [2.2, f - .9], [-2.2, f - .9]]), BD); cv.poly(PM([[-2.6, f + .55], [2.6, f + .55], [2, f - .65], [-2, f - .65]]), BONE);
  for (const [g, col] of [[.25, BD], [0, BONE]]) { cv.poly(E(0, back + 1.5, 2.7 + g, 2.2 + g), col); cv.poly(PM([[-1.5 - g, back - .4], [1.5 + g, back - .4], [.5 + g, back - 2.6 - g], [-.5 - g, back - 2.6 - g]]), col) }
  cv.poly(E(0, back - .9, .75, .6), BD);
  for (const [, u, v] of pcs) { const o = PM([...u, ...v.slice().reverse()]), col = mix(MUS, MUSD, p); cv.poly(o, col); cv.line(o.concat(o.slice(0, 2)), mix(col, INK, .35), 3); for (const r of [.25, .5, .75]) cv.line(PM(u.map((q, i) => [lerp(q[0], v[i][0], r), lerp(q[1], v[i][1], r)]).slice(3, -3)), mix(col, WHITE, .3), 2) }
  if (tens !== null) for (const sd of [-1, 1]) { const [m, s, L] = backmus(p, sd), w = BL0 / L, col = mix(MUS, BLUE, .8 * tens); tube(s, .85, BD); tube(s, .6, BONE); tube(m, w + .12, mix(col, INK, .4)); tube(m, w, col); for (const o of [-.45, 0, .45]) cv.line(PM(m.map(([x, y]) => [x * (1 + o * w / 18), y - o * w])), mix(col, WHITE, .35), 2) }
  cv.text(...P(a * .54, yc - b * .1), '肺', 14, INK); cv.text(...P(hx, hy), '心臓', 12, WHITE); return [P, a, b, yc, pcs]
}
function drawCut(cv, t, p, o = {}) {
  const back = o.back !== false, up = back && p > P1 ? Math.max(0, geo(P1)[1] - geo(p)[1]) : 0, sc = 14, [P, a, b, yc, pcs] = cut(cv, 0, -up * sc, sc, p, t, back ? Math.min(1, p * 1.15) : null), w = .5 * Math.sin(t * 5);
  if (p > .03) cv.dash(ell(0, 0, (G0[0] + .5) * sc, (G0[1] + .5) * sc), INK, 3);
  const u = Math.min(1, p * 2.5); if (u > .05) for (const [c] of pcs) { const sd = Math.sign(c[0][0]) || 1, s = c[0][0] > 0 ? 1 : -1, m = c[20]; cv.arrow(...P(m[0] + s * (4 + 7 * u), m[1] + 3.6 - 3.4 * u), ...P(m[0] + s * 4, m[1] + 3.6), ORG, 11) }
  const f = back ? seg(p, .75, 1) : seg(p, .1, .5); if (f > .05) for (const x of [-9, 9]) { const top = yc + b * Math.sqrt(1 - (x / 17) ** 2) + 5.6; cv.arrow(...P(x, top + 5 * f + w), ...P(x, top + w), MUSD, 14) }
  if (back) {
    const along = (sd, off, i0, i1) => { const [m, s] = backmus(p, sd); return m.concat(s).slice(i0, i1).map(([x, y]) => P(x * (1 + off / 18), y - off * Math.abs(y) / b * .9)) }, curve = (c, col, wd) => { cv.line(c.slice(0, -3), col, wd); cv.arrow(...c.at(-6), ...c.at(-1), col, wd) };
    const s1 = seg(p, .15, .4) * (1 - seg(p, .58, .66)), s2 = seg(p, .64, .8);
    if (s1 > .05) for (const sd of [-1, 1]) curve(along(sd, 3.4, 22, 22 + Math.floor(12 + 28 * s1)), ORG, 10);
    if (s2 > .05) for (const sd of [-1, 1]) { curve(along(sd, 3.4, 20, 20 + Math.floor(12 + 24 * s2)).reverse(), BLUE, 12); const x = sd * 2.6, y = -G0[1] - 5.6 + up; cv.arrow(...P(x, y - 4.2 * s2 - w), ...P(x, y - w), BLUE, 14) }
  }
  cv.text(0, -318, '前（胸側）', 13, SUB, 'center', 500); cv.text(0, 322, '後ろ（背中側）', 13, SUB, 'center', 500)
}
drawCut.box = [-440, -340, 880, 685];

// ---- 4. 横から見た図 (首・背中の筋肉と大胸筋)
function drawSide(cv, t, p) {
  const sc = 7, [P, m, hx, hz] = person(cv, 0, 0, sc, p), bk = lin(66, 31, 40).map(q => [m.back(q) + 1.1, q]), pts = [[hx - 6.9, hz - 1.5], [hx - 6, hz - 5], ...[0, .4, .75].map(u => [lerp(hx - 4.4, bk[0][0], u), lerp(72, 66, u)]), ...bk];
  const s = [0]; pts.slice(1).forEach((q, i) => s.push(s[i] + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]))); const u = lin(0, s.at(-1), 90), R = [0, 1].map(i => u.map(v => interp(v, s, pts.map(q => q[i])))), K = lin(-12, 12, 25).map(i => Math.exp(-i * i / 18)), Ks = K.reduce((a, b) => a + b);
  const q = u.map((_, i) => R.map(r => K.reduce((a, k, j) => a + k * r[Math.min(89, Math.max(0, i + j - 12))], 0) / Ks)).map(v => P(...v)), c = mix(MUS, BLUE, .85 * p), w = lerp(2.3, 1.8, p) * sc; cv.line(q, mix(c, INK, .4), w + 5); cv.line(q, c, w);
  const f = lin(38, 52, 24).map(z => P(m.front(z) - 1.2, z)), cr = mix(MUS, MUSD, p), wf = lerp(1.7, 2.5, p) * sc; cv.line(f, mix(cr, INK, .35), wf + 5); cv.line(f, cr, wf);
  const tag = (x, y, s, c, d) => { cv.line([[x + d * 14, y], [x + d * 60, y]], c, 3); cv.text(x + d * 68, y, s, 15, c, d > 0 ? 'left' : 'right') }; tag(...q[12], '首', BLUE, -1); tag(...q[48], '背中', BLUE, -1); tag(...P(m.front(45), 45), '大胸筋', MUSD, 1)
}
drawSide.box = [-270, -640, 540, 790];
