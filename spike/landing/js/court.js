// コートの寸法と、落ちた場所の判定（計算だけ。画面には触らない）。
// 座標はメートル。本体（js/court.js）と同じ：x はシングルスの幅 0〜W、y はネットが 0、自分のコートがプラス。
export const W = 5.18;      // シングルスの幅
export const HALF = 6.70;   // ネットからバックラインまで
export const SHORT = 1.98;  // ネットからショートサービスラインまで
export const SIDE = (6.10 - W) / 2; // シングルスとダブルスのサイドラインの間（0.46m）
const BACK_RATIO = 0.25;    // 後ろの 1/4 を「コート奥」とする（本体の settings.js と同じ）

// いちばん外側の線（ダブルスのサイドライン × バックライン）の四隅
// 撮った画面で見た順：奥の左 → 奥の右 → 手前の右 → 手前の左（後ろから縦に撮った動画。手前が y>0）
export const CORNERS = [[-SIDE, -HALF], [W + SIDE, -HALF], [W + SIDE, HALF], [-SIDE, HALF]];
export const CORNER_LABELS = ['奥の左', '奥の右', '手前の右', '手前の左'];

// 角が見えないときに代わりに使える、線と線の交わる点（ネットの真下は床に線がないので除く）
const XS = [-SIDE, 0, W, W + SIDE];
const YS = [-HALF, -HALF + 0.76, -SHORT, SHORT, HALF - 0.76, HALF];
export function intersections() {
  const pts = [];
  XS.forEach((x) => YS.forEach((y) => pts.push([x, y])));
  [-HALF, -SHORT, SHORT, HALF].forEach((y) => pts.push([W / 2, y])); // センターラインの端
  return pts;
}

// 交わる点の名前（例：「奥のショートサービスライン × 右のシングルスのサイドライン」）。選んだ点の確認に使う
export function pointName([x, y]) {
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  const fb = y < 0 ? '奥の' : '手前の';
  const yName = near(Math.abs(y), HALF) ? 'バックライン'
    : near(Math.abs(y), HALF - 0.76) ? 'ロングサービスライン（ダブルス）' : 'ショートサービスライン';
  const xName = near(x, W / 2) ? 'センターライン'
    : (x < W / 2 ? '左の' : '右の') + (near(x, -SIDE) || near(x, W + SIDE) ? 'ダブルス' : 'シングルス') + 'のサイドライン';
  return fb + yName + ' × ' + xName;
}

// 4点が作る四角形の面積（m²）。小さいと、点が近すぎるか一直線に並んでいて、正確に変換できない
export function quadArea(pts) {
  let s = 0;
  pts.forEach(([x1, y1], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; s += x1 * y2 - x2 * y1; });
  return Math.abs(s) / 2;
}

// 動画の上に重ねて描くコートの線（両端の点）
export function courtLines() {
  const xs = [-SIDE, 0, W, W + SIDE];
  const ys = [-HALF, -HALF + 0.76, -SHORT, 0, SHORT, HALF - 0.76, HALF];
  return [
    ...xs.map((x) => [[x, -HALF], [x, HALF]]),
    ...ys.map((y) => [[-SIDE, y], [W + SIDE, y]]),
    [[W / 2, -HALF], [W / 2, -SHORT]],
    [[W / 2, SHORT], [W / 2, HALF]],
  ];
}

// 手前・奥のどちらが自分かで、自分がいつも y>0 に来るように向きをそろえる
export function toMySide([x, y], meNear) {
  return meNear ? [x, y] : [W - x, -y];
}

// 落ちた場所を言葉にする（シングルスの線で判定）
//   戻り値：{ side: '自分コート'|'相手コート', area: 'ネット前'|'中盤'|'コート奥'|null, out: アウトか, text }
export function judge([x, y]) {
  const side = y > 0 ? '自分コート' : '相手コート';
  const d = Math.abs(y);
  const out = x < 0 || x > W || d > HALF;
  let area = null;
  if (!out) area = d <= SHORT ? 'ネット前' : d >= HALF * (1 - BACK_RATIO) ? 'コート奥' : '中盤';
  const text = out ? side + 'の外（アウト）' : side + '・' + area;
  return { side, area, out, text };
}
