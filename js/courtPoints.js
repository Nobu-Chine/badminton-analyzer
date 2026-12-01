// 記録の準備（動画の上でコートの四隅をタップ）で使う、コートの点と線（計算だけ。画面には触らない）。
// 座標はメートルで、コート図（court.js）と同じ：x はシングルスの幅 0〜W、y はネットが 0。
// ただし準備のときは「カメラから見た向き」：手前（カメラ側）が y>0。自分がどちら側かは、記録するときに合わせる。
// 今は後ろから撮った動画（コートの向き「縦」）だけ。
const CourtPoints = (() => {
  const W = Settings.court.width;
  const HALF = Settings.court.half;
  const SHORT = Settings.court.shortLine;
  const SIDE = (6.10 - W) / 2; // シングルスとダブルスのサイドラインの間（0.46m）
  const LONG = HALF - 0.76;    // ダブルスのロングサービスライン

  // いちばん外側の線（ダブルスのサイドライン × バックライン）の四隅。画面で見た順に置いてもらう
  const CORNERS = [[-SIDE, -HALF], [W + SIDE, -HALF], [W + SIDE, HALF], [-SIDE, HALF]];
  const CORNER_LABELS = ['奥の左', '奥の右', '手前の右', '手前の左'];

  // 角が見えないときに代わりに使える、線と線の交わる点（ネットの真下は床に線がないので除く）
  function intersections() {
    const pts = [];
    [-SIDE, 0, W, W + SIDE].forEach((x) => [-HALF, -LONG, -SHORT, SHORT, LONG, HALF].forEach((y) => pts.push([x, y])));
    [-HALF, -SHORT, SHORT, HALF].forEach((y) => pts.push([W / 2, y])); // センターラインの端
    return pts;
  }

  // 交わる点の名前（例：「手前のショートサービスライン × 右のシングルスのサイドライン」）
  function pointName([x, y]) {
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    const fb = y < 0 ? '奥の' : '手前の';
    const yName = near(Math.abs(y), HALF) ? 'バックライン'
      : near(Math.abs(y), LONG) ? 'ロングサービスライン（ダブルス）' : 'ショートサービスライン';
    const xName = near(x, W / 2) ? 'センターライン'
      : (x < W / 2 ? '左の' : '右の') + (near(x, -SIDE) || near(x, W + SIDE) ? 'ダブルス' : 'シングルス') + 'のサイドライン';
    return fb + yName + ' × ' + xName;
  }

  // 4点が作る四角形の面積（m²）。小さいと、点が近すぎるか一直線に並んでいて、正確に変換できない
  function quadArea(pts) {
    let s = 0;
    pts.forEach(([x1, y1], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; s += x1 * y2 - x2 * y1; });
    return Math.abs(s) / 2;
  }

  // 動画の上に重ねて描くコートの線（両端の点）。実際の線と重なれば、準備が合っている
  function lines() {
    const xs = [-SIDE, 0, W, W + SIDE];
    const ys = [-HALF, -LONG, -SHORT, 0, SHORT, LONG, HALF];
    return [
      ...xs.map((x) => [[x, -HALF], [x, HALF]]),
      ...ys.map((y) => [[-SIDE, y], [W + SIDE, y]]),
      [[W / 2, -HALF], [W / 2, -SHORT]],
      [[W / 2, SHORT], [W / 2, HALF]],
    ];
  }

  return { W, HALF, SHORT, SIDE, LONG, CORNERS, CORNER_LABELS, intersections, pointName, quadArea, lines };
})();
