// 小さいコート図（縦・自分が下）に、変換したシャトルの位置を点で描く（表示だけ）。
import { W, HALF, SHORT, SIDE } from './court.js';

export function drawMiniCourt(svg, spots) {
  const NS = 'http://www.w3.org/2000/svg';
  const M = 1; // 外側の余白（アウトも描けるように）
  svg.setAttribute('viewBox', [-SIDE - M, -HALF - M, W + (SIDE + M) * 2, (HALF + M) * 2].join(' '));
  svg.innerHTML = '';
  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    svg.appendChild(e);
    return e;
  };
  el('rect', { x: -SIDE, y: -HALF, width: W + SIDE * 2, height: HALF * 2, fill: '#2e8b57' });
  el('rect', { x: -SIDE, y: -HALF, width: W + SIDE * 2, height: HALF, fill: '#3f7f63' }); // 相手コート（少し暗く）
  const line = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2, stroke: '#fff', 'stroke-width': 0.05 });
  [-SIDE, 0, W, W + SIDE].forEach((x) => line(x, -HALF, x, HALF));
  [-HALF, -SHORT, SHORT, HALF].forEach((y) => line(-SIDE, y, W + SIDE, y));
  line(W / 2, -HALF, W / 2, -SHORT);
  line(W / 2, SHORT, W / 2, HALF);
  el('line', { x1: -SIDE - 0.3, y1: 0, x2: W + SIDE + 0.3, y2: 0, stroke: '#222', 'stroke-width': 0.1 }); // ネット

  spots.forEach(([x, y], i) => {
    const last = i === spots.length - 1;
    el('circle', { cx: x, cy: y, r: last ? 0.22 : 0.15, fill: last ? '#ff2bd6' : 'rgba(255,43,214,.55)', stroke: '#fff', 'stroke-width': 0.04 });
  });
}
