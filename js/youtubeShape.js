// YouTube の動画が縦長かどうかを、YouTube が用意している小さな画像から見分ける計算だけを持つ（画面には触らない。12/20）。
// YouTube の埋め込みの仕組みは動画の縦横を教えてくれない（問い合わせても、リンクの形で決まった値が返る）ので、画像を見る。
// 小さな画像（480×360）は、縦長の動画だと真ん中に動画、左右にぼかした絵か黒い帯が入る。その境目は、上から下までくっきりした縦の線になる。
//   左右で同じ位置に、ほかの所よりずっとくっきりした縦の線があれば「縦長」とする（PC で Shorts 3本・横長 4本を試して、縦長 34〜130 倍・横長 6倍以下）
// 目安の数字は settings.js の youtubeShape。見分けられなかったら null（横長の枠のまま出す）
const YouTubeShape = (() => {
  // 画像を読む（YouTube の画像は、ほかのサイトから読み取ってよい設定になっている）
  function loadImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  // 画像の明るさ（白黒）から、縦長かを見分ける。gray[y * w + x]
  function isVertical(gray, w, h, opt = Settings.youtubeShape) {
    const top = opt.skipRows;
    const bottom = h - opt.skipRows; // 上下の黒い帯は見ない
    // 列ごとに、左右の列との明るさの差の平均（縦の線がくっきりしているほど大きい）
    const edge = new Array(w).fill(0);
    for (let x = 1; x < w - 1; x++) {
      let sum = 0;
      for (let y = top; y < bottom; y++) sum += Math.abs(gray[y * w + x + 1] - gray[y * w + x - 1]);
      edge[x] = sum / (bottom - top);
    }
    const sorted = edge.slice(1, w - 1).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] || 0.1;
    // 左右で同じ位置にある線のうち、弱いほうがいちばん強い所
    let best = 0;
    for (let x = opt.searchFrom; x <= opt.searchTo; x++) best = Math.max(best, Math.min(edge[x], edge[w - 1 - x]));
    return best / median >= opt.edgeRatio;
  }

  // id：動画の ID。戻り値：'vertical' / 'horizontal' / null（読めなかった）
  async function detect(id) {
    const img = await loadImage(YouTubeLink.imageOf(id));
    if (!img || !img.naturalWidth) return null;
    try {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const rgba = ctx.getImageData(0, 0, w, h).data;
      const gray = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) gray[i] = rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11;
      return isVertical(gray, w, h) ? 'vertical' : 'horizontal';
    } catch (e) {
      return null; // 読み取りを止められたときなど
    }
  }

  return { detect, isVertical };
})();
