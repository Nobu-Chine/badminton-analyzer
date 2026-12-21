// 「前の試合の課題」の表示だけを持つ（ホーム・集計の上・記録をおわったときのポップアップ）。
// 課題は自動で決まる（前の試合でいちばん多かった失点の原因）。計算は Progress（progress.js）に任せる。
//   12/21 までは自分で決める「練習テーマ」だった（決める前の「例」・［これを練習する］・解除できない、をやめた）
// 文で説明せず、「38% → 20%」の大きな数字と、試合ごとの棒で見せる（読まなくても分かるように）。
const ThemeView = (() => {
  const homeBox = document.getElementById('themeHome');
  const statsBox = document.getElementById('themeStats');
  const finished = document.getElementById('finishedTheme');

  // 結果の見出し（色だけで分からないように、矢印と言葉を付ける）
  const VERDICT = {
    down: { mark: '↓ 減った', cls: 'good' },
    same: { mark: '→ 同じくらい', cls: 'same' },
    up: { mark: '↑ 増えた', cls: 'bad' },
  };

  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  const pct = (rate) => Math.round(rate * 100) + '%';
  const dateOf = (row) => {
    if (!row.created) return row.name;
    const d = new Date(row.created);
    return (d.getMonth() + 1) + '/' + d.getDate();
  };

  // 大きな数字の行：「失点のうち 38% → 20%」と、その横に結果（↓ 減った など）
  //   prev が null なら今の割合だけ
  function numbers(prevRate, nowRate, verdict) {
    const row = el('div', 'theme-numbers');
    row.appendChild(el('span', 'theme-unit', '失点のうち'));
    if (prevRate !== null) {
      row.appendChild(el('span', 'theme-prev', pct(prevRate)));
      row.appendChild(el('span', 'theme-arrow', '→'));
    }
    const v = VERDICT[verdict];
    row.appendChild(el('span', 'theme-now' + (v ? ' ' + v.cls : ''), pct(nowRate)));
    if (v) row.appendChild(el('span', 'theme-verdict ' + v.cls, v.mark));
    return row;
  }

  // 試合ごとの棒（bars：[{ label, rate }] 古い順）。いちばん右（新しい試合）を結果の色にする
  function barChart(bars, verdict) {
    const chart = el('div', 'theme-bars');
    const max = Math.max(...bars.map((b) => b.rate), 0.01);
    bars.forEach((b, i) => {
      const last = i === bars.length - 1;
      const col = el('div', 'theme-bar-col');
      col.appendChild(el('span', 'theme-bar-value', pct(b.rate)));
      const bar = el('span', 'theme-bar' + (last && VERDICT[verdict] ? ' ' + VERDICT[verdict].cls : ''));
      bar.style.height = Math.max(4, Math.round(b.rate / max * 100)) + '%';
      col.appendChild(bar);
      col.appendChild(el('span', 'theme-bar-label', b.label));
      chart.appendChild(col);
    });
    return chart;
  }

  // 課題の欄（前の試合の課題 → 大きな数字 → 試合ごとの棒）を作る（f：Progress.focus の結果）
  function card(box, f) {
    const r = f.result;
    box.appendChild(el('div', 'theme-title', '前の試合の課題：' + f.name));
    box.appendChild(numbers(r.prev.rate, r.now.rate, r.verdict));
    if (f.bars.length >= 2) box.appendChild(barChart(f.bars.map((x) => ({ label: dateOf(x), rate: x.rate })), r.verdict));
  }

  // ポップアップに出す短い一行
  function shortLine(f) {
    const r = f.result;
    return '前の試合の課題（' + f.name + '）：' + pct(r.prev.rate) + ' → ' + pct(r.now.rate) + '（' + VERDICT[r.verdict].mark + '）';
  }

  // s：{ isHome（試合を開いていない）, home（いちばん新しい試合の Progress.latestFocus）, match（今の試合の Progress.focus） }
  //   どれも、比べられないときは null（そのときは何も出さない）
  function render(s) {
    // ホーム：いちばん新しい試合の結果
    homeBox.innerHTML = '';
    homeBox.hidden = !s.isHome || !s.home;
    if (!homeBox.hidden) card(homeBox, s.home);

    // 集計の上：今の試合の結果
    statsBox.innerHTML = '';
    statsBox.hidden = s.isHome || !s.match;
    if (!statsBox.hidden) card(statsBox, s.match);

    // 記録をおわったときのポップアップ：今の試合の結果
    finished.hidden = !s.match;
    if (!finished.hidden) finished.textContent = shortLine(s.match);
  }

  return { render };
})();
