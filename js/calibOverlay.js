// 記録の準備の画面で、動画の上に重ねた canvas に、四隅の点・コートの線を描く（表示だけ。試作 spike/landing の overlay.js から）。
const CalibOverlay = (() => {
function create(canvas, video) {
  const ctx = canvas.getContext('2d');

  // points：四隅 [[x, y], ...] / lines：コートの線（動画のピクセル） / shots：シャトルの位置 [[x, y], ...]
  // nextLabel：次にタップする角の名前
  // message：動画の下の端に出す一言（判定の結果など）
  // preview：これから点を置く所 [x, y]（指を置いている間）/ zoom：拡大率（拡大しても点や線が太くならないよう細く描く）
  function draw({ points = [], lines = [], shots = [], nextLabel = null, message = '', preview = null, zoom = 1 }) {
    if (!video.videoWidth) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const r = Math.max(4, canvas.width / 180) / zoom;

    // コートの線：実際の線と重なっていれば、四隅が合っている
    ctx.lineWidth = r / 2.5;
    ctx.strokeStyle = 'rgba(255, 212, 0, .85)';
    lines.forEach(([[x1, y1], [x2, y2]]) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });

    // 四隅の点（番号付き）
    ctx.font = 'bold ' + r * 2.6 + 'px sans-serif';
    points.forEach(([x, y], i) => {
      ctx.fillStyle = '#ffd400';
      ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.fillText(String(i + 1), x + r * 1.7, y - r * 1.3);
    });

    // シャトルの位置（最後のものを大きく）
    shots.forEach(([x, y], i) => {
      const last = i === shots.length - 1;
      ctx.fillStyle = last ? '#ff2bd6' : 'rgba(255, 43, 214, .5)';
      ctx.beginPath(); ctx.arc(x, y, r * (last ? 1.6 : 1), 0, Math.PI * 2); ctx.fill();
    });

    // これから点を置く所に十字（指を離すとここに置かれる）
    if (preview) {
      const [px, py] = preview;
      ctx.strokeStyle = '#ff2bd6';
      ctx.lineWidth = r / 2;
      ctx.beginPath();
      ctx.moveTo(px - r * 4, py); ctx.lineTo(px + r * 4, py);
      ctx.moveTo(px, py - r * 4); ctx.lineTo(px, py + r * 4);
      ctx.stroke();
    }

    // 判定の結果（画面の下の方まで見なくても分かるように、動画の下の端に重ねる）
    if (message) {
      const size = Math.max(16, canvas.width / 24);
      ctx.fillStyle = 'rgba(0,0,0,.65)';
      ctx.fillRect(0, canvas.height - size * 1.9, canvas.width, size * 1.9);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold ' + size + 'px sans-serif';
      ctx.fillText(message, size * 0.5, canvas.height - size * 0.6);
    }

    // 次にタップする角の案内
    if (nextLabel) {
      const size = Math.max(16, canvas.width / 28);
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(0, 0, canvas.width, size * 1.8);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold ' + size + 'px sans-serif';
      ctx.fillText('「' + nextLabel + '」をタップ（指を離した所に置かれます）', size * 0.5, size * 1.25);
    }
  }

  return { draw };
}

return { create };
})();
