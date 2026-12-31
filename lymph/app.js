// 画面の切りかえ、スイッチ、時間
{
  const $ = i => document.getElementById(i), cv = $('cv'), ctx = cv.getContext('2d'), V = $('vid');
  const TR = window.TR || (s => s), MOV = window.EN ? [['en_overview', 'From Muscle to the Skin Lymphatics', '5:40'], ['en_capillary', 'Capillaries and Water Exchange', '3:44'], ['en_starling', 'From the Starling Principle to the Sato Method', '6:33']] : [['overview', '筋肉から皮膚のリンパ管へ', '5:40', 'onXB9kk-I38'], ['capillary', '毛細血管と水の出入り', '3:53', 'SJ3rhzTd3Vs'], ['starling', 'スターリング学説からさとう式へ', '6:46', '4SLfB15AxM0']];
  // e 筋肉の縮み、d 皮膚のずれ、de・dd その速さ、act 動いている度合い
  const S = window.S = { tab: 1, on: true, skin: false, push: false, p: 0, fast: false, ft: 9, e: 0, d: 0, de: 0, dd: 0, act: 0, pm: .3, ps: .3, man: null, mans: null };
  const cyc = t => seg(t, .5, 1.6) * (1 - seg(t, 3.0, 4.2));     // 5秒で1回
  let last = 0, T = 0, said = '';
  const show = () => {
    const c = SCENES[S.tab], m = S.tab === 4; document.body.dataset.tab = S.tab; $('mov').hidden = !m; cv.hidden = m; $('bar').hidden = m; $('copy').hidden = m;
    document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', +b.dataset.t === S.tab)); $('ttl').innerHTML = m ? TR('動画解説') : TR(c.title).replace('（仮説）', '<span>（仮説）</span>'); said = ''; $('say').textContent = m ? TR('© 佐藤青児') : '';
    if (!m) { V.pause(); $('bSkin').hidden = $('bPush').hidden = !c.skin; $('bFast').hidden = !c.fast; if (!c.skin) { S.skin = S.push = false; S.p = 0; S.mans = null } sync() }
  };
  const sync = () => { $('bMus').setAttribute('aria-pressed', S.on); const sk = S.skin && !S.push, pu = S.skin && S.push; $('bSkin').setAttribute('aria-pressed', sk); $('bPush').setAttribute('aria-pressed', pu); $('bFast').setAttribute('aria-pressed', S.fast); $('bFast').textContent = S.fast ? TR('早送りを止める') : window.EN ? 'Fast forward' : '早送り'; $('bMus').textContent = TR(S.on ? '筋肉を止める' : '筋肉を動かす'); $('bPush').textContent = TR(pu ? '押すのを止める' : 'すこし押してずらす'); $('bSkin').textContent = TR(sk ? '皮膚を止める' : '皮膚をずらす'); const s = S.skin && !S.on; $('hl').textContent = TR(s ? 'もとの位置' : 'ゆるむ'); $('hr').textContent = TR(s ? 'ずらす' : '縮む') };
  window.go = n => { S.tab = n; show() };
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(+b.dataset.t));
  $('bMus').onclick = () => { S.on = !S.on; S.man = null; if (S.on) { S.pm = .4; if (S.tab === 3) S.skin = false } S.mans = null; sync() };
  // 皮膚をずらす / すこし押してずらす。どちらか一方だけ
  const skin = push => () => { S.skin = !(S.skin && S.push === push); S.push = push; S.mans = null; if (S.skin) { S.ps = push ? 0 : .4; S.on = false; S.man = null } sync() };
  $('bSkin').onclick = skin(false); $('bPush').onclick = skin(true);
  $('bFast').onclick = () => { S.fast = !S.fast; S.ft = 0; if (S.fast) { S.on = true; S.man = null } sync() };   // ft = 早送りを押してからの秒
  $('rng').oninput = ev => { const v = ev.target.value / 100; if (S.skin) S.mans = v; else { S.man = v; if (S.on) { S.on = false; sync() } } };
  cv.onclick = ev => { const c = SCENES[S.tab]; if (!c.hit) return; const [k, x, y] = fit(c), b = cv.getBoundingClientRect(), px = (ev.clientX - b.x - x) / k + (c.left || 0), py = (ev.clientY - b.y - y) / k; for (const [hx, hy, r, n] of c.hit) if (Math.hypot(px - hx, py - hy) < r + 40) return go(n) };
  const fit = c => { const w = cv.clientWidth, h = cv.clientHeight; TALL = h > w * .95; const k = Math.min((w - 16) / c.w, (h - 8) / c.h); return [k, (w - c.w * k) / 2, (h - c.h * k) / 2] };
  const ease = (a, b, dt, v) => a + clamp(b - a, -v * dt, v * dt);
  function advance(dt) {
    const e0 = S.e, d0 = S.d, sp = S.sp = S.on && S.fast && SCENES[S.tab].fast ? 6.25 : 1;   // 早送りの間は、筋肉を約0.8秒に1回(本人の指定。流れは scene2.js で別に決める)
    if (S.on) S.pm = (S.pm + dt * sp) % 5; if (S.skin && S.mans === null) S.ps = (S.ps + dt) % 10;
    const te = S.on ? cyc(S.pm) : S.man !== null ? S.man : 0, td = S.skin ? S.mans !== null ? S.mans : cyc(S.ps % 5) * (S.ps < 5 ? 1 : -1) : 0;
    S.e = ease(S.e, te, dt * sp, 1.8); S.d = ease(S.d, td, dt, 1.8); S.p = ease(S.p, S.skin && S.push ? 1 : S.push && Math.abs(S.d) > .03 ? S.p : 0, dt, 2.2); S.de = lerp(S.de, (S.e - e0) / dt / sp, .3); S.dd = lerp(S.dd, (S.d - d0) / dt, .3);
    S.act = lerp(S.act, clamp(Math.max(S.on ? .75 : 0, Math.abs(S.de) * 1.6)), 1 - Math.exp(-dt * 3));
    if (S.man === null && S.mans === null) $('rng').value = 100 * (S.skin ? Math.abs(S.d) : S.e); SCENES[S.tab].step(dt, S)
  }
  function render() {
    const c = SCENES[S.tab], dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    const [k, x, y] = fit(c); SC = k; g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k * dpr, 0, 0, k * dpr, x * dpr, y * dpr); c.draw(T, S);
    const s = c.say(S.e, S.de, S); if (s !== said) $('say').textContent = TR(said = s)
  }
  window.tick = dt => { T += dt; advance(dt); };
  window.paint = render;
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (S.tab < 4) { T += dt; advance(dt); render() } requestAnimationFrame(loop) }
  const play = (n, go_) => { const m = MOV[n]; V.src = m[0] + '.mp4'; V.poster = m[0] + '.jpg'; [...$('list').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-current', i === n)); if (go_) V.play().catch(() => { }) };
  $('list').innerHTML = MOV.map(m => `<div><button><img src="${m[0]}.jpg" alt=""><span>${m[1]}${window.EN ? ' ' : ''}(${m[2]})</span></button>${m[3] ? `<a href="https://youtu.be/${m[3]}" target="_blank" rel="noopener">YouTube で見る</a>` : ''}</div>`).join('');
  $('list').querySelectorAll('button').forEach((b, i) => b.onclick = () => play(i, true)); play(0);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) S.on = false;
  show(); requestAnimationFrame(loop);
}
