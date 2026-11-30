// 動画の上でコートの四隅を順にタップしてもらい、映像 → コートの変換の式を作る。
// 置いた点は、あとから指でつかんで動かせる（黄色い線を見ながら微調整できる）。
import { computeHomography } from './homography.js';
import { CORNERS, CORNER_LABELS } from './court.js';

// canvas：動画の上に重ねた透明の板 / video：動画
// onChange()：点が増えた・動いたとき / onShuttle([x, y])：四隅がそろったあと、何もない所をタップしたとき（シャトルの位置）
export function createCorners(canvas, video, { onChange, onShuttle }) {
  const GRAB = 28; // 置いた点から画面上で何px以内を押したら「つかんだ」とみなすか
  let points = []; // 動画のピクセル [[x, y], ...]（最大4つ）
  let drag = -1;   // つかんでいる点の番号

  // 画面上の位置を、動画の元のピクセルに直す
  function toImage(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * video.videoWidth, (e.clientY - r.top) / r.height * video.videoHeight];
  }

  function grabbed(e) {
    const r = canvas.getBoundingClientRect();
    const s = r.width / video.videoWidth;
    return points.findIndex(([x, y]) => Math.hypot(x * s - (e.clientX - r.left), y * s - (e.clientY - r.top)) < GRAB);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!video.videoWidth) return;
    drag = grabbed(e);
    if (drag >= 0) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* なくても動く */ } return; }
    if (points.length < 4) { points.push(toImage(e)); onChange(); return; }
    onShuttle(toImage(e)); // 四隅がそろったあとは、シャトルの位置
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag < 0) return;
    points[drag] = toImage(e);
    onChange();
  });
  const release = () => { drag = -1; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return {
    points: () => points,
    // 次にタップしてもらう角の名前（そろっていれば null）
    nextLabel: () => (points.length < 4 ? CORNER_LABELS[points.length] : null),
    undo() { points.pop(); onChange(); },
    reset() { points = []; onChange(); },
    // 映像 → コート と コート → 映像 の変換の式。4点そろっていなければ null
    homography() {
      if (points.length < 4) return null;
      const H = computeHomography(points, CORNERS);
      const Hinv = computeHomography(CORNERS, points);
      return H && Hinv ? { H, Hinv } : null;
    },
  };
}
