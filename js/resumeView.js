// 前の試合を見ているとき（動画を開いていないとき）だけ、集計の下に出す「この試合に記録を足す」の欄。表示だけを持つ。
//   試合の分析は年に数回なので、前の試合を開くのはほとんどが結果を見るため。続きの記録は、いちばん下に小さく置く（12/21）
//   どの動画を選べばいいか分かるよう、この試合の動画の小さな画像と長さを並べる（ファイル名は使う人に分からないので出さない）
//   ボタンを押したあと（動画を選ぶ・記録をおわって閉じた動画を開き直す）は、呼び出し側（main.js）がする
const ResumeView = (() => {
  const box = document.getElementById('resumeCard');
  let onPress = null;

  // onAdd()：［動画を開いて記録を足す］が押されたとき
  function init(onAdd) {
    onPress = onAdd;
  }

  // match：Matches.history() の今の試合（なければ null） / hasVideo：動画を開いているか
  function render({ match, hasVideo }) {
    box.innerHTML = '';
    box.hidden = hasVideo || !match;
    if (box.hidden) return;
    if (match.videos.length > 0) {
      const row = document.createElement('div');
      row.className = 'pm-videos';
      match.videos.forEach((v) => {
        const item = document.createElement('div');
        item.className = 'pm-video';
        item.appendChild(PastMatches.thumbOf(v));
        if (v.duration) {
          const dur = document.createElement('span');
          dur.className = 'pm-dur';
          dur.textContent = PastMatches.formatDuration(v.duration);
          item.appendChild(dur);
        }
        row.appendChild(item);
      });
      box.appendChild(row);
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pm-sub';
    btn.textContent = '動画を開いて記録を足す';
    btn.onclick = () => onPress();
    box.appendChild(btn);
  }

  return { init, render };
})();
