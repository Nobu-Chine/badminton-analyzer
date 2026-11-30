// 動画の上でコートの四隅を順に置いてもらい、映像 → コートの変換の式を作る。
// 指を置いたまま動かして合わせ、離した所に点を置く（細かい所は2本指で拡大してから）。
// 置いた点は、あとから指でつかんで動かせる（黄色い線を見ながら微調整できる）。
import { computeHomography } from './homography.js';
import { CORNERS, CORNER_LABELS, quadArea } from './court.js';
const MIN_AREA = 8; // 4点が作る四角形がこれより小さい（m²）と、正確に変換できない

// canvas：動画の上に重ねた透明の板 / video：動画
// onChange()：点が増えた・動いたとき / onShuttle([x, y])：四隅がそろったあと、何もない所で指を離したとき（シャトルの位置）
// isPinching()：2本指で拡大している間は true（その間は点を置かない）
// onNeedLabel(番号)：見えない角の代わりに置いた点が、コートのどの交わる点かを聞くとき
export function createCorners(canvas, video, { onChange, onShuttle, isPinching, onNeedLabel }) {
  const GRAB = 28; // 置いた点から画面上で何px以内を押したら「つかんだ」とみなすか
  let points = []; // 動画のピクセル [[x, y], ...]（最大4つ）
  let courtPts = []; // それぞれの点がコートのどこか（ふつうは四隅。見えない角は代わりに選んだ交わる点）
  // 見えない角のとき：先に動画の上で見えている交わる点を置き、あとでコートのどの点かを選んでもらう
  let wantSub = false;   // 次に置く点は「代わりの点」（コートのどこかは、置いたあとで選ぶ）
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
      if (points.length < 4) { // 四隅（または代わりの点）を置く
        points.push(pos);
        if (wantSub) {
          courtPts.push(null); // コートのどこかは、このあと図で選んでもらう
          wantSub = false;
          onChange();
          onNeedLabel(points.length - 1);
          return;
        }
        courtPts.push(CORNERS[courtPts.length]);
      }
      else onShuttle(pos);                     // 四隅がそろったあとは、シャトルの位置
    }
    onChange();
  });
  canvas.addEventListener('pointercancel', cancel);

  return {
    points: () => points,
    // 次に置いてもらう角の名前（そろっていれば null）
    nextLabel: () => (points.length < 4 ? (wantSub ? '見えている線の交わる点' : CORNER_LABELS[points.length] + 'の角') : null),
    // これから点を置く所（指を置いている間）。なければ null
    preview: () => (drag && drag.index < 0 ? drag.pos : null),
    undo() {
      if (wantSub) wantSub = false; // 「見えない」を押しただけなら、それを取り消す
      else { points.pop(); courtPts.pop(); }
      onChange();
    },
    reset() { points = []; courtPts = []; wantSub = false; drag = null; onChange(); },
    // 今の番の角が見えない → 次は、動画で見えている交わる点を置いてもらう
    markHidden() { wantSub = true; onChange(); },
    wantSub: () => wantSub,
    // 最後に置いた代わりの点が、コートのどの交わる点か（図で選ばれた）
    setLastCourt(courtPoint) { courtPts[courtPts.length - 1] = courtPoint; onChange(); },
    // 代わりの点を選ばずにやめた：置いた点を消す
    dropLast() { points.pop(); courtPts.pop(); onChange(); },
    // もう使った点と、まだ使っていない残りの角（代わりの点に選ばないように）
    //   i：今聞いている点の番号（その番の角は見えないので、残りの角はその次から）
    usedCourt: (i) => [...courtPts.filter(Boolean), ...CORNERS.slice(i + 1)],
    // 4点がそろっているのに変換できない理由（なければ null）
    problem() {
      if (points.length < 4 || courtPts.some((p) => !p)) return null;
      return quadArea(courtPts) < MIN_AREA ? '選んだ点が近すぎるか、一直線に並んでいます。なるべく離れた点を選んでください（四隅をやり直す）' : null;
    },
    // 映像 → コート と コート → 映像 の変換の式。4点そろっていなければ null
    homography() {
      if (points.length < 4 || courtPts.some((p) => !p) || quadArea(courtPts) < MIN_AREA) return null;
      const H = computeHomography(points, courtPts);
      const Hinv = computeHomography(courtPts, points);
      return H && Hinv ? { H, Hinv } : null;
    },
  };
}
