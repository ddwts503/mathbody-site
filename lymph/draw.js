// 共通の部品: 粒・名札・矢印。色と形は動画と同じ
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
const seg = (v, a, b) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u) };
const rnd = (a, b) => a + Math.random() * (b - a), pick = s => s[Math.floor(Math.random() * s.length)];
function seeded(n) { return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296 } }
let g, SC = 1;                                    // いま描く先と、1ドットの倍率
const FONT = window.FONT_EN || '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif';

const poly = (p, fill, line, w = 1) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill() } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke() } };
const line = (p, c, w) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = c; g.lineWidth = w; g.stroke() };
const ell = (x, y, a, b, fill, ln, w = 1, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill() } if (ln) { g.strokeStyle = ln; g.lineWidth = w; g.stroke() } };

// 粒は一度だけ描いて使い回す
const SPR = {};
function sprite(name, fn) { const c = document.createElement('canvas'); c.width = c.height = 96; const o = g; g = c.getContext('2d'); g.translate(48, 48); g.scale(2, 2); fn(); g = o; SPR[name] = c }
const dropShape = (f, l) => { g.beginPath(); g.moveTo(0, -17); g.bezierCurveTo(4, -9, 11, -3, 11, 5); g.arc(0, 5, 11, 0, Math.PI); g.bezierCurveTo(-11, -3, -4, -9, 0, -17); g.fillStyle = f; g.fill(); g.strokeStyle = l; g.lineWidth = 2; g.stroke(); ell(-4, 5, 2.4, 4.6, 'rgba(255,255,255,.75)') };
sprite('d', () => dropShape('#5ab4f2', '#1c6fb8'));
sprite('y', () => dropShape('#ffcf33', '#b57c00'));
for (let i = 0; i < 4; i++) {
  sprite('p' + i, () => { g.rotate(i * 1.5); poly([[-11, -6], [-2, -12], [10, -7], [12, 5], [2, 7], [-3, 13], [-12, 6]], '#d9c4ee', '#6a3a9c', 2.4) });
  sprite('g' + i, () => { g.rotate(i * 1.3 + .3); poly([[-12, -7], [-3, -12], [11, -9], [9, 2], [13, 9], [0, 11], [-10, 12], [-9, 2]], '#a9774a', '#5a3818', 2.4) });
}
const spr = (n, x, y, r, a = 1) => { if (a < 1) g.globalAlpha = a; g.drawImage(SPR[n], x - r, y - r, r * 2, r * 2); if (a < 1) g.globalAlpha = 1 };
// 白血球。ang = 顔の向き、had = 食べた老廃物
function pac(x, y, r, ang, t, had = 0, sx = 1, sy = 1) {
  const m = .14 + .5 * Math.abs(Math.sin(t * 4)); g.save(); g.translate(x, y); g.scale(sx, sy); g.rotate(ang); if (Math.abs(ang) > Math.PI / 2) g.scale(1, -1);
  g.beginPath(); g.arc(0, 0, r, m, TAU - m); g.lineTo(-r * .12, 0); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#2b3350'; g.lineWidth = Math.max(1.2, r * .11); g.lineJoin = 'round'; g.stroke();
  ell(r * .12, -r * .52, r * .1, r * .1, '#2b3350'); for (let i = 0; i < had; i++) spr('g' + (i % 4), r * (-.45 + .32 * (i % 2)), r * (.05 + .4 * (i >> 1)), r * .42); g.restore()
}
function bit(k, x, y, r, i, a, t, ang = 0, had = 0) { k === 'w' ? pac(x, y, r * 1.35, ang, t + i, had) : spr(k === 'd' || k === 'y' ? k : k + i % 4, x, y, r, a) }

// 名札。小さい画面でも 12px より小さくしない
const fs = px => Math.max(px, 12 / SC);
function tag(x, y, s, c = '#162448', o = {}) {
  const z = fs(o.z || 24), al = o.al || 'l'; g.font = `700 ${z}px ${FONT}`; const w = g.measureText(s).width + z * .8, h = z * 1.5; let x0 = al === 'l' ? x : al === 'c' ? x - w / 2 : x - w;
  if (o.R) x0 = Math.min(x0, Math.sqrt(Math.max(0, o.R ** 2 - (Math.abs(y) + h / 2) ** 2)) - w - 12);   // 丸い虫眼鏡(半径 R)の右からはみ出さない
  g.beginPath(); g.roundRect(x0, y - h / 2, w, h, z * .32); g.fillStyle = o.bg || 'rgba(255,255,255,.94)'; g.fill(); g.strokeStyle = o.bd || c + '66'; g.lineWidth = Math.max(1.5, 1 / SC); g.stroke();
  g.fillStyle = o.fg || c; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x0 + z * .4, y + z * .04); return w
}
function arrow(x, y, x2, y2, c, w) {
  const L = Math.hypot(x2 - x, y2 - y); if (L < 4) return; g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); const h = Math.min(L, w * 2.2), q = [[0, -w / 2], [L - h, -w / 2], [L - h, -w * 1.25], [L, 0], [L - h, w * 1.25], [L - h, w / 2], [0, w / 2]];
  g.lineJoin = 'round'; poly(q, c, '#fff', w * .22); g.fillStyle = c; g.fill(); g.restore()
}
// 4つの点で決まる曲線の、u(0〜1)の所
const cub = (P, u) => { const v = 1 - u, k = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; return [0, 1].map(n => k[0] * P[0][n] + k[1] * P[1][n] + k[2] * P[2][n] + k[3] * P[3][n]) };
// 細く長い、曲がった矢印。根もとほど細い。fade = 根もとほど薄く、ふちどりなし
function curved(P, col, w, fade) {
  const L = [], R = [], c = P[3], N = 60, h = w * 1.9; let U = 1; while (U > .5 && Math.hypot(c[0] - cub(P, U)[0], c[1] - cub(P, U)[1]) < w * 4) U -= .01;
  const e = cub(P, U), dx = c[0] - e[0], dy = c[1] - e[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
  for (let i = 0; i <= N; i++) { const u = i / N * U, p = cub(P, u), q = cub(P, u + .005), m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = w * lerp(.18, .5, i / N), X = -(q[1] - p[1]) / m * k, Y = (q[0] - p[0]) / m * k; L.push([p[0] + X, p[1] + Y]); R.push([p[0] - X, p[1] - Y]) }
  const s = [...L, [e[0] + nx * h, e[1] + ny * h], c, [e[0] - nx * h, e[1] - ny * h], ...R.reverse()]; g.lineJoin = 'round'; if (fade) { const G = g.createLinearGradient(...P[0], ...c); G.addColorStop(0, col + '55'); G.addColorStop(1, col + 'dd'); poly(s, G) } else { poly(s, col, '#fff', Math.min(3, w * .5)); g.fillStyle = col; g.fill() }
}
// 丸い虫眼鏡: 中を描いてから、ふちと柄をのせる
function lens(x, y, r, src, draw) {
  if (src) { const a = Math.atan2(y - src[1], x - src[0]), D = Math.hypot(x - src[0], y - src[1]), b = Math.acos(clamp((r - src[2]) / D, -1, 1)); g.setLineDash([10, 8]); for (const s of [-1, 1]) { const q = a + Math.PI - s * b; line([[src[0] + src[2] * Math.cos(q), src[1] + src[2] * Math.sin(q)], [x + r * Math.cos(q), y + r * Math.sin(q)]], '#46507a', 2) } g.setLineDash([]) }
  g.save(); g.translate(x, y); g.rotate(.8); g.beginPath(); g.roundRect(r + 6, -19, 92, 38, 14); g.fillStyle = '#5c3b22'; g.fill(); g.strokeStyle = '#2c1a0c'; g.lineWidth = 3; g.stroke(); g.restore();
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.clip(); g.translate(x, y); draw(); g.restore();
  ell(x, y, r, r, null, '#2b3b66', 12); ell(x, y, r, r, null, '#b9c8e4', 5); if (src) ell(src[0], src[1], src[2], src[2], null, '#162448', 4)
}
// 動画と同じ絵(12コマ)。u = 0〜1 の途中は、となりのコマを重ねる
const FR = { m: [], s: [], l: [], p: [], q: [], k: [] };
for (const k of 'mslpqk') for (let i = 0; i < 12; i++) { const im = new Image(); im.src = `f/${k}${i}.webp`; FR[k].push(im) }
function frame(k, u, ...r) { const al = g.globalAlpha, v = clamp(u) * 11, i = Math.floor(v), f = v - i, A = FR[k][i], B = FR[k][Math.min(11, i + 1)]; if (A.complete && A.naturalWidth) g.drawImage(A, ...r); if (f > .04 && B.complete && B.naturalWidth) { g.globalAlpha = al * f; g.drawImage(B, ...r); g.globalAlpha = al } }
const SCENES = {};
let TALL = false;                                 // 縦長の画面(スマホ)なら true。各画面の並べ方を変える
