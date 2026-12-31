// 英語のページ(en.html)だけで読み込む。絵の文字を、描く直前に英語へ置きかえる。訳のない日本語は TRMISS に残る
window.EN = true; window.FONT_EN = '"Helvetica Neue",Helvetica,Arial,sans-serif'; window.TRMISS = new Set;
{
  const T = {
    // ①
    '筋肉の中：毛細血管と水のやりとり（仮説）': 'Inside Muscle: Water Exchange with Capillaries (hypothesis)',
    '縮む：間質の水が毛細血管へ入る。約1割は筋膜の外へ': 'Contracting: interstitial water enters the capillary. About 10% leaves through the fascia',
    'ゆるむ：毛細血管から、新しい水が出てくる': 'Relaxing: fresh water comes out of the capillary',
    '縮んでいる：筋肉の中の圧力が高い': 'Contracted: pressure inside the muscle is high',
    '筋肉が動くと、水が出入りすると考えています': 'Our idea: water moves in and out as the muscle moves',
    '縮んだときの、水の行き先': 'Where water goes on contraction', '毛細血管へ もどる 約9割': 'Back to capillaries: about 90%',
    '筋膜の外へ 約1割': 'Out of fascia: 10%', '筋膜の外(コンパートメントの外)へ 約1割': 'Out of the fascia (compartment): about 10%',
    '筋肉の中の圧力': () => TALL ? 'Pressure' : 'Pressure inside the muscle', '筋肉': 'Muscle', '筋膜の外': 'Outside fascia', '筋膜': 'Fascia', '筋線維': 'Muscle fiber', '間質': 'Interstitium', '内皮細胞': 'Endothelial cell', '毛細血管の中': 'Inside capillary', 'グリコカリックス': 'Glycocalyx',
    // ②
    '筋肉から皮膚へ：間質液の流れ（仮説）': 'From Muscle to Skin: Flow of Interstitial Fluid (hypothesis)',
    '早送り：筋肉が縮むたびに、間質液が毛細リンパ管へ流れ込む': 'Fast forward: with every contraction, interstitial fluid flows into the lymphatic capillaries',
    '縮む：コラーゲン線維が引かれ、毛細リンパ管の蓋が開き、間質液が流れ込む': 'Contracting: collagen fibers are pulled, the flaps of the lymphatic capillaries open, and fluid flows in',
    'ゆるむ：蓋が閉じる': 'Relaxing: the flaps close', '筋肉が動くと、間質液が皮膚の毛細リンパ管へ流れると考えています': 'Our idea: as muscle moves, interstitial fluid flows to the lymphatic capillaries of the skin',
    '表皮': 'Epidermis', '真皮': 'Dermis', '毛細リンパ管': 'Lymphatic capillary', '前集合リンパ管': 'Precollector', '皮下脂肪': 'Subcutaneous fat', '浅筋膜': 'Superficial fascia', '細動脈・細静脈': 'Arteriole / venule', '集合リンパ管': 'Collecting lymphatic', 'ファシア空間': 'Fascial space', '深筋膜': 'Deep fascia',
    '1倍速': '1× speed', '早送り': 'FAST', '③ を見る': 'See ③', '① を見る': 'See ①',
    // ③
    '毛細リンパ管の中：蓋の開閉（仮説）': 'Inside a Lymphatic Capillary: Opening Flaps (hypothesis)',
    '押すと蓋は閉じたまま。流れるのは、弁のある集合リンパ管の中だけ': 'Pressed: the flaps stay closed. Fluid moves only inside the collecting lymphatic, which has valves',
    '皮膚をずらす：コラーゲン線維が引かれ、蓋が開き、間質液が入る': 'Shifting the skin: collagen fibers are pulled, the flaps open, and interstitial fluid enters',
    '筋肉が縮む：コラーゲン線維が引かれ、蓋が開き、間質液が入る': 'Muscle contracts: collagen fibers are pulled, the flaps open, and interstitial fluid enters',
    '力がゆるむ：蓋が閉じ、中の液は先へ流れる': 'The pull eases: the flaps close and the fluid inside flows on', 'スイッチを押すと、蓋が開きます': 'Press a button to open the flaps',
    '皮膚': 'Skin', '水': 'Water', '白血球': () => TALL ? 'White cell' : 'White blood cell', 'タンパク質': 'Protein', '老廃物': 'Waste',
    '弁が開き、先へ送る': 'Valve opens: flows on', '弁が閉じ、もどらない': 'Valve closes: no backflow', 'ミルキングアクション': 'Milking action',
    '毛細リンパ管の中': 'Inside lymphatic capillary', '係留フィラメント': 'Anchoring filament', 'コラーゲン線維': 'Collagen fiber', '圧力で閉じたまま': 'Pressed shut', '弁がない': 'No valves', '蓋が開く': 'Flap opens',
    '弱い垂直応力': () => TALL ? 'Weak normal' : 'Weak normal stress', '弱いずり応力': () => TALL ? 'Weak shear' : 'Weak shear stress',
    // スイッチ、動画、ダウンロード
    '動画解説': 'Video Guides', '© 佐藤青児': '© Seiji Sato', '早送りを止める': 'Stop fast forward', '筋肉を止める': 'Stop muscle', '筋肉を動かす': 'Move muscle', '押すのを止める': 'Stop pressing', 'すこし押してずらす': 'Press lightly and shift', '皮膚を止める': 'Stop skin', '皮膚をずらす': 'Shift the skin',
    'もとの位置': 'Rest', 'ゆるむ': 'Relax', 'ずらす': 'Shift', '縮む': 'Contract'
  };
  const JA = /[ぁ-んァ-ヶ一-龠]/;
  window.TR = s => { if (typeof s !== 'string' || !JA.test(s)) return s; if (s in T) return typeof T[s] === 'function' ? T[s]() : T[s]; TRMISS.add(s); return s };
  const C = CanvasRenderingContext2D.prototype, f = C.fillText, m = C.measureText;
  C.fillText = function (s, ...a) { return f.call(this, TR(s), ...a) }; C.measureText = function (s) { return m.call(this, TR(s)) };
}
