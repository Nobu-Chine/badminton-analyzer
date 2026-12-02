// 動画の上で「落ちた所」をタップしたとき、その場所に赤い点を出す（押したことがすぐ分かるように）。
// 点は、記録を保存・やめる・再生する・動画を替えるまで出しておく（「動画を見直す」で戻ったときも見える）。
// ここは点の出し入れだけ。位置の計算（動画の元のピクセル → 画面の位置）は videoTap.js。
const LandingMark = (() => {
  const video = document.getElementById('video');
  const dot = document.createElement('div');
  dot.className = 'landing-mark';
  dot.hidden = true;
  document.body.appendChild(dot);
  let point = null; // 動画の元のピクセル [x, y]

  // 画面の位置に置き直す（スクロールや全画面の出入りで動画が動いても、点がついていくように）
  function place() {
    const pos = point && VideoTap.toScreen(video, point);
    dot.hidden = !pos;
    if (!pos) return;
    dot.style.left = pos[0] + 'px';
    dot.style.top = pos[1] + 'px';
  }

  function show(imgPt) { point = imgPt; place(); }
  function hide() { point = null; place(); }

  window.addEventListener('scroll', place, true);
  window.addEventListener('resize', place);

  return { show, hide, place };
})();
