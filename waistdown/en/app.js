'use strict';
const $ = i => document.getElementById(i), cv = new Pen($('cv').getContext('2d')), cc = new Pen($('cut').getContext('2d')), calm = matchMedia('(prefers-reduced-motion:reduce)');
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pct = v => Math.abs(v) < .5 ? '±0%' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(0)}%`;
const CH = [
  { t: 'The principle of Waist-Down', at: 0, draw: (t, p) => drawTube(cv, t, p, { yaw: .45 * Math.sin(t * .5) }), box: drawTube.box, m: 'tube', s: [
    ['Principle 1', 'Make a tube rounder without changing its volume: the contents are the same, but the perimeter gets shorter.', 8.3],
    ['Principle 2', 'Make a tube rounder without changing its perimeter: the perimeter is the same, but the volume gets larger.', 21.4],
    ['Rib cage', 'It is walled by bone, so its perimeter hardly changes. As it becomes rounder, only the volume grows.', 35.3],
    ['Abdominal cavity', 'Its wall is skin and muscle, so the perimeter stretches and shrinks. The volume of its contents changes little, so as it becomes rounder, it is the perimeter that shrinks.', 35.3],
    ['Shape the body into a cylinder', 'The waist gets slimmer and the chest gets larger. Two effects combine at the waist: the shape becomes rounder, and volume moves upward.', 66.3]] },
  { t: 'A collapsed rib cage pushes the belly out', at: 110.1, draw: (t, p, d) => drawBelly(cv, t, p, { dir: d }), box: drawBelly.box, m: 'belly', s: [
    ['One connected space', 'The rib cage and the abdominal cavity are connected, one above the other.', 132],
    ['When the rib cage collapses', 'Its volume decreases, and the squeezed contents press on the abdominal cavity. The wall of the belly is skin and muscle, so it stretches, and the belly moves forward by that amount.', 132],
    ['When the rib cage expands', 'The contents are drawn upward, and the belly flattens naturally, without being pushed.', 156]] },
  { t: 'Contracted chest muscles flatten the rib cage', at: 185.9, draw: (t, p) => drawCut(cv, t, p, { back: false }), box: drawCut.box, m: 'chest', s: [
    ['A cross-section of the chest, seen from above', 'The lungs and heart sit inside a ring of bone. The pectoralis major runs from the front of the chest to the arm bone.', 192.8],
    ['When the pectoralis major stays contracted', 'The shoulders roll forward, and the front of the chest is pushed back. The perimeter hardly changes, so the rib cage flattens front to back and its volume decreases.', 203.5],
    ['The lungs and heart inside', 'They become cramped. The room for breathing, and for the heart to beat, is thought to shrink as well.', 226.3],
    ['When the pectoralis major relaxes', 'The rib cage expands forward, back toward a cylinder.', 242.1]] },
  { t: 'How stiff shoulders develop', at: 269.7, draw: (t, p) => drawCut(cv, t, p), box: drawCut.box, m: 'chest', s: [
    ['When the front contracts, the back is pulled', 'When the pectoralis major stays contracted, the shoulders are pulled forward and the back muscles are stretched.', 288.9],
    ['Pulling back flattens it even more', 'Resisting the stretch, the back muscles pull back. Forces from front and back flatten the rib cage even more.', 288.9],
    ['Why it hurts at the back', 'The front only contracts, so pain is thought to be unlikely there. The back stays stretched and tense, hardens, and is felt as pain, discomfort and stiffness.', 326.4],
    ['The side to relax is the contracted front', 'The pain is at the back. The cause is at the front. That is how the Sato Method explains stiff shoulders.', 344.5]] }];

const GR = [150, 146, 138];
const MOVE = { tube: { box: drawTube.box, draw: (t, p) => drawTube(cv, t, p) }, belly: { box: drawBelly.box, draw: (t, p, d) => drawBelly(cv, t, p, { dir: d }) }, chest: { box: drawCut.box, draw: (t, p) => drawCut(cv, t, p) } };
const VIEW = { front: [0, .1], side: [Math.PI / 2, .06], back: [Math.PI, .1], top: [0, 1.25], half: [.6, .16] };

const QA = [
  ['Why does the belly stick out?', 'When the rib cage collapses, its volume decreases. The squeezed contents press on the abdominal cavity. The wall of the belly is skin and muscle, so it stretches, and the belly moves forward by that amount.', 'belly', 132],
  ['How does the belly flatten?', 'When the collapsed rib cage expands back into a cylinder, the contents are drawn upward. The belly flattens naturally, without being pushed.', 'belly', 156],
  ['Why does the waist get slimmer?', 'Because for the same volume, a rounder shape has a shorter perimeter. In addition, part of the volume moves up toward the chest.', 'tube', 66.3],
  ['Why does the chest get larger?', 'The rib cage is walled by bone, so its perimeter hardly changes. For the same perimeter, a rounder shape holds more volume.', 'tube', 21.4],
  ['How do the rib cage and abdomen differ?', 'Their walls are different. The rib cage is walled by bone, and its perimeter hardly changes. The abdominal cavity is walled by skin and muscle, and its perimeter stretches and shrinks.', 'tube', 35.3],
  ['Why does the rib cage flatten?', 'When the pectoralis major stays contracted, the shoulders roll forward and the front of the chest is pushed back. The perimeter hardly changes, so the rib cage flattens front to back.', 'chest', 203.5],
  ['What happens to the lungs and heart?', 'When the rib cage flattens, they become cramped, and the room for breathing and for the heartbeat is thought to shrink. When it returns to a cylinder, both are thought to become easier.', 'chest', 226.3],
  ['Why do we get stiff shoulders?', 'When the pectoralis major at the front contracts, the back muscles are stretched. Resisting the stretch, they pull back, and the rib cage flattens even more. This cycle leads to stiff shoulders.', 'chest', 288.9],
  ['Why does it hurt at the back, not the front?', 'The front muscles only contract, so pain is thought to be unlikely there. The back stays stretched and tense, hardens, and is felt as pain, discomfort and stiffness.', 'chest', 326.4],
  ['Where should I relax?', 'The contracted front: the pectoralis major. When it relaxes, the shoulders move back, and the back muscles are no longer pulled.', 'chest', 344.5],
  ['Are the numbers measured?', 'No. They are calculated examples from the paper’s formulas and other sources, not measured data. The paper is Sato S. A Mathematical Model of Bust-Up and Waist-Down (2026, preprint), DOI: 10.5281/zenodo.19332855.', 'tube', 99.9]];
const S = { tab: 'move', ch: 0, p: 0, cc: 90, cw: 80, cb: CB0, inside: false, spin: null, auto: null, qa: null }; let B3 = new Body3D($('gl')), shape = true, built = 0, cost = 0, told = 0, W = 1, H = 1, dirty = true, t0 = performance.now();
function fit(box) { const [x, y, w, h] = box, d = Math.min(3, devicePixelRatio || 1), k = Math.min(W / w, H / h) * .97; cv.k = k; cv.g.setTransform(d * k, 0, 0, d * k, d * (W / 2 - k * (x + w / 2)), d * (H / 2 - k * (y + h / 2))) }
function size() { const r = $('stage').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); W = r.width; H = r.height; $('cv').width = Math.round(W * d); $('cv').height = Math.round(H * d); for (const n of ['gl', 'cut']) { const b = $(n).getBoundingClientRect(); $(n).width = Math.round(b.width * d); $(n).height = Math.round(b.height * d) } dirty = true; draw(performance.now()) }
new ResizeObserver(size).observe($('stage'));
function loop(now) { requestAnimationFrame(loop); draw(now) }
function draw(now) {
  if (S.tab === 'movie' || !W || !H || document.hidden) return; const t = (now - t0) / 1000;
    if (S.tab === 'move') {
    if (S.auto) sway(now); if (!B3.g) return; if (S.spin) { const q = clamp((now - S.spin.t) / (calm.matches ? 1 : 600)), e = ease(q); B3.yaw = lerp(S.spin.y, S.spin.y1, e); B3.pitch = lerp(S.spin.p, S.spin.p1, e); if (q >= 1) S.spin = null; dirty = true }
    if (shape && (!S.auto || now - built > cost * 2)) { const a = performance.now(); B3.build(1 - S.p, S.cc, S.cw, S.cb); cost = lerp(cost, performance.now() - a, .2); built = now; shape = false; dirty = true } if (dirty || S.inside) B3.draw(S.inside, now / 1000); cuts(now / 1000); dirty = false; return
  }
  if (calm.matches && !dirty) return; dirty = false;
  cv.g.setTransform(1, 0, 0, 1, 0, 0); cv.g.fillStyle = css(BG); cv.g.fillRect(0, 0, $('cv').width, $('cv').height);
  const u = (t * .16) % 1, p = calm.matches ? 1 : u < .45 ? ease(u / .45) : u < .55 ? 1 : u < .95 ? 1 - ease((u - .55) / .4) : 0, d = calm.matches ? 0 : u < .45 && u > .03 ? 1 : u > .55 && u < .93 ? 2 : 0;
  if (S.tab === 'how') { fit(CH[S.ch].box); CH[S.ch].draw(t, p, d) } else { const m = MOVE[S.qa === null ? 'belly' : QA[S.qa][2]]; fit(m.box); m.draw(t, p, d, 0) }
}
function cuts(t) { const c = $('cut'), d = Math.min(3, devicePixelRatio || 1), g = cc.g; if (!B3.cut || !c.width) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = css(BG); g.fillRect(0, 0, c.width, c.height); g.setTransform(d, 0, 0, d, 0, 0); drawCuts(cc, c.width / d, c.height / d, B3.cut, { ...B3.live(t), H: B3.H, q: B3.q }) }
const SLOW = 9000, REST = 1500;
function start(d = S.p > .98 ? -1 : 1) { S.auto = { x: Math.acos(1 - 2 * S.p) / Math.PI, d, rest: S.p < .02 || S.p > .98 ? REST : 0, t: performance.now() }; paint() }
function sway(now) { const a = S.auto, dt = Math.min(100, Math.max(0, now - a.t)); a.t = now; if (a.rest > 0) { a.rest -= dt; return } a.x = clamp(a.x + a.d * dt / SLOW); S.p = .5 - .5 * Math.cos(Math.PI * a.x); const end = a.x === 0 || a.x === 1; if (end) { a.d = a.x ? -1 : 1; a.rest = REST } shape = true; $('rng').value = S.p * 100; if (end || now - told > 100) { told = now; paint() } }
function changed() { shape = true; $('rng').value = Math.round(S.p * 100); paint() }
function paint() {
  const q = 1 - S.p, m = oneModel(q, S.cc, S.cw), z = oneModel(1, S.cc, S.cw), bt = bustTape(q, S.cc, S.cw, S.cb).len, b1 = bustTape(1, S.cc, S.cw, S.cb).len, lb = bellyRound(q, S.cc, S.cw, S.cb), pl = m.pec / z.pec, bl = m.back / z.back, th = m.bt / z.bt, d = v => Math.abs(v) < .05 ? '' : ` (${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)})`;
  const go = S.auto ? 'Stop' : 'Move'; if ($('go').textContent !== go) $('go').textContent = go;
  $('say').textContent = S.p < .02 ? 'Pectoralis contracted: the bust sags and the belly sticks out' : S.p < .35 ? 'The pectoralis relaxes and begins to support the breast' : S.p < .7 ? 'The rib cage expands and draws the contents upward' : S.p < .98 ? 'The belly flattens, and the back is no longer pulled' : 'The full pectoralis supports the breast, and the waist is slimmer';
  $('rows').innerHTML = [['Pectoralis major length (front)', pl, pct((pl - 1) * 100) + (pl > 1.01 ? ' relaxed' : ''), mix(MUSD, MUS, S.p)], ['Back muscle length (back)', bl, pct((bl - 1) * 100) + (bl < .99 ? ' eased' : ''), mix(BLUE, MUS, S.p)], ['Chest depth', th, `${(2 * m.bt).toFixed(1)} cm${d(2 * (m.bt - z.bt))}`, INK],
    ['Chest area', m.AT / m.AT0, `${m.AT.toFixed(0)} cm² (${pct((m.AT / m.AT0 - 1) * 100)})`, CHEST], ['Bust', bt / b1, `${bt.toFixed(1)} cm${d(bt - b1)}`, CHEST], ['Waist', m.Cw / S.cw, `${m.Cw.toFixed(1)} cm${d(m.Cw - S.cw)}`, WAIST], ['Lower belly (widest point)', lb / S.cb, `${lb.toFixed(1)} cm${d(lb - S.cb)}`, LOWER]].map(([n, r, v, c]) => `<div class="row"><span>${n}</span><b style="color:${css(mix(c, INK, .25))}">${v}</b><i><u style="width:${Math.min(100, r * 68)}%;background:${css(c)}"></u></i></div>`).join('');
  $('ext').textContent = m.belly < -.05 ? `The belly moves back ${(-m.belly).toFixed(1)} cm from where it stuck out` : 'Starting state'; $('occ').textContent = `${S.cc} cm`; $('ocw').textContent = `${S.cw} cm`; $('ocb').textContent = `${S.cb} cm`; $('rng').setAttribute('aria-valuetext', `${Math.round(S.p * 100)}% toward a cylinder`)
}
$('rng').onpointerdown = () => { if (S.auto) { S.auto = null; changed() } };
$('rng').oninput = e => { S.auto = null; S.p = e.target.value / 100; changed() };
$('go').onclick = () => { if (S.auto) { S.auto = null; changed() } else start() };
for (const [i, k] of [['cc', 'cc'], ['cw', 'cw'], ['cb', 'cb']]) $(i).oninput = e => { S[k] = +e.target.value; changed() };
$('reset').onclick = () => { S.cc = 90; S.cw = 80; S.cb = CB0; $('cc').value = 90; $('cw').value = 80; $('cb').value = CB0; changed() };
function look(k) { const [y, p] = VIEW[k]; let y0 = B3.yaw % TAU; while (y0 - y > Math.PI) y0 -= TAU; while (y - y0 > Math.PI) y0 += TAU; S.spin = { t: performance.now(), y: y0, p: B3.pitch, y1: y, p1: p }; for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === k) }
$('views').onclick = e => { const b = e.target.closest('button'); if (b) look(b.dataset.v) };
$('inside').onclick = () => { S.inside = !S.inside; if (S.inside && S.auto) { S.auto = null; changed() } $('inside').textContent = S.inside ? 'See surface' : 'See inside'; dirty = true };
{
  const c = $('gl'); let g = null; c.onpointerdown = e => { g = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); S.spin = null };
  c.onpointermove = e => { if (!g) return; B3.yaw += (e.clientX - g[0]) * .01; B3.pitch = Math.min(1.4, Math.max(-.15, B3.pitch + (e.clientY - g[1]) * .008)); g = [e.clientX, e.clientY]; dirty = true; for (const b of $('views').children) b.setAttribute('aria-pressed', false) };
  c.onpointerup = c.onpointercancel = () => { g = null };
  c.onkeydown = e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); S.spin = null; B3.yaw += k[0]; B3.pitch = Math.min(1.4, Math.max(-.15, B3.pitch + k[1])); dirty = true };
  c.addEventListener('webglcontextlost', e => { e.preventDefault() }); c.addEventListener('webglcontextrestored', () => { B3 = new Body3D(c); shape = true })
}
function chapter(i) { S.ch = i; t0 = performance.now(); dirty = true;[...$('chs').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const c = CH[i]; $('story').innerHTML = `<h2>${c.t}</h2>` + c.s.map(([h, s, at]) => `<section><h3>${h}</h3><p>${s}</p><button class="link" data-at="${at}">Watch this part (${mmss(at)})</button></section>`).join('') + `<div class="two"><button class="main" data-mv="${c.m}">Try moving it</button>${i < 3 ? `<button data-ch="${i + 1}">Next</button>` : ''}</div>`; $('panel').scrollTop = 0 }
$('chs').innerHTML = CH.map((c, i) => `<button>${i + 1}<span>${['Principle', 'Belly', 'Rib cage', 'Shoulders'][i]}</span></button>`).join('');
$('chs').onclick = e => { const b = e.target.closest('button'); if (b) chapter([...$('chs').children].indexOf(b)) };
const V = $('vid'); let want = null;
function seek(at) { tab('movie'); const go = () => { V.currentTime = at + .05; V.play().catch(() => { }) }; if (V.readyState >= 1) go(); else { want = at; V.load() } }
V.addEventListener('loadedmetadata', () => { if (want !== null) { const a = want; want = null; seek(a) } });
$('vlist').innerHTML = CH.map((c, i) => `<button data-at="${c.at}"><b>${i + 1}&ensp;${c.t}</b><span>${mmss(c.at)}</span></button>`).join('');
V.ontimeupdate = () => { const i = CH.findLastIndex(c => V.currentTime >= c.at - .1);[...$('vlist').children].forEach((b, k) => b.setAttribute('aria-current', k === i)) };
V.onerror = () => { $('verr').hidden = false };
function answer(i) { S.qa = i; dirty = true; const q = QA[i]; $('ans').innerHTML = `<h2>${q[0]}</h2><p>${q[1]}</p><div class="two"><button class="main" data-at="${q[3]}">Watch the video (${mmss(q[3])})</button><button data-mv="${q[2]}">See it on the body</button></div>`; $('ans').hidden = false;[...$('qs').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('panel').scrollTop = 0 }
$('qs').innerHTML = QA.map(q => `<button>${q[0]}</button>`).join(''); $('qs').onclick = e => { const b = e.target.closest('button'); if (b) answer([...$('qs').children].indexOf(b)) };
function tab(k) { S.tab = k; document.body.dataset.tab = k; if (k !== 'movie') V.pause(); for (const n of ['how', 'movie', 'move', 'ask']) { $('t_' + n).hidden = n !== k; $('n_' + n).setAttribute('aria-selected', n === k); $('n_' + n).tabIndex = n === k ? 0 : -1 } $('panel').scrollTop = 0; t0 = performance.now(); size() }
document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (b) tab(b.id.slice(2)) };
document.querySelector('nav').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = ['move', 'how', 'movie', 'ask'], k = n[(n.indexOf(S.tab) + d + 4) % 4]; tab(k); $('n_' + k).focus() };
$('panel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.at) seek(+b.dataset.at); else if (b.dataset.mv) { look({ tube: 'half', belly: 'side', chest: 'top' }[b.dataset.mv]); tab('move') } else if (b.dataset.ch) chapter(+b.dataset.ch) });
$('glerr').hidden = !!B3.g; $('cb').value = CB0; look('half'); paint(); chapter(0); tab('move'); if (!calm.matches) start(); requestAnimationFrame(loop);
