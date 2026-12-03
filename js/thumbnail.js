// 動画の今のコマを、小さな画像（JPEG の文字列）にする。前の試合の一覧で「どの動画か」を見て分かるようにするため。
// 1枚数KBなので、記録と一緒にこの端末へ保存できる。大きさと画質は settings.js の thumbnail。
const Thumbnail = (() => {
  const canvas = document.createElement('canvas');

  // 取れなければ null（まだ絵が読めていない、など）
  function capture(video) {
    if (!video.videoWidth || video.readyState < 2) return null;
    const opt = Settings.thumbnail;
    const scale = opt.longSide / Math.max(video.videoWidth, video.videoHeight);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    try {
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', opt.quality);
    } catch (e) {
      return null;
    }
  }

  return { capture };
})();
