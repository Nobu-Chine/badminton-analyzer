// 記録の準備の画面の説明：最初に出すポップアップと、画面の上に出す小さなコート図（表示だけ）。
// 文と設定は prepHelpData.js。コートの点と線は courtPoints.js。
// ポップアップは動画にかぶさるので、角を置くたびには出さない（開いたときと、角が見えないときだけ）。
// 置いている間は、文ではなく小さなコート図で「今どの角か」を見せる。
const PrepHelp = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const dialog = document.getElementById('prepHelp');
  let off = !!Store.load(PrepHelpData.offKey, false);

  // 小さなコート図（後ろから撮った向き：上が奥）。box は div
  //   opt：{ target: 今の番の角の番号（なければ null）, numbers, intersections, cross }
  function drawMap(box, opt = {}) {
    const { W, HALF, SHORT, SIDE, LONG, CORNERS, intersections } = CourtPoints;
    const M = 0.9;
    const VB = [-SIDE - M, -HALF - M, W + (SIDE + M) * 2, (HALF + M) * 2];
    const left = (x) => ((x - VB[0]) / VB[2]) * 100 + '%';
    const top = (y) => ((y - VB[1]) / VB[3]) * 100 + '%';
    box.innerHTML = '';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', VB.join(' '));
    box.appendChild(svg);
    const el = (tag, attrs) => {
      const e = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
      svg.appendChild(e);
      return e;
    };
    el('rect', { x: -SIDE, y: -HALF, width: W + SIDE * 2, height: HALF * 2, fill: '#2e8b57' });
    const line = (x1, y1, x2, y2, w = 0.07, c = '#fff') => el('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w });
    [0, W].forEach((x) => line(x, -HALF, x, HALF));
    [-LONG, -SHORT, SHORT, LONG].forEach((y) => line(-SIDE, y, W + SIDE, y));
    line(W / 2, -HALF, W / 2, -SHORT);
    line(W / 2, SHORT, W / 2, HALF);
    // いちばん外側（ダブルス）の線は黄色で太く
    el('rect', { x: -SIDE, y: -HALF, width: W + SIDE * 2, height: HALF * 2, fill: 'none', stroke: '#ffd400', 'stroke-width': 0.2 });
    line(-SIDE - 0.3, 0, W + SIDE + 0.3, 0, 0.12, '#222'); // ネット
    const label = (text, y) => {
      const t = el('text', { x: W / 2, y, 'font-size': 0.6, 'text-anchor': 'middle', fill: '#555' });
      t.textContent = text;
    };
    label('奥', -HALF - 0.3);
    label('手前', HALF + 0.75);

    const mark = (p, cls, text) => {
      const s = document.createElement('span');
      s.className = cls;
      s.style.left = left(p[0]);
      s.style.top = top(p[1]);
      if (text) s.textContent = text;
      box.appendChild(s);
    };
    if (opt.intersections) intersections().forEach((p) => mark(p, 'help-dot'));
    if (opt.numbers) CORNERS.forEach((p, i) => mark(p, 'help-num', String(i + 1)));
    if (opt.target !== null && opt.target !== undefined) mark(CORNERS[opt.target], opt.cross ? 'help-cross' : 'help-target', opt.cross ? '×' : '');
  }

  // kind：'start' か 'hidden' / target：今の番の角の番号 / done()：閉じたあと（次から出さないなら、すぐ呼ぶ）
  function show(kind, target, done) {
    if (off) { done(); return; }
    const data = PrepHelpData[kind];
    dialog.innerHTML = '';
    const add = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      dialog.appendChild(e);
      return e;
    };
    add('div', 'step-head', data.title);
    drawMap(add('div', 'help-map'), Object.assign({ target }, data.map));
    data.lines.forEach((t) => add('p', 'help-line', t));
    const go = add('button', 'help-go', data.button);
    const never = add('button', 'link-btn help-never', PrepHelpData.neverLabel);
    const finish = () => { dialog.close(); done(); };
    go.onclick = finish;
    never.onclick = () => { off = true; Store.save(PrepHelpData.offKey, true); finish(); };
    dialog.oncancel = (e) => { e.preventDefault(); finish(); };
    dialog.showModal();
  }

  return { show, drawMap, isOpen: () => dialog.open };
})();
