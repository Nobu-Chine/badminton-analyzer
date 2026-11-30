// 動画の上でコートの四隅を順に置いてもらい、映像 → コートの変換の式を作る。
// 指を置いたまま動かして合わせ、離した所に点を置く（細かい所は2本指で拡大してから）。
// 置いた点は、あとから指でつかんで動かせる（黄色い線を見ながら微調整できる）。
import { computeHomography } from './homography.js';
import { CORNERS, CORNER_LABELS } from './court.js';

// canvas：動画の上に重ねた透明の板 / video：動画
// onChange()：点が増えた・動いたとき / onShuttle([x, y])：四隅がそろったあと、何もない所で指を離したとき（シャトルの位置）
// isPinching()：2本指で拡大している間は true（その間は点を置かない）
export function createCorners(canvas, video, { onChange, onShuttle, isPinching }) {
  const GRAB = 28; // 置いた点から画面上で何px以内を押したら「つかんだ」とみなすか
  let points = []; // 動画のピクセル [[x, y], ...]（最大4つ）
  let drag = null; // 指を置いている間：{ index: つかんだ点の番号（新しい点なら -1）, pos, from }

  // 画面上の位置を、動画の元のピクセルに直す（拡大していても、板の見た目の大きさから計算するのでずれない）
  function toImage(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * video.videoWidth, (e.clientY - r.top) / r.height * video.videoHeight];
  }

  function grabbed(e) {
    const r = canvas.getBoundingClientRect();
    const s = r.width / video.videoWidth;
    return points.findIndex(([x, y]) => Math.hypot(x * s - (e.clientX - r.left), y * s - (e.clientY - r.top)) < GRAB);
  }

  // 指の操作を取り消す（2本指で拡大し始めたとき）
  function cancel() {
    if (!drag) return;
    if (drag.index >= 0) points[drag.index] = drag.from;
    drag = null;
    onChange();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!video.videoWidth) return;
    if (isPinching()) { cancel(); return; }
    const index = grabbed(e);
    drag = { index, pos: toImage(e), from: index >= 0 ? points[index] : null };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* なくても動く */ }
    onChange();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (isPinching()) { cancel(); return; }
    drag.pos = toImage(e);
    if (drag.index >= 0) points[drag.index] = drag.pos;
    onChange();
  });
  canvas.addEventListener('pointerup', () => {
    if (!drag) return;
    const { index, pos } = drag;
    drag = null;
    if (isPinching()) { onChange(); return; }
    if (index < 0) {
      if (points.length < 4) points.push(pos); // 四隅を置く
      else onShuttle(pos);                     // 四隅がそろったあとは、シャトルの位置
    }
    onChange();
  });
  canvas.addEventListener('pointercancel', cancel);

  return {
    points: () => points,
    // 次に置いてもらう角の名前（そろっていれば null）
    nextLabel: () => (points.length < 4 ? CORNER_LABELS[points.length] : null),
    // これから点を置く所（指を置いている間）。なければ null
    preview: () => (drag && drag.index < 0 ? drag.pos : null),
    undo() { points.pop(); onChange(); },
    reset() { points = []; drag = null; onChange(); },
    // 映像 → コート と コート → 映像 の変換の式。4点そろっていなければ null
    homography() {
      if (points.length < 4) return null;
      const H = computeHomography(points, CORNERS);
      const Hinv = computeHomography(CORNERS, points);
      return H && Hinv ? { H, Hinv } : null;
    },
  };
}
