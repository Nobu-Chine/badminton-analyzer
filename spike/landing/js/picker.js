// 角が見えないときに、代わりに使う「線と線の交わる点」を小さいコート図から選んでもらう（表示と選ぶだけ）。
// コート図は動画と同じ向き（後ろから撮った動画：上が奥、下が手前）。
import { W, HALF, SHORT, SIDE, intersections } from './court.js';

// svg：コート図 / used：もう使った点（選べない） / target：本来置くはずだった角（目印に赤い枠）
// onPick(点)：交わる点が選ばれたとき / onTouched()：図が押されたとき（押した合図が届いているかの確認用）
export function drawPicker(svg, { used, target, onPick, onTouched }) {
  const NS = 'http://www.w3.org/2000/svg';
  const M = 0.8;
  svg.setAttribute('viewBox', [-SIDE - M, -HALF - M, W + (SIDE + M) * 2, (HALF + M) * 2].join(' '));
  svg.innerHTML = '';
  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    svg.appendChild(e);
    return e;
  };
  el('rect', { x: -SIDE, y: -HALF, width: W + SIDE * 2, height: HALF * 2, fill: '#2e8b57' });
  const line = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2, stroke: '#fff', 'stroke-width': 0.06 });
  [-SIDE, 0, W, W + SIDE].forEach((x) => line(x, -HALF, x, HALF));
  [-HALF, -HALF + 0.76, -SHORT, SHORT, HALF - 0.76, HALF].forEach((y) => line(-SIDE, y, W + SIDE, y));
  line(W / 2, -HALF, W / 2, -SHORT);
  line(W / 2, SHORT, W / 2, HALF);
  el('line', { x1: -SIDE - 0.3, y1: 0, x2: W + SIDE + 0.3, y2: 0, stroke: '#222', 'stroke-width': 0.1 }); // ネット
  const t = el('text', { x: W / 2, y: -HALF - 0.25, 'font-size': 0.4, 'text-anchor': 'middle', fill: '#555' });
  t.textContent = '奥';
  const b = el('text', { x: W / 2, y: HALF + 0.6, 'font-size': 0.4, 'text-anchor': 'middle', fill: '#555' });
  b.textContent = '手前（カメラ側）';

  // 見えない角に赤い枠
  if (target) el('circle', { cx: target[0], cy: target[1], r: 0.45, fill: 'none', stroke: '#e53935', 'stroke-width': 0.1 });

  const same = (a, p) => Math.abs(a[0] - p[0]) < 1e-6 && Math.abs(a[1] - p[1]) < 1e-6;
  const all = intersections();
  const free = all.filter((p) => !used.some((u) => same(u, p)));
  all.forEach((p) => {
    const taken = !free.includes(p); // 同じ配列の点どうしで比べる（使えない点は白っぽく）
    el('circle', { cx: p[0], cy: p[1], r: 0.2, fill: taken ? 'rgba(255,255,255,.35)' : '#ffd400', stroke: '#000', 'stroke-width': 0.03 });
  });

  // 図全体で押した所を受け取り、いちばん近い交わる点を選ぶ（丸のぴったり上でなくても、近くを押せば選べる。spike/pose と同じ）
  // 押した位置は、図の見た目の大きさと viewBox から自分で計算する（getScreenCTM は iPhone で浮かべた図だとずれることがあるため）
  const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
  const choose = (e) => {
    if (onTouched) onTouched();
    const r = svg.getBoundingClientRect();
    const x = vx + (e.clientX - r.left) / r.width * vw;
    const y = vy + (e.clientY - r.top) / r.height * vh;
    const best = free.map((p) => ({ p, d: Math.hypot(p[0] - x, p[1] - y) })).sort((a, b) => a.d - b.d)[0];
    if (best) onPick(best.p);
  };
  // 念のため「押した」と「指を離した」の両方で受け取る（どちらかが届けば選べる。2回届いても同じ点になる）
  svg.onclick = choose;
  svg.onpointerup = choose;
}
