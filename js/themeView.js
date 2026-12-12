// 練習テーマの表示だけを持つ（ホーム・集計の上・記録をおわったときのポップアップ）。
// 数字の計算は Progress（progress.js）、テーマの保存は Theme（theme.js）に任せる。
// 文で説明せず、「38% → 20%」の大きな数字と、試合ごとの棒で見せる（読まなくても分かるように）。
const ThemeView = (() => {
  const homeBox = document.getElementById('themeHome');
  const statsBox = document.getElementById('themeStats');
  const finished = document.getElementById('finishedTheme');
  let justSet = false; // テーマを決めた直後（次に描くときに、決めたことを伝える）

  // 結果の見出し（色だけで分からないように、矢印と言葉を付ける）
  const VERDICT = {
    down: { mark: '↓ 減った', cls: 'good' },
    same: { mark: '→ 同じくらい', cls: 'same' },
    up: { mark: '↑ 増えた', cls: 'bad' },
  };

  // テーマを決める前に、ホームに出す「例」（どんなふうに出るかを、絵で先に見せる）
  const EXAMPLE = {
    bars: [{ label: '1試合目', rate: 0.38 }, { label: '2試合目', rate: 0.20 }],
    caption: '練習を1つ決めると、試合ごとにこう出ます。集計の［これを練習する］で決めます',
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

  // 比べた結果を、大きな数字と棒にする（r：Progress.compare の結果 / rows：棒に出す試合）
  function result(r, rows) {
    const wrap = document.createDocumentFragment();
    if (r.verdict === 'few') {
      wrap.appendChild(el('p', 'theme-note', 'あと' + r.need + '点、失点を記録すると出ます'));
      return wrap;
    }
    wrap.appendChild(numbers(r.prev ? r.prev.rate : null, r.now.rate, r.verdict));
    if (r.verdict === 'first') wrap.appendChild(el('p', 'theme-note', '次の試合と比べます'));
    if (rows.length >= 2) wrap.appendChild(barChart(rows.map((x) => ({ label: dateOf(x), rate: x.rate })), r.verdict));
    return wrap;
  }

  // テーマの欄（何を練習中か → 数字 → 棒）を作る
  function card(box, theme, r, rows) {
    box.appendChild(el('div', 'theme-title', '練習中：' + theme.text));
    if (r) box.appendChild(result(r, rows));
    else box.appendChild(el('p', 'theme-note', '失点を ' + Settings.theme.minLosses + '点以上記録した試合で比べます'));
  }

  // テーマを決める前の「例」
  function example(box) {
    box.classList.add('example');
    box.appendChild(el('span', 'theme-example-tag', '例'));
    const [a, b] = EXAMPLE.bars;
    box.appendChild(numbers(a.rate, b.rate, 'down'));
    box.appendChild(barChart(EXAMPLE.bars, 'down'));
    box.appendChild(el('p', 'theme-note', EXAMPLE.caption));
  }

  // ポップアップに出す短い一行
  function shortLine(r) {
    if (r.verdict === 'few') return 'あと' + r.need + '点、失点を記録すると比べられます';
    if (r.verdict === 'first') return pct(r.now.rate) + '（次の試合と比べます）';
    return pct(r.prev.rate) + ' → ' + pct(r.now.rate) + '（' + VERDICT[r.verdict].mark + '）';
  }

  // s：{ theme（Theme.current()）, isHome（試合を開いていない）,
  //      home（Progress.latest の結果）, match（今の試合の Progress.compare の結果）,
  //      homeBars・matchBars（Progress.history の結果。棒に出す試合） }
  function render(s) {
    // ホーム：テーマがあれば、いちばん新しい試合の結果。なければ「例」
    homeBox.innerHTML = '';
    homeBox.classList.remove('example');
    homeBox.hidden = !s.isHome;
    if (!homeBox.hidden) {
      if (s.theme) card(homeBox, s.theme, s.home, s.homeBars);
      else example(homeBox);
    }

    // 集計の上：今の試合の結果
    statsBox.innerHTML = '';
    statsBox.hidden = s.isHome || !s.theme;
    if (!statsBox.hidden) {
      card(statsBox, s.theme, s.match, s.matchBars);
      if (justSet) statsBox.appendChild(el('p', 'theme-note theme-set', '練習のテーマにしました'));
    }
    justSet = false;

    // 記録をおわったときのポップアップ：今の試合の結果
    finished.hidden = !s.theme || !s.match;
    if (!finished.hidden) finished.textContent = '練習テーマ：' + shortLine(s.match);
  }

  return {
    render,
    // テーマを決めた直後に呼ぶ（次に描くときに「練習のテーマにしました」と出す）
    markJustSet: () => { justSet = true; },
    // 集計の上のテーマの欄が見える所までスクロールする
    reveal: () => statsBox.scrollIntoView({ block: 'center' }),
  };
})();
