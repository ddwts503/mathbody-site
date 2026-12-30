'use strict';
const $ = i => document.getElementById(i), cv = new Pen($('cv').getContext('2d')), cc = new Pen($('cut').getContext('2d')), calm = matchMedia('(prefers-reduced-motion:reduce)');
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pct = v => Math.abs(v) < .5 ? '±0%' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(0)}%`;

// ---- 文は解説動画のナレーションと画面の言葉から。at は動画の秒
const CH = [
  { t: 'ウエストダウンの原理', at: 0, draw: (t, p) => drawTube(cv, t, p, { yaw: .45 * Math.sin(t * .5) }), box: drawTube.box, m: 'tube', s: [
    ['原理1', '体積を変えずに円筒に近づけると、中身は同じなのに、周囲の長さだけが短くなります。', 9.1],
    ['原理2', '周囲の長さを変えずに円筒に近づけると、周囲は同じなのに、体積が大きくなります。', 24.2],
    ['胸郭（きょうかく）', '骨で囲まれているため、周囲の長さはほとんど変わりません。円に近づくと、体積だけが増えます。', 38.7],
    ['腹腔（ふくくう）', '皮膚と筋肉に囲まれているため、周囲が伸び縮みします。中身の体積はあまり変わらないので、円に近づくと、周囲のほうが縮みます。', 38.7],
    ['身体を「筒」にすると', 'ウエストは細く、胸は大きくなります。ウエストには、円に近づく効果と、体積が上へ移る効果の2つが重なります。', 80.4]] },
  { t: '胸郭がつぶれるとお腹が出る', at: 130.2, draw: (t, p, d) => drawBelly(cv, t, p, { dir: d }), box: drawBelly.box, m: 'belly', s: [
    ['上下につながった一つの空間', '胸郭と腹腔は、上下につながっています。', 156.5],
    ['胸郭がつぶれると', '体積が減り、押しつぶされた内容物が腹腔を圧迫します。お腹の周囲は皮膚と筋肉なので、伸びた分だけお腹が前に出ます。', 156.5],
    ['胸郭が広がると', '内容物が上へ引き上げられ、お腹は押さなくても、自然にへこみます。', 185.5]] },
  { t: '大胸筋の収縮で胸郭がつぶれる', at: 218.4, draw: (t, p) => drawCut(cv, t, p, { back: false }), box: drawCut.box, m: 'chest', s: [
    ['胸を輪切りにして、上から見た図', '骨の輪の中に、肺と心臓が入っています。大胸筋は、胸の前から腕の骨につながっています。', 227.2],
    ['大胸筋が縮んだまま、戻らなくなると', '肩が前に巻き込まれ、胸の前側が後ろへ押されます。周囲の長さはほとんど変わらないまま前後につぶれ、体積が減ります。', 240.7],
    ['中の肺と心臓は', 'きゅうくつになり、呼吸や心臓の動きのゆとりも減ると考えます。', 266.7],
    ['大胸筋がゆるむと', '胸郭は前へ広がり、筒に戻ります。', 285.2]] },
  { t: '肩こりの仕組み', at: 316.1, draw: (t, p) => drawCut(cv, t, p), box: drawCut.box, m: 'chest', s: [
    ['前が縮むと、後ろが引っ張られる', '大胸筋が縮んだままになると、肩が前に引っ張られ、背中の筋肉が引き伸ばされます。', 338.5],
    ['引っ張り返すと、よけいにつぶれる', '背中の筋肉は、伸ばされまいとして引っ張り返します。前と後ろの力で、胸郭はよけいに前後につぶれます。', 338.5],
    ['なぜ、後ろがつらいのか', '前側は縮むだけなので、痛みは起こりにくいと考えます。後ろ側は、引き伸ばされたまま緊張し続けて硬くなり、痛みや違和感、こりを感じます。', 383.2],
    ['ゆるめたいのは、縮んでいる前側', 'つらいのは後ろ側、原因は前側。これが、さとう式の肩こりの考え方です。', 406.6]] }];

const GR = [150, 146, 138];
// しくみ・質問で使う絵
const MOVE = { tube: { box: drawTube.box, draw: (t, p) => drawTube(cv, t, p) }, belly: { box: drawBelly.box, draw: (t, p, d) => drawBelly(cv, t, p, { dir: d }) }, chest: { box: drawCut.box, draw: (t, p) => drawCut(cv, t, p) } };
// 向き: [横の角度, 見下ろす角度]
const VIEW = { front: [0, .1], side: [Math.PI / 2, .06], back: [Math.PI, .1], top: [0, 1.25], half: [.6, .16] };

const QA = [
  ['なぜ、お腹が出るの？', '胸郭がつぶれると、体積が減ります。押しつぶされた内容物が腹腔を圧迫し、お腹の周囲は皮膚と筋肉なので伸びて、その分だけお腹が前に出ます。', 'belly', 156.5],
  ['どうすれば、お腹はへこむの？', 'つぶれた胸郭が筒に戻って広がると、内容物が上へ引き上げられます。お腹は押さなくても、自然にへこみます。', 'belly', 185.5],
  ['なぜ、ウエストが細くなるの？', '同じ体積なら、円に近いほど周囲が短くなるからです。さらに、体積の一部が胸のほうへ上がる効果も重なります。', 'tube', 80.4],
  ['なぜ、胸が大きくなるの？', '胸郭は骨で囲まれていて、周囲の長さがほとんど変わりません。同じ周囲なら、円に近いほど体積が大きくなります。', 'tube', 24.2],
  ['胸郭と腹腔は、何が違うの？', '囲んでいるものが違います。胸郭は骨で囲まれ、周囲はほとんど変わりません。腹腔は皮膚と筋肉で囲まれ、周囲が伸び縮みします。', 'tube', 38.7],
  ['なぜ、胸郭はつぶれるの？', '大胸筋が縮んだまま戻らなくなると、肩が前に巻き込まれ、胸の前側が後ろへ押されます。周囲の長さはほとんど変わらないので、前後につぶれます。', 'chest', 240.7],
  ['肺や心臓は、どうなるの？', '胸郭がつぶれると、きゅうくつになり、呼吸や心臓の動きのゆとりも減ると考えます。筒に戻ると、楽になると考えます。', 'chest', 266.7],
  ['肩こりは、なぜ起こるの？', '前側の大胸筋が縮むと、背中の筋肉が引き伸ばされます。伸ばされまいと引っ張り返すので、胸郭がさらにつぶれます。この繰り返しが、肩こりにつながります。', 'chest', 338.5],
  ['なぜ、前ではなく後ろがつらいの？', '前側の筋肉は縮むだけなので、痛みは起こりにくいと考えます。後ろ側は、引き伸ばされたまま緊張し続けて硬くなり、痛みや違和感、こりを感じます。', 'chest', 383.2],
  ['どこをゆるめればいいの？', '縮んでいる前側の大胸筋です。大胸筋がゆるむと、肩が後ろへ戻り、背中の筋肉も引っ張られなくなります。', 'chest', 406.6],
  ['数字は、測った値なの？', 'いいえ。論文の式などによる計算例で、実測値ではありません。論文は Sato S. A Mathematical Model of Bust-Up and Waist-Down（2026、プレプリント）、DOI: 10.5281/zenodo.19332855 です。', 'tube', 118.8]];

// ---- 状態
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
  // しくみ・質問: ゆっくり行ったり来たり
  const u = (t * .16) % 1, p = calm.matches ? 1 : u < .45 ? ease(u / .45) : u < .55 ? 1 : u < .95 ? 1 - ease((u - .55) / .4) : 0, d = calm.matches ? 0 : u < .45 && u > .03 ? 1 : u > .55 && u < .93 ? 2 : 0;
  if (S.tab === 'how') { fit(CH[S.ch].box); CH[S.ch].draw(t, p, d) } else { const m = MOVE[S.qa === null ? 'belly' : QA[S.qa][2]]; fit(m.box); m.draw(t, p, d, 0) }
}
// 身体の横の輪切り
function cuts(t) { const c = $('cut'), d = Math.min(3, devicePixelRatio || 1), g = cc.g; if (!B3.cut || !c.width) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = css(BG); g.fillRect(0, 0, c.width, c.height); g.setTransform(d, 0, 0, d, 0, 0); drawCuts(cc, c.width / d, c.height / d, B3.cut, { ...B3.live(t), H: B3.H, q: B3.q }) }
// ---- 動き: 1つの身体
// ゆっくり行ったり来たり。片道 9秒、端で少し止まる。x は片道の進み具合、d は向き
const SLOW = 9000, REST = 1500;
function start(d = S.p > .98 ? -1 : 1) { S.auto = { x: Math.acos(1 - 2 * S.p) / Math.PI, d, rest: S.p < .02 || S.p > .98 ? REST : 0, t: performance.now() }; paint() }
function sway(now) { const a = S.auto, dt = Math.min(100, Math.max(0, now - a.t)); a.t = now; if (a.rest > 0) { a.rest -= dt; return } a.x = clamp(a.x + a.d * dt / SLOW); S.p = .5 - .5 * Math.cos(Math.PI * a.x); const end = a.x === 0 || a.x === 1; if (end) { a.d = a.x ? -1 : 1; a.rest = REST } shape = true; $('rng').value = S.p * 100; if (end || now - told > 100) { told = now; paint() } }
function changed() { shape = true; $('rng').value = Math.round(S.p * 100); paint() }
function paint() {
  const q = 1 - S.p, m = oneModel(q, S.cc, S.cw), z = oneModel(1, S.cc, S.cw), bt = bustTape(q, S.cc, S.cw, S.cb).len, b1 = bustTape(1, S.cc, S.cw, S.cb).len, lb = bellyRound(q, S.cc, S.cw, S.cb), pl = m.pec / z.pec, bl = m.back / z.back, th = m.bt / z.bt, d = v => Math.abs(v) < .05 ? '' : `（${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}）`;
  // 文字は変わる時だけ書く。押している途中で書き換えると、Safariではボタンが押せない
  const go = S.auto ? '止める' : '動かす'; if ($('go').textContent !== go) $('go').textContent = go;
  $('say').textContent = S.p < .02 ? '大胸筋が縮んでバストが垂れ、お腹が出ている' : S.p < .35 ? '大胸筋がゆるみ、乳腺が乗りはじめる' : S.p < .7 ? '胸郭が広がり、中身が上へ引き上げられる' : S.p < .98 ? 'お腹がへこみ、背中も引っ張られなくなる' : '大胸筋が膨らんで乳腺が乗り、ウエストは細く';
  $('rows').innerHTML = [['大胸筋の長さ（前）', pl, pct((pl - 1) * 100) + (pl > 1.01 ? ' ゆるむ' : ''), mix(MUSD, MUS, S.p)], ['背中の筋肉の長さ（後ろ）', bl, pct((bl - 1) * 100) + (bl < .99 ? ' 戻る' : ''), mix(BLUE, MUS, S.p)], ['胸の前後の厚み', th, `${(2 * m.bt).toFixed(1)} cm${d(2 * (m.bt - z.bt))}`, INK],
    ['胸の断面積', m.AT / m.AT0, `${m.AT.toFixed(0)} cm²（${pct((m.AT / m.AT0 - 1) * 100)}）`, CHEST], ['胸囲（バストトップ）', bt / b1, `${bt.toFixed(1)} cm${d(bt - b1)}`, CHEST], ['ウエストの周囲', m.Cw / S.cw, `${m.Cw.toFixed(1)} cm${d(m.Cw - S.cw)}`, WAIST], ['下っ腹の周囲（一番出る所）', lb / S.cb, `${lb.toFixed(1)} cm${d(lb - S.cb)}`, LOWER]].map(([n, r, v, c]) => `<div class="row"><span>${n}</span><b style="color:${css(mix(c, INK, .25))}">${v}</b><i><u style="width:${Math.min(100, r * 68)}%;background:${css(c)}"></u></i></div>`).join('');
  $('ext').textContent = m.belly < -.05 ? `お腹は、前へ出ていた所から ${(-m.belly).toFixed(1)} cm へこむ` : 'ここから始めます'; $('occ').textContent = `${S.cc} cm`; $('ocw').textContent = `${S.cw} cm`; $('ocb').textContent = `${S.cb} cm`; $('rng').setAttribute('aria-valuetext', `筒の形へ ${Math.round(S.p * 100)}%`)
}
$('rng').onpointerdown = () => { if (S.auto) { S.auto = null; changed() } };
$('rng').oninput = e => { S.auto = null; S.p = e.target.value / 100; changed() };
$('go').onclick = () => { if (S.auto) { S.auto = null; changed() } else start() };
for (const [i, k] of [['cc', 'cc'], ['cw', 'cw'], ['cb', 'cb']]) $(i).oninput = e => { S[k] = +e.target.value; changed() };
$('reset').onclick = () => { S.cc = 90; S.cw = 80; S.cb = CB0; $('cc').value = 90; $('cw').value = 80; $('cb').value = CB0; changed() };
function look(k) { const [y, p] = VIEW[k]; let y0 = B3.yaw % TAU; while (y0 - y > Math.PI) y0 -= TAU; while (y - y0 > Math.PI) y0 += TAU; S.spin = { t: performance.now(), y: y0, p: B3.pitch, y1: y, p1: p }; for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === k) }
$('views').onclick = e => { const b = e.target.closest('button'); if (b) look(b.dataset.v) };
// 中身を見る時は、行ったり来たりを止める。つまみや「動かす」では、中身は見えたまま
$('inside').onclick = () => { S.inside = !S.inside; if (S.inside && S.auto) { S.auto = null; changed() } $('inside').textContent = S.inside ? '表面を見る' : '中身を見る'; dirty = true };
{ // 指やマウスで回す
  const c = $('gl'); let g = null; c.onpointerdown = e => { g = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); S.spin = null };
  c.onpointermove = e => { if (!g) return; B3.yaw += (e.clientX - g[0]) * .01; B3.pitch = Math.min(1.4, Math.max(-.15, B3.pitch + (e.clientY - g[1]) * .008)); g = [e.clientX, e.clientY]; dirty = true; for (const b of $('views').children) b.setAttribute('aria-pressed', false) };
  c.onpointerup = c.onpointercancel = () => { g = null };
  c.onkeydown = e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); S.spin = null; B3.yaw += k[0]; B3.pitch = Math.min(1.4, Math.max(-.15, B3.pitch + k[1])); dirty = true };
  c.addEventListener('webglcontextlost', e => { e.preventDefault() }); c.addEventListener('webglcontextrestored', () => { B3 = new Body3D(c); shape = true })
}
// ---- しくみ
function chapter(i) { S.ch = i; t0 = performance.now(); dirty = true;[...$('chs').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const c = CH[i]; $('story').innerHTML = `<h2>${c.t}</h2>` + c.s.map(([h, s, at]) => `<section><h3>${h}</h3><p>${s}</p><button class="link" data-at="${at}">この場面を動画で見る（${mmss(at)}）</button></section>`).join('') + `<div class="two"><button class="main" data-mv="${c.m}">自分で動かしてみる</button>${i < 3 ? `<button data-ch="${i + 1}">次の話へ</button>` : ''}</div>`; $('panel').scrollTop = 0 }
$('chs').innerHTML = CH.map((c, i) => `<button>${i + 1}<span>${['原理', 'お腹', '胸郭', '肩こり'][i]}</span></button>`).join('');
$('chs').onclick = e => { const b = e.target.closest('button'); if (b) chapter([...$('chs').children].indexOf(b)) };
// ---- 動画
const V = $('vid'); let want = null;
function seek(at) { tab('movie'); const go = () => { V.currentTime = at + .05; V.play().catch(() => { }) }; if (V.readyState >= 1) go(); else { want = at; V.load() } }
V.addEventListener('loadedmetadata', () => { if (want !== null) { const a = want; want = null; seek(a) } });
$('vlist').innerHTML = CH.map((c, i) => `<button data-at="${c.at}"><b>${i + 1}　${c.t}</b><span>${mmss(c.at)}</span></button>`).join('');
V.ontimeupdate = () => { const i = CH.findLastIndex(c => V.currentTime >= c.at - .1);[...$('vlist').children].forEach((b, k) => b.setAttribute('aria-current', k === i)) };
V.onerror = () => { $('verr').hidden = false };
// ---- 質問
function answer(i) { S.qa = i; dirty = true; const q = QA[i]; $('ans').innerHTML = `<h2>${q[0]}</h2><p>${q[1]}</p><div class="two"><button class="main" data-at="${q[3]}">動画で見る（${mmss(q[3])}）</button><button data-mv="${q[2]}">身体で見る</button></div>`; $('ans').hidden = false;[...$('qs').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('panel').scrollTop = 0 }
$('qs').innerHTML = QA.map(q => `<button>${q[0]}</button>`).join(''); $('qs').onclick = e => { const b = e.target.closest('button'); if (b) answer([...$('qs').children].indexOf(b)) };
// ---- 画面の切り替え
function tab(k) { S.tab = k; document.body.dataset.tab = k; if (k !== 'movie') V.pause(); for (const n of ['how', 'movie', 'move', 'ask']) { $('t_' + n).hidden = n !== k; $('n_' + n).setAttribute('aria-selected', n === k); $('n_' + n).tabIndex = n === k ? 0 : -1 } $('panel').scrollTop = 0; t0 = performance.now(); size() }
document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (b) tab(b.id.slice(2)) };
document.querySelector('nav').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = ['move', 'how', 'movie', 'ask'], k = n[(n.indexOf(S.tab) + d + 4) % 4]; tab(k); $('n_' + k).focus() };
$('panel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.at) seek(+b.dataset.at); else if (b.dataset.mv) { look({ tube: 'half', belly: 'side', chest: 'top' }[b.dataset.mv]); tab('move') } else if (b.dataset.ch) chapter(+b.dataset.ch) });
$('glerr').hidden = !!B3.g; $('cb').value = CB0; look('half'); paint(); chapter(0); tab('move'); if (!calm.matches) start(); requestAnimationFrame(loop);
