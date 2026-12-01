// 記録の準備で角が見えないときに、代わりに使う「線と線の交わる点」を小さいコート図から選んでもらう（表示と選ぶだけ）。
// コート図は動画と同じ向き（後ろから撮った動画：上が奥、下が手前）。
// iPhone では絵（SVG）の上を押しても合図が届かなかったので、線だけを絵で描き、
// 押すのは図を入れたボタン（HTML）で受け取る（「やめる」などと同じく押せる）。点も HTML の丸で並べる。
const CalibPicker = (() => {

// box：図を入れるボタン（button） / used：もう使った点（選べない） / target：本来置くはずだった角（目印に赤い枠）
// chosen：今選んでいる点（ピンクで目立たせる） / onPick(点)：交わる点が押されたとき
function draw(box, { used, target, chosen, onPick }) {
  const { W, HALF, SHORT, SIDE, LONG, intersections } = CourtPoints;
  const NS = 'http://www.w3.org/2000/svg';
  const M = 0.8;
  const VB = [-SIDE - M, -HALF - M, W + (SIDE + M) * 2, (HALF + M) * 2];
  // コート上の位置（m）→ 箱の中の位置（%）
  const left = (x) => ((x - VB[0]) / VB[2]) * 100 + '%';
  const top = (y) => ((y - VB[1]) / VB[3]) * 100 + '%';

  box.innerHTML = '';
  // 線は絵で描く（押すのは受け取らない）
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', VB.join(' '));
  svg.style.pointerEvents = 'none';
  box.appendChild(svg);
  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    svg.appendChild(e);
    return e;
  };
  el('rect', { x: -SIDE, y: -HALF, width: W + SIDE * 2, height: HALF * 2, fill: '#2e8b57' });
  const line = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2, stroke: '#fff', 'stroke-width': 0.06 });
  [-SIDE, 0, W, W + SIDE].forEach((x) => line(x, -HALF, x, HALF));
  [-HALF, -LONG, -SHORT, SHORT, LONG, HALF].forEach((y) => line(-SIDE, y, W + SIDE, y));
  line(W / 2, -HALF, W / 2, -SHORT);
  line(W / 2, SHORT, W / 2, HALF);
  el('line', { x1: -SIDE - 0.3, y1: 0, x2: W + SIDE + 0.3, y2: 0, stroke: '#222', 'stroke-width': 0.1 }); // ネット
  const t = el('text', { x: W / 2, y: -HALF - 0.25, 'font-size': 0.4, 'text-anchor': 'middle', fill: '#555' });
  t.textContent = '奥';
  const b = el('text', { x: W / 2, y: HALF + 0.6, 'font-size': 0.4, 'text-anchor': 'middle', fill: '#555' });
  b.textContent = '手前（カメラ側）';

  // 点は HTML の丸で重ねる
  const dot = (p, cls) => {
    const d = document.createElement('span');
    d.className = cls;
    d.style.left = left(p[0]);
    d.style.top = top(p[1]);
    box.appendChild(d);
  };
  if (target) dot(target, 'pick-target'); // 見えない角に赤い枠
  const same = (a, p) => Math.abs(a[0] - p[0]) < 1e-6 && Math.abs(a[1] - p[1]) < 1e-6;
  const all = intersections();
  const free = all.filter((p) => !used.some((u) => same(u, p)));
  all.forEach((p) => dot(p, free.includes(p) ? 'pick-dot' : 'pick-dot taken'));
  if (chosen) dot(chosen, 'pick-chosen'); // 今選んでいる点

  // ボタン全体で押した所を受け取り、いちばん近い交わる点を選ぶ（丸のぴったり上でなくても、近くを押せば選べる）
  const choose = (e) => {
    const r = box.getBoundingClientRect();
    const x = VB[0] + (e.clientX - r.left) / r.width * VB[2];
    const y = VB[1] + (e.clientY - r.top) / r.height * VB[3];
    const best = free.map((p) => ({ p, d: Math.hypot(p[0] - x, p[1] - y) })).sort((a, c) => a.d - c.d)[0];
    if (best) onPick(best.p);
  };
  box.onclick = choose;
}

return { draw };
})();
