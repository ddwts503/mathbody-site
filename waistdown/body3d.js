// 1つの身体: 大胸筋・胸郭・お腹・ウエスト・背中が、1つの値 q (1=つぶれた形、0=筒) でつながって動く立体
// 胸とウエストの断面は論文の式、背中の丸まりとお腹の張り出しは make_collapse.py、筋肉の長さは make_pec / make_katakori の式
'use strict';
const D2R = Math.PI / 180, LOWER = [222, 138, 28];
// 胸 cc・ウエスト cw は、つぶれた形(縦横比1.6)での周囲(cm)
function oneModel(q, cc = 90, cw = 80) {
  const k = lerp(K1, K0, q), AT0 = areaC(cc, K0), AA0 = areaC(cw, K0), AT = areaC(cc, k), AA = AA0 - (AT - AT0), [at, bt] = ab(AT, k), [aw, bw] = ab(AA, k);
  return { k, AT0, AA0, AT, AA, Cw: CofA(AA, k), Cr: CofA(AA0, k), at, bt, aw, bw, pec: pecLen(q), back: backLen(q), belly: BODY.solve(q).front(13) - BODY.solve(1).front(13) }
}
// 筋肉の長さは動画と同じ計算(draw.js)をそのまま使う
const pecLen = q => pec(q, 1)[1], backLen = q => backmus(q, 1)[2];

// 同じ高さが続く時は、前の答えを使う
const memo = f => { let a = NaN, v; return z => z === a ? v : (v = f(a = z)) };
// 身体の外側の形。hip = 腰(高さ10)の断面の周囲
function bodyShape(q, cc, cw, hc) {
  const m = oneModel(q, cc, cw), S = BODY.solve(q), hip = ab(areaC(hc, 1.4), 1.4), bot = ab(areaC(hc * 90 / 94, 1.4), 1.4), ks = cc / 90;
  const Z = [-12, 0, 10, 26, 44, 54, 58, 61, 67, 75], fa = memo(pchip(Z, [bot[0] * .95, bot[0], hip[0], m.aw, m.at, 17.2 * ks, 10.5, 6.4, 5.4, 5])), fb = memo(pchip(Z, [bot[1] * .95, bot[1], hip[1], m.bw, m.bt, lerp(8.6, 7.6, q) * ks, 6.6, 5.8, 5.2, 5]));
  const hx = lerp(1.2, 9.5, q), hz = lerp(78, 75.5, q), bump = memo(z => S.B * Math.exp(-((Math.abs(z - 13) / 10) ** 2.4))), side = z => { const w = Math.max(-12, Math.min(67, z)); return (S.back(w) + S.front(w) - bump(w)) / 2 }, cen = memo(z => z <= 64 ? side(z) : lerp(side(64), hx - 1, ease((z - 64) / 11)));
  // th: 0=正面 π=背中。x は見る人から見て右が本人の左
  const surf = (th, z, off = 0) => { const c = Math.cos(th); return [(fa(z) + off) * Math.sin(th), z, cen(z) + (fb(z) + off) * c + bump(z) * Math.max(0, c) ** 1.5] };
  return { m, fa, fb, S, ks, hx, hz, bump, cen, surf }
}
// バストの面 f(左右, 大きさ, 乳腺か) → (s: 0=先 1=ふち, v: 一周)
function bustShape(q, { fa, fb, ks, surf }) {
  const th0 = lerp(29, 27, q) * D2R, zc = lerp(45.2, 42.6, q), rad = 6.3 * ks, pj = lerp(4.5, 3.3, q) * ks, sag = lerp(.35, 5, q) * ks, R = (fa(44) + fb(44)) / 2;
  const f = (sd, k, rib) => (s, v) => { const u = v * TAU, b = s * rad * k, h = (1 - s ** 2.5) ** 1.7, P = surf(sd * th0 + sd * b * Math.cos(u) / R, zc + b * Math.sin(u) * 1.05, rib ? .5 : -.12), e = pj * k * h * (1 + rib * (.05 * Math.cos(u * 14) * Math.min(1, s * 3))); return [P[0] + sd * Math.sin(th0) * e, P[1] - sag * k * h ** .9, P[2] + Math.cos(th0) * e] };
  return { f, zc, rad }
}
// 胸囲: バストトップ(一番前へ出る点)の高さで、身体とバストの外側をメジャーのように巻いた長さ
const tapes = new Map();
function bustTape(q, cc, cw, cb) {
  const key = [q.toFixed(4), cc, cw, cb].join(); if (tapes.has(key)) return tapes.get(key);
  const bs = bodyShape(q, cc, cw, hipOf(cc, cw, cb)), B = bustShape(q, bs), nu = 36, nv = 60, M = [-1, 1].map(sd => { const f = B.f(sd, 1, 0); return lin(0, 1, nu + 1).map(s => lin(0, 1, nv + 1).map(v => f(s, v))) });
  let top = M[1][0][0]; for (const row of M[1]) for (const p of row) if (p[2] > top[2]) top = p; const y = top[1] - 1e-4, pts = lin(0, TAU, 121).slice(1).map(t => { const p = bs.surf(t, y); return [p[0], p[2]] });
  const cross = (a, b) => { if ((a[1] - y) * (b[1] - y) < 0) { const k = (y - a[1]) / (b[1] - a[1]); pts.push([lerp(a[0], b[0], k), lerp(a[2], b[2], k)]) } };
  for (const m of M) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { if (i < nu) cross(m[i][j], m[i + 1][j]); if (j < nv) cross(m[i][j], m[i][j + 1]) }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = P => { const h = []; for (const p of P) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop() } h.push(p) } h.pop(); return h };
  const hull = half(pts).concat(half(pts.slice().reverse())); hull.push(hull[0]); const D = [0]; for (let i = 1; i < hull.length; i++) D.push(D[i - 1] + Math.hypot(hull[i][0] - hull[i - 1][0], hull[i][1] - hull[i - 1][1])); const len = D[D.length - 1];
  let k = 0; const path = lin(0, len, 121).map(d => { while (k < D.length - 2 && D[k + 1] < d) k++; const t = (d - D[k]) / (D[k + 1] - D[k] || 1); return [lerp(hull[k][0], hull[k + 1][0], t), y, lerp(hull[k][1], hull[k + 1][1], t)] });
  const o = { len, y, path }; if (tapes.size > 400) tapes.clear(); tapes.set(key, o); return o
}
// 下っ腹: つぶれた形で一番前へ出る高さ BZ を決め、その高さで身体をぐるっと一周した長さを測る
const around = (s, z) => plen(lin(0, TAU, 181).map(t => { const p = s.surf(t, z); return [p[0], p[2]] }));
const BZ = (() => { const s = bodyShape(1, 90, 80, 94); return lin(4, 24, 201).reduce((b, z) => s.surf(0, z)[2] > s.surf(0, b)[2] ? z : b, 4) })();
const CB0 = Math.round(around(bodyShape(1, 90, 80, 94), BZ));
// はじめの下っ腹の周囲が cb になる腰の大きさ
const hips = new Map(); function hipOf(cc, cw, cb) { const k = [cc, cw, cb].join(); if (!hips.has(k)) { if (hips.size > 500) hips.clear(); let a = 30, b = 200; for (let i = 0; i < 30; i++) { const h = (a + b) / 2; around(bodyShape(1, cc, cw, h), BZ) < cb ? a = h : b = h } hips.set(k, (a + b) / 2) } return hips.get(k) }
const bellyRound = (q, cc, cw, cb) => around(bodyShape(q, cc, cw, hipOf(cc, cw, cb)), BZ);

// 面 o の一部 [from, to] を高さ y で切った線。つながった順の [x, z] の並びと、その所の色
function cutMesh(o, [from, to], y) {
  y += 1.7e-4; const S = [], at = new Map(), c = [0, 0, 0], key = p => p[0].toFixed(4) + ',' + p[1].toFixed(4);
  for (let t = from, I = o.idx; t < to; t += 3) {
    const i = I[t] * 9, i1 = I[t + 1] * 9, i2 = I[t + 2] * 9, a = o[i + 1] > y, b = o[i1 + 1] > y, d = o[i2 + 1] > y; if (a === b && b === d) continue; const P = [];
    for (const [m, n, u, v] of [[i, i1, a, b], [i1, i2, b, d], [i2, i, d, a]]) if (u !== v) { const l = u ? n : m, h = u ? m : n, k = (y - o[l + 1]) / (o[h + 1] - o[l + 1]); P.push([lerp(o[l], o[h], k), lerp(o[l + 2], o[h + 2], k)]) }
    const e = [P[0], P[1], key(P[0]), key(P[1])]; if (e[2] === e[3]) continue; for (const k of [e[2], e[3]]) at.has(k) ? at.get(k).push(e) : at.set(k, [e]); S.push(e); for (let k = 0; k < 3; k++) c[k] += o[i + 6 + k] * 255
  }
  const lines = [], walk = (k, L) => { for (; ;) { const e = at.get(k).find(e => !e.u); if (!e) return; e.u = 1; const f = e[2] === k; L.push(f ? e[1] : e[0]); k = f ? e[3] : e[2] } };
  for (const e of S) if (!e.u) { e.u = 1; const A = [e[0], e[1]], B = []; walk(e[3], A); walk(e[2], B); lines.push(B.reverse().concat(A)) }
  return { lines, col: c.map(v => Math.round(v / (S.length || 1))) }
}
// 3枚の輪切りを描く。上から見て、上が前。背中の位置をそろえ、3枚とも同じ縮尺
function drawCuts(cv, W, H, C, L) {
  const g = cv.g, head = 20, foot = 18, rh = (H - foot) / 3, ext = c => { const x = c.line.map(p => p[0]), z = c.line.map(p => p[1]); return [Math.max(...x) - Math.min(...x), Math.max(...z) - c.back] };
  const sz = C.flatMap(c => [ext(c), ext(c.was)]), sc = Math.min((W - 14) / Math.max(...sz.map(e => e[0])), (rh - head - 8) / Math.max(...sz.map(e => e[1]), 33)), px = sc / 5; cv.k = 1;
  C.forEach((c, i) => {
    const base = i * rh + head + 2 + (rh - head - 8 + Math.max(...sz.slice(i * 2, i * 2 + 2).map(e => e[1])) * sc) / 2, col = [CHEST, WAIST, LOWER][i], P = (p, b = c.back) => [W / 2 - p[0] * sc, base - (p[1] - b) * sc], M = l => l.map(p => P(p));
    const shape = (l, f, s, w = 1) => { if (l.length < 3) return; const q = M(l); cv.poly(q, f); if (s) cv.line(q.concat(q.slice(0, 2)), s, w) }, each = (o, fn) => o.forEach((r, k) => r.lines.forEach(l => fn(l, r.col, k)));
    // 内側へ d cm 寄せる(筋肉を皮ふの内側に置く)
    const mid = (Math.max(...c.skin.map(p => p[1])) + c.back) / 2, inward = (l, d) => l.map(([x, z]) => { const r = Math.hypot(x, z - mid) || 1, k = (r - d) / r; return [x * k, mid + (z - mid) * k] }), live = (l, O, K) => l.map(([x, z]) => [O[0] + (x - O[0]) * K[0], O[2] + (z - O[2]) * K[2]]);
    const fat = mix(SKIN, [255, 240, 215], .5), edge = mix(SKIN, INK, .3); if (!i) each(c.bust, l => shape(l, fat, edge, 1.5)); shape(c.skin, fat, i ? null : edge, 1.5);
    if (!i) {
      each(c.bust, l => cv.poly(M(l), fat)); each(c.gland, (l, k) => shape(l, mix(k, fat, .25)));
      shape(c.wall, mix(BG, CHEST, .13)); cv.line(M(c.wall), MUS, 1.1 * sc); const w = c.wall; for (let k = 5; k < 116; k += 11) { const r = M(w.slice(k, k + 6)); cv.line(r, BD, 1.35 * sc); cv.line(r, BONE, .95 * sc) }
      const f = Math.max(...w.map(p => p[1])); cv.poly(M([[-2.4, f + .8], [2.4, f + .8], [1.9, f - .7], [-1.9, f - .7]]), BONE);
      for (const [n, sd] of [['lungR', -1], ['lungL', 1]]) each(c[n], (l, k) => shape(live(l, [6 * sd, 0, L.H[2] - 3], L.lung), k, mix(k, INK, .3)));
      each(c.vess, (l, k) => shape(l, k, mix(k, INK, .35)));
      each(c.heart, (l, k, n) => { const h = live(l, L.H, n < 1 ? L.hv : L.ha); shape(h, k, mix(k, INK, .4)); if (n) return; const z = [0, 1].map(j => (Math.max(...h.map(p => p[j])) + Math.min(...h.map(p => p[j]))) / 2), D = 1 - .35 * L.vent; for (const [dx, dz, s] of [[.42, -.3, .36], [-.36, .34, .34]]) { const e = h.map(p => [z[0] + (p[0] - z[0]) * s * D, z[1] + (p[1] - z[1]) * s * D]), a = Math.max(...h.map(p => p[0])) - z[0], b = Math.max(...h.map(p => p[1])) - z[1]; cv.poly(M(e.map(p => [p[0] + dx * a, p[1] + dz * b])), [104, 18, 28]) } });
      for (const sd of [0, 2]) { const a = c.pecs[sd], b = c.pecs[sd + 1]; if (a && b && a.lines[0] && b.lines[0]) { const u = a.lines[0], v = b.lines[0], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), w = d(u.at(-1), v[0]) < d(u.at(-1), v.at(-1)) ? v : v.slice().reverse(), k = mix(a.col, INK, .06); shape(inward(u.concat(w), 2.7), k, mix(k, INK, .35)) } }
    } else { cv.line(M(c.wall), MUS, 1.5 * sc); each([c.inn[1]], (l, k) => shape(l, k, mix(k, INK, .3))) }
    // 背中の筋肉と背骨
    const b = c.back, soft = mix(mix(MUS, BLUE, .85 * L.q), BG, .3), rim = mix(soft, INK, .25); for (const sd of [-1, 1]) { const e = ell(...P([sd * 3.6, b + 2.4]), (i ? 2.4 : 2) * sc, (i ? 1.3 : 1.05) * sc, 30); cv.poly(e, soft); cv.line(e.concat([e[0]]), rim, 1) } if (!i) for (const [n, d] of [['rhom', 2.3], ['trap', 2.1]]) each(c[n], (l, k) => { const e = M(inward(l, d)); cv.line(e, rim, .8 * sc + 1.5); cv.line(e, mix(k, BG, .3), .8 * sc) });
    for (const [e, k] of [[.3, BD], [0, BONE]]) { cv.poly(ell(...P([0, b + 4.7]), (2.3 + e) * sc, (1.8 + e) * sc, 40), k); cv.poly(M([[-1.4 - e, b + 3.4], [1.4 + e, b + 3.4], [.4 + e, b + 1.1 - e], [-.4 - e, b + 1.1 - e]]), k) } cv.poly(ell(...P([0, b + 2.9]), .7 * sc, .55 * sc, 20), BD);
    // 測る線。細い線は、つぶれた形の時
    cv.line(M(c.line), col, Math.max(2, .55 * sc)); if (L.q < .97) cv.line(c.was.line.map(p => P(p, c.was.back)), INK, 1.2);
    cv.text(W / 2, i * rh + 11, `${['バストトップ', 'ウエスト', '下っ腹'][i]} ${c.len.toFixed(1)}cm`, W < 190 ? 12 : 14, mix(col, INK, .25))
  });
  cv.text(W / 2, H - 9, '輪切り（上が前）', 12, SUB, 'center', 500)
}

class Body3D {
  constructor(canvas) {
    this.c = canvas; const g = this.g = canvas.getContext('webgl', { antialias: true, alpha: false }); if (!g) return;
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o }, P = this.P = g.createProgram();
    // O を中心に、下は K、上は K2 の割合で伸び縮みさせる(J = 切り替わる高さ)
    g.attachShader(P, sh(g.VERTEX_SHADER, `attribute vec3 p,n,c;uniform mat3 R;uniform vec4 V;uniform float cy;uniform vec3 O,K,K2;uniform vec2 J;varying vec3 N,C,Q;
void main(){vec3 k=mix(K,K2,smoothstep(J.x,J.y,p.y)),w=O+(p-O)*k,q=R*(w-vec3(0.,cy,0.));N=R*n;C=c;Q=p;gl_Position=vec4(q.x*V.x+V.z,q.y*V.y+V.w,-q.z*.006,1.);}`));
    g.attachShader(P, sh(g.FRAGMENT_SHADER, `precision highp float;varying vec3 N,C,Q;uniform float A,E,M;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=vec3(h(i+g),h(i+g+17.),h(i+g+41.)),d=g+o-f;float l=dot(d,d);if(l<a){b=a;a=l;}else if(l<b)b=l;}return sqrt(b)-sqrt(a);}
void main(){vec3 n=normalize(N),c=C,W=Q+100.;if(n.z<0.)n=-n;float sp=0.;
if(M>.5&&M<1.5){c*=.9+.2*ns(W*.55);c=mix(c*.86,c,smoothstep(.0,.13,cell(W*1.35)));c=mix(c,c*vec3(.72,.66,.7),.35*smoothstep(.55,.8,ns(W*1.9)));c*=.95+.1*ns(W*5.);sp=.2;}
if(M>1.5){c*=.84+.24*ns(vec3(W.x*1.1+W.y*1.2,W.y*.5,W.z*1.1)*1.7);c*=.93+.14*ns(W*6.);sp=.38;}
vec3 L=normalize(vec3(-.5,.55,.68));float d=.62+.44*max(0.,dot(n,L));if(M>.5)d=.42+.66*max(0.,dot(n,L));
float r=1.-n.z,a=A>=1.?1.:mix(A,E,r*r);vec3 H=normalize(L+vec3(0,0,1));c=min(c*d+sp*pow(max(0.,dot(n,H)),34.),vec3(1.));gl_FragColor=vec4(c*a,a);}`));
    g.linkProgram(P); g.useProgram(P); this.u = Object.fromEntries(['R', 'V', 'cy', 'A', 'E', 'M', 'O', 'K', 'K2', 'J'].map(n => [n, g.getUniformLocation(P, n)])); this.buf = {}; this.ix = {}; this.count = {};
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); this.yaw = .5; this.pitch = .12
  }
  // 格子の面。f(i,j) → [x,y,z]、法線は隣どうしから
  grid(o, nu, nv, f, col) {
    const I = o.idx = o.idx || [], from = I.length, base = o.length / 9, m = nv + 1, p = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(f(i / nu, j / nv));
    const w0 = p[(nu >> 1) * m], w1 = p[(nu >> 1) * m + nv], wrap = Math.hypot(w0[0] - w1[0], w0[1] - w1[1], w0[2] - w1[2]) < .01, fn = typeof col === 'function';
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const k = i * m + j, e = p[k], a = p[i ? k - m : k], b = p[i < nu ? k + m : k], c = p[j ? k - 1 : wrap ? k + nv - 1 : k], d = p[j < nv ? k + 1 : wrap ? k - nv + 1 : k], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z), q = fn ? col(i / nu, j / nv, e) : col, ok = l > 1e-6;
      o.push(e[0], e[1], e[2], ok ? x / l : 0, ok ? y / l : i < nu / 2 ? -1 : 1, ok ? z / l : 0, q[0] / 255, q[1] / 255, q[2] / 255)
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = base + i * m + j; I.push(k, k + m, k + 1, k + m, k + m + 1, k + 1) }
    (o.parts = o.parts || []).push([from, I.length])
  }
  tube(o, path, r, col, nv = 10) {
    const n = path.length - 1, R = typeof r === 'function' ? r : () => r;
    // 断面の向きを前の点から引き継ぐ(ねじれ・こぶを防ぐ)
    let u = null; const fr = path.map((q, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, T = t.map(e => e / l); if (!u) u = Math.abs(T[1]) > .8 ? [0, 0, 1] : [0, 1, 0]; const d = u[0] * T[0] + u[1] * T[1] + u[2] * T[2]; u = u.map((e, k) => e - d * T[k]); const m = Math.hypot(...u) || 1; u = u.map(e => e / m); return [u, [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]]] });
    this.grid(o, n, nv, (s, v) => { const i = Math.round(s * n), a = v * TAU, w = R(s); return [0, 1, 2].map(k => path[i][k] + w * (Math.cos(a) * fr[i][0][k] + Math.sin(a) * fr[i][1][k])) }, col)
  }
  ball(o, c, r, col, tilt = 0, extra) { this.grid(o, 20, 28, (s, v) => { const a = (s - .5) * Math.PI, b = v * TAU, x = r[0] * Math.cos(a) * Math.sin(b), y = r[1] * Math.sin(a), z = r[2] * Math.cos(a) * Math.cos(b) + (extra ? extra(a, b) : 0); return [c[0] + x, c[1] + y * Math.cos(tilt) + z * Math.sin(tilt), c[2] + z * Math.cos(tilt) - y * Math.sin(tilt)] }, col) }
  build(q, cc, cw, cb) {
    const bs = bodyShape(q, cc, cw, hipOf(cc, cw, cb)), { m, fa, fb, S, ks, hx, hz, bump, cen, surf } = bs, m1 = oneModel(1, cc, cw);
    const skin = [], inn = [], ring = [], tint = z => mix(mix(SKIN, WAIST, .5 * Math.exp(-(((z - 26) / 5) ** 2))), CHEST, .42 * Math.exp(-(((z - 44) / 5.5) ** 2)));
    this.grid(skin, 78, 56, (s, v) => surf(v * TAU, lerp(-12, 75, s)), (s, v, p) => tint(p[1])); this.grid(skin, 3, 56, (s, v) => { const p = surf(v * TAU, -12), c = [0, -12, cen(-12)]; return p.map((e, i) => lerp(c[i], e, s)) }, SKIN);
    this.ball(skin, [0, hz, hx], [7.6, 11.2, 8.8], SKIN, lerp(0, .12, q), (a, b) => 1.9 * Math.exp(-(((a + .08) / .16) ** 2) - ((Math.atan2(Math.sin(b), Math.cos(b)) / .2) ** 2)));
    const ax = fa(50) + 1.2, az = cen(51) + lerp(-1, 6.2, q) * .9, arm = sd => [[sd * (ax - 1), 53, az], [sd * (ax + 3), 37, az + lerp(0, 2.4, q)]];
    for (const sd of [-1, 1]) { const [A, B] = arm(sd), P = lin(-.24, 1.18, 22).map(t => A.map((e, i) => lerp(e, B[i], t))); this.tube(skin, P, s => 4.5 * Math.sqrt(Math.max(.0004, s < .2 ? 1 - ((.2 - s) / .2) ** 2 : s > .84 ? 1 - ((s - .84) / .16) ** 2 : 1)), SKIN, 20) }
    // 骨
    const cage = [], bust = [], gland = [];
    for (const zc of [53, 49, 45, 41, 37]) for (const sd of [-1, 1]) this.tube(cage, lin(9, 176, 30).map(t => { const th = sd * t * D2R; return surf(th, zc - 2.6 * Math.cos(th) - lerp(0, 1.6, q) * Math.max(0, Math.cos(th)), -1.9) }), .62, BONE, 8);
    this.tube(cage, lin(33, 51, 12).map(z => surf(0, z, -1.7)), 1.25, BONE); this.tube(inn, lin(-8, 72, 60).map(z => surf(Math.PI, z, -2.4)), s => 1.15 + .3 * Math.sin(s * 150), BONE);
    // 肺と心臓、お腹の中身
    const lungR = [], lungL = [], heart = [], vess = [], pecs = []; this.q = q; this.organs(lungR, lungL, heart, vess, fa, fb, cen, q);
    const bw = lerp(1, 1.06, q); this.grid(inn, 26, 36, (s, v) => { const z = lerp(1, 29, s), k = Math.sqrt(Math.max(0, 1 - Math.abs(2 * s - 1) ** 3.2)) * .76, th = v * TAU, c = Math.cos(th); return [fa(z) * k * Math.sin(th), z, cen(z) + k * bw * (fb(z) * c + bump(z) * 1.1 * Math.max(0, c) ** 1.5)] }, mix(WAIST, [225, 245, 245], .28));
    // 大胸筋: 胸の前 → 腕の骨。ゆるむと膨らみ、縮むと短く濃い赤に(本人の考え: 大胸筋が膨らむと、乳腺がその上に乗る)
    const pl = m.pec / pecLen(0), pc = mix([204, 52, 56], MUSD, q);
    for (const sd of [-1, 1]) { const arr = arm(sd), T = [arr[0][0] * .9, 48.5, az + 2.5]; for (const face of [0, 1]) this.grid(pecs, 26, 14, (s, v) => { const w = 2 * v - 1, th = sd * lerp(7, 58, s) * D2R, h = lerp(6.6, 1.9, s ** 1.15), z = lerp(44.5, 48.5, s) + w * h, t = face ? .15 : .3 + lerp(2.5, 1, q) * Math.sin(Math.PI * (.12 + .8 * s)) ** .8 * Math.sqrt(Math.max(0, 1 - w * w)), P = surf(th, z, t), u = ease((s - .68) / .32); return [lerp(P[0], T[0], u), lerp(P[1], T[1] + w * 1.6, u), lerp(P[2], T[2] + (face ? 0 : .8), u)] }, (s, v) => mix(pc, WHITE, Math.sin(v * 34) > .75 ? .22 : 0)) }
    // バスト: 大胸筋に乗る。縮むと土台が下がって垂れ、膨らむと持ち上がる
    const B = bustShape(q, bs);
    for (const sd of [-1, 1]) {
      this.grid(bust, 26, 44, B.f(sd, 1, 0), (s, v, p) => tint(B.zc + s * B.rad * Math.sin(v * TAU))); this.grid(gland, 22, 84, B.f(sd, .8, 1), (s, v) => mix([236, 168, 128], [250, 222, 176], .5 + .5 * Math.cos(v * TAU * 14)))
    }
    // 背中の筋肉: 引き伸ばされるほど青く、細く。深い方から 脊柱起立筋 → 菱形筋 → 僧帽筋
    const erec = [], rhom = [], trap = [], rim = [], rc = mix(mix(MUS, BLUE, .85 * q), INK, .3), bc = mix(MUS, BLUE, .85 * q), thin = 1 / (m.back / backLen(0)) ** 3, st = (x, k) => Math.sin(x) > .7 ? k : 0;
    for (const sd of [-1, 1]) {
      // 肩甲骨
      this.grid(inn, 12, 10, (s, v) => { const w = 2 * v - 1; return surf(Math.PI - sd * lerp(38, 66, s) * D2R, 46.5 + w * lerp(7.5, 3, s), .5 + .5 * Math.sqrt(Math.max(0, 1 - w * w))) }, BONE);
      // 脊柱起立筋: 背骨の両わきを、腰から首まで縦に
      const er = pchip([-6, 6, 20, 36, 52, 62, 73], [.25, 1.8, 2.1, 1.6, 1.4, 1.1, .6]);
      this.tube(erec, lin(-6, 73, 60).map(z => surf(Math.PI - sd * Math.asin(Math.min(.6, lerp(3, 1.9, clamp((z - 30) / 40)) / fa(z))), z, -1.5)), s => er(lerp(-6, 73, s)) * lerp(1, .88, q), (s, v) => mix(bc, WHITE, st(v * TAU * 6, .3)), 24);
      // 菱形筋: 背骨から、肩甲骨の内側のふちへ、ななめ下に
      const rh = (s, v) => surf(Math.PI - sd * lerp(4, 39, s) * D2R, lerp(lerp(60, 48, v), lerp(53.5, 39.5, v), s), .05 + .75 * thin * Math.sin(Math.PI * (.1 + .8 * s)) ** .7 * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 4))); this.grid(rhom, 16, 24, rh, (s, v) => mix(bc, st(v * 44, 1) ? rc : WHITE, .3));
      // 僧帽筋: 後頭部から背中の下までの背骨 → 鎖骨の外側・肩先・肩甲骨
      const tz = pchip([0, .4, .65, 1], [57, 55.5, 53.5, 50]), ta = pchip([0, .4, .65, 1], [84, 68, 54, 33]);
      const tr = (s, v) => surf(Math.PI - sd * lerp(1.5, ta(v), s) * D2R, lerp(lerp(75, 33, v), tz(v), s ** .9), .95 + .55 * thin * Math.sin(Math.PI * (.08 + .84 * s)) ** .7 * Math.min(1, 6 * v, 6 * (1 - v))); this.grid(trap, 26, 40, tr, (s, v) => mix(bc, st(v * 75, 1) ? rc : WHITE, .3));
      // ふちの細い線
      for (const [f, w] of [[tr, .2], [rh, .15]]) this.tube(rim, [...lin(0, 1, 24).map(s => f(s, 0)), ...lin(0, 1, 24).slice(1).map(v => f(1, v)), ...lin(1, 0, 24).slice(1).map(s => f(s, 1))], w, rc, 6)
    }
    // 測る所の線。細い線は、つぶれた形の時の大きさ
    const lp = (a, b, z, o, r, c, bp = 0) => this.tube(ring, lin(0, TAU, 73).map(t => [(a + o) * Math.sin(t), z, cen(z) + (b + o) * Math.cos(t) + bp * Math.max(0, Math.cos(t)) ** 1.5]), r, c, 8);
    const tape = (o, off, rr, c) => { const cx = 0, cz = cen(o.y); this.tube(ring, o.path.map(p => { const x = p[0] - cx, z = p[2] - cz, l = Math.hypot(x, z) || 1; return [p[0] + x / l * off, p[1], p[2] + z / l * off] }), rr, c, 8) }; tape(bustTape(q, cc, cw, cb), .35, .55, CHEST); lp(fa(26), fb(26), 26, .35, .55, WAIST, bump(26)); lp(fa(BZ), fb(BZ), BZ, .35, .55, LOWER, bump(BZ)); if (q < .97) { tape(bustTape(1, cc, cw, cb), .3, .2, INK); lp(m1.aw, m1.bw, 26, .3, .2, INK); const s1 = bodyShape(1, cc, cw, hipOf(cc, cw, cb)); lp(s1.fa(BZ), s1.fb(BZ), BZ, .3, .2, INK, s1.bump(BZ)) }
    this.cut = this.slices(q, cc, cw, cb, bs, { bust, gland, pecs, lungR, lungL, heart, vess, inn, rhom, trap });
    const g = this.g; for (const [n, a] of [['skin', skin], ['inn', inn], ['ring', ring], ['cage', cage], ['pecs', pecs], ['gland', gland], ['bust', bust], ['lungR', lungR], ['lungL', lungL], ['heart', heart], ['vess', vess], ['erec', erec], ['rhom', rhom], ['trap', trap], ['rim', rim]]) { this.buf[n] = this.buf[n] || g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.buf[n]); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.DYNAMIC_DRAW); if (this.count[n] !== a.idx.length) { this.ix[n] = this.ix[n] || g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.ix[n]); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(a.idx), g.STATIC_DRAW); this.count[n] = a.idx.length } }
  }
  // 肺: 右(画面の左)は3つ、左は2つに分かれ、左は心臓の分だけへこむ。心臓: 尖った先が本人の左下・前を向く
  organs(LR, LL, HT, VS, fa, fb, cen, q) {
    const PINK = [232, 150, 142], FIS = [150, 74, 78], g01 = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
    for (const sd of [-1, 1]) {
      const left = sd > 0, zb = 34.5, zt = 57.5, fis = (z, d, b) => { const o = Math.abs(z - (45.5 - d / b * 8.5)) * .8, h = left || d < -b * .12 ? 9 : Math.abs(z - 45.6 - d * .05); return Math.exp(-((Math.min(o, h) / .34) ** 2)) };
      this.grid(left ? LL : LR, 66, 64, (s, v) => {
        const cap = Math.min(1, s / .14), t = Math.max(0, (s - .14) / .86), u = v * TAU, co = Math.cos(u), si = Math.sin(u), pw = (e, n) => Math.sign(e) * Math.abs(e) ** n;
        let z = lerp(zb, zt, t); const zz = Math.min(z, 56), up = Math.max(0, (t - .5) / .5), r = Math.sqrt(Math.max(0, cap * (2 - cap))) * Math.sqrt(Math.max(0, 1 - up ** 2.3)), fr = Math.max(0, si);
        const lat = Math.min(fa(zz), 15.2 / 17.2 * fa(50)) * .83, med = lerp(2.3, 1.6, t) + (left ? 5.6 : 2.6) * fr ** .7 * g01(z, 41, 6.2), cx = (lat + med) / 2 - up * up * 1.6, rx = (lat - med) / 2, x = cx + rx * r * pw(co, .8), b = fb(zz) * .74, dep = b * Math.sqrt(Math.max(0, 1 - (Math.min(x, lat) / (lat * 1.1)) ** 2)) * pw(si, .85) * r;
        z += 3.4 * (1 - cap) ** 1.2 * (1 - t) - (1 - t) ** 2 * (dep < 0 ? 2.6 * -dep / b : 0); const k = 1 - .055 * fis(z, dep, b) * r; return [sd * (cx + (x - cx) * k), z, cen(zz) + dep * k]
      }, (s, v, p) => mix(PINK, FIS, .8 * fis(p[1], p[2] - cen(Math.min(p[1], 56)), fb(Math.min(p[1], 56)) * .74)))
    }
    const H = [1, 41.6, cen(42) + fb(42) * .27], kd = lerp(.98, .82, q), at = (x, y, z) => [H[0] + x, H[1] + y, H[2] + z * kd + (cen(H[1] + y) - cen(H[1]))]; this.H = H;
    const nz = v => { const l = Math.hypot(...v); return v.map(e => e / l) }, a = nz([.62, -.7, .36]), dz = a[2], e2 = nz([-dz * a[0], -dz * a[1], 1 - dz * a[2]]), e1 = nz([a[1] * e2[2] - a[2] * e2[1], a[2] * e2[0] - a[0] * e2[2], a[0] * e2[1] - a[1] * e2[0]]).map((e, i, v) => v[0] < 0 ? -e : e);
    const RD = [158, 40, 40], RV = [178, 58, 50], FAT = [228, 184, 112], ART = [206, 44, 38], VEIN = [74, 84, 150], AO = [205, 78, 68], PA = [98, 106, 172], LAD = .42, PD = LAD + Math.PI * .95;
    const da = (x, y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y))), groove = (ph, t) => Math.max(g01(da(ph, LAD), 0, .13), .7 * g01(da(ph, PD), 0, .13)) * ease((t - .06) / .12);
    const hs = (ph, t, off = 0) => { const R = 4.35 * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, t / .72)) ** 2.1)) * (t > .72 ? 1 - .22 * ((t - .72) / .28) ** 2 : 1) * (t > .94 ? Math.sqrt(Math.max(0, 1 - ((t - .94) / .06) ** 2)) : 1), w = R * (1 - .07 * groove(ph, t) - .05 * g01(t, .9, .03)) * (1 + .05 * Math.cos(ph + 1)) + off, m = 5.2 - 9.8 * t; return at(...[0, 1, 2].map(i => a[i] * m + w * (Math.cos(ph) * e2[i] * .88 + Math.sin(ph) * e1[i]))) };
    this.grid(HT, 46, 60, (s, v) => hs(v * TAU, s), (s, v) => { const ph = v * TAU, side = Math.atan2(Math.sin(ph - LAD), Math.cos(ph - LAD)); return mix(side < 0 ? RV : RD, FAT, Math.min(.85, .75 * groove(ph, s) + .85 * g01(s, .9, .05) + .15 * g01(s, .75, .1))) });
    // 心臓の表面の血管(冠動脈・静脈)
    const on = (pts, r0, r1, c) => { const n = 26, P = lin(0, 1, n).map(k => { const x = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), f = x - i; return hs(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), .1) }); this.tube(HT, P, s => lerp(r0, r1, s), c, 7) };
    on([[LAD, .9], [LAD + .05, .6], [LAD - .04, .35], [LAD + .02, .07]], .24, .09, ART); on([[LAD + .1, .88], [LAD + .15, .6], [LAD + .07, .35], [LAD + .12, .12]], .2, .08, VEIN);
    for (const [t0, p1, t1] of [[.72, 1.15, .42], [.55, .98, .24], [.4, .8, .14]]) on([[LAD, t0], [lerp(LAD, p1, .55), lerp(t0, t1, .4)], [p1, t1]], .15, .05, ART);
    on([[LAD - .35, .92], [-.5, .9], [-1.2, .89], [-1.9, .9]], .24, .15, ART); on([[-1.05, .89], [-.75, .6], [-.35, .32]], .15, .05, ART); on([[-.62, .89], [-.3, .66], [-.1, .5]], .12, .05, ART); on([[LAD + .05, .92], [1.1, .9], [1.9, .89]], .2, .12, ART); on([[1.5, .89], [1.4, .6], [1.1, .34]], .14, .05, VEIN);
    // 心房と心耳
    const lob = (c, r, col, b = .06) => this.ball(HT, at(...c), [r[0], r[1], r[2] * kd], (s, v) => mix(col, FAT, .16 * Math.sin(v * 25 + s * 9) ** 2), .15, (x, y) => b * r[2] * Math.sin(x * 5 + 1) * Math.sin(y * 4));
    lob([-3.9, 1.7, .1], [2.5, 3.3, 2.7], [150, 48, 56]); lob([-2.2, 3.9, 1.5], [1.7, 1.3, 1.3], [160, 56, 58], .12); lob([.2, 2.6, -2.7], [3.6, 2.7, 2.2], [156, 50, 52]); lob([3.1, 3.5, .5], [1.4, 1.6, 1.2], [166, 58, 56], .14);
    // 大きな血管、気管
    const sm = (pts, n = 30) => { const k = pts.map((_, i) => i), f = [0, 1, 2].map(j => pchip(k, pts.map(p => p[j]))); return lin(0, pts.length - 1, n).map(x => at(f[0](x), f[1](x), f[2](x))) }, tb = (pts, r, c, nv = 14) => this.tube(VS, sm(pts), r, c, nv);
    tb([[-.7, 1.6, .6], [-1.5, 5, 1], [-1.1, 7.8, .5], [.6, 9.1, -1], [2, 8, -2.8], [2.3, 4.5, -4], [1.7, -1, -4.6], [.9, -7, -4.9]], s => lerp(1.4, .95, s), AO);
    for (const [x, y, z, x1] of [[-.9, 8.3, .1, -2.6], [.3, 9, -.7, .7], [1.3, 8.8, -1.6, 2.7]]) tb([[x, y - .4, z], [(x + x1) / 2, y + 2, z - .3], [x1, y + 4.6, z - .8]], .46, AO, 9);
    tb([[.5, 1.6, 2.4], [1.3, 4.6, 2], [1.7, 6.3, .3], [2.2, 6.4, -1.2]], s => lerp(1.4, 1, s), PA); tb([[-5.6, 4.6, -1.8], [-2, 5.7, -1.4], [1.8, 6.2, -.9], [5.2, 5.4, -1.8]], s => .5 + .4 * Math.sin(Math.PI * s), PA, 10);
    tb([[-3.7, 2.5, .1], [-3.6, 6.5, .1], [-3.2, 10.8, -.4]], .95, VEIN); tb([[-3.3, .3, -1], [-3, -3.5, -1.5], [-2.7, -7, -2]], 1, VEIN);
    for (const y of [2.2, .6]) { tb([[1.8, y + .6, -3], [4.2, y + .8, -3]], .42, [196, 84, 80], 8); tb([[-1.8, y + .6, -3], [-4.8, y + .8, -3]], .42, [196, 84, 80], 8) }
    const AIR = [226, 214, 196]; tb([[-.9, 19, -4.4], [-.9, 13, -4.3], [-.9, 7.6, -3.9]], s => .95 + .09 * Math.sin(s * 75), AIR); tb([[-.9, 7.9, -3.9], [-2.8, 5.8, -3.6], [-5.4, 4, -3.4]], s => .72 + .06 * Math.sin(s * 45), AIR, 10); tb([[-.9, 7.9, -3.9], [1.8, 5.6, -3.6], [5.2, 4.2, -3.4]], s => .66 + .06 * Math.sin(s * 45), AIR, 10)
  }
  // 輪切り: 立体と同じ形を、バストトップ・ウエスト・下っ腹の高さで切る
  slices(q, cc, cw, cb, bs, M) {
    const ring = (s, y, off = 0) => lin(0, TAU, 121).map(t => { const p = s.surf(t, y, off); return [p[0], p[2]] }), s1 = bodyShape(1, cc, cw, hipOf(cc, cw, cb)), T = bustTape(q, cc, cw, cb), T1 = bustTape(1, cc, cw, cb), flat = o => o.path.map(p => [p[0], p[2]]);
    const all = (o, y) => o.parts.map(r => cutMesh(o, r, y)), one = (s, y, line, len) => ({ s, y, line, len, back: s.surf(Math.PI, y)[2] });
    const now = [one(bs, T.y, flat(T), T.len), one(bs, 26, ring(bs, 26), bs.m.Cw), one(bs, BZ, ring(bs, BZ), around(bs, BZ))], was = [one(s1, T1.y, flat(T1)), one(s1, 26, ring(s1, 26)), one(s1, BZ, ring(s1, BZ))];
    return now.map((c, i) => { const y = c.y, r = { ...c, was: was[i], skin: ring(bs, y), wall: ring(bs, y, i ? -1.7 : -2.5), inn: all(M.inn, y) }; return i ? r : { ...r, ...Object.fromEntries(['bust', 'gland', 'pecs', 'lungR', 'lungL', 'heart', 'vess', 'rhom', 'trap'].map(k => [k, all(M[k], y)])) } })
  }
  // 時刻 t(秒) での、呼吸(1分に約13回)と拍動(1分に約65回)。つぶれた形では、ゆとりが減って動きが小さい
  live(t) {
    const q = this.q, air = .5 - .5 * Math.cos(TAU * ((t / 4.6) % 1) ** .85), e = (1 - air) * lerp(.115, .04, q), sm = (a, b, x) => ease((x - a) / (b - a)), f = (t / .92) % 1, vent = sm(.14, .28, f) * (1 - sm(.36, .58, f)), atr = sm(0, .07, f) * (1 - sm(.1, .2, f)), hv = vent * lerp(.13, .075, q), ha = atr * .09 - vent * .03;
    return { air, vent, lung: [1 - .75 * e, 1 - 1.35 * e, 1 - .75 * e], hv: [1 - hv, 1 - hv * .8, 1 - hv], ha: [1 - ha, 1 - ha, 1 - ha] }
  }
  pass(n) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.buf[n]);['p', 'n', 'c'].forEach((a, i) => { const l = g.getAttribLocation(this.P, a); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 3, g.FLOAT, false, 36, i * 12) }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.ix[n]); g.drawElements(g.TRIANGLES, this.count[n], g.UNSIGNED_SHORT, 0) }
  draw(inside, t = 0) {
    const g = this.g, w = this.c.width, h = this.c.height, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), s = Math.min(h / 106, w / 66) * 2;
    g.viewport(0, 0, w, h); g.clearColor(BG[0] / 255, BG[1] / 255, BG[2] / 255, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.uniformMatrix3fv(this.u.R, false, [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy]); g.uniform4f(this.u.V, s / w, s / h, 0, 0); g.uniform1f(this.u.cy, 38); g.disable(g.BLEND); g.uniform1f(this.u.A, 1);
    const ONE = [1, 1, 1], def = (m = 0, O = ONE, K = ONE, K2 = K, J = [0, 1]) => { g.uniform1f(this.u.M, m); g.uniform3fv(this.u.O, O); g.uniform3fv(this.u.K, K); g.uniform3fv(this.u.K2, K2); g.uniform2fv(this.u.J, J) }, glass = (n, a, e) => { g.colorMask(false, false, false, false); g.disable(g.BLEND); this.pass(n); g.colorMask(true, true, true, true); g.enable(g.BLEND); g.uniform1f(this.u.A, a); g.uniform1f(this.u.E, e); this.pass(n) };
    def(); g.uniform1f(this.u.E, 1); if (!inside) { this.pass('skin'); this.pass('bust'); this.pass('ring'); return }
    this.pass('inn'); this.pass('ring'); const L = this.live(t), H = this.H, back = cy < 0, rear = l => { def(); for (const [n, a] of l) glass(n, a, .6) };
    if (!back) rear([['trap', .18], ['rhom', .2], ['erec', .24], ['rim', .3]]);
    // 半透明: 奥から順に。肺を通して心臓が、心臓を通して血管が見える
    def(2); glass('vess', .7, .95); def(2, H, L.hv, L.ha, [H[1] + 1.4, H[1] + 3.2]); glass('heart', .93, 1);
    const lung = sd => { def(1, [6 * sd, 55, H[2] - 3], L.lung); glass(sd < 0 ? 'lungR' : 'lungL', .5, .8) }, near = sy > 0 ? -1 : 1; lung(-near); lung(near);
    def(); glass('cage', .24, .6); if (back) rear([['erec', .36], ['rhom', .28], ['trap', .22], ['rim', .6]]); glass('pecs', .2, .62); glass('gland', .15, .6); glass('bust', .1, .85); glass('skin', .11, .9)
  }
}
