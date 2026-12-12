// 練習テーマの表示だけを持つ（ホーム・集計の上・記録をおわったときのポップアップ）。
// 数字の計算は Progress（progress.js）、テーマの保存は Theme（theme.js）に任せる。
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

  // 比べた結果を、短い文の並びにする（r：Progress.compare の結果 / nowLabel：「この試合」か日付）
  function linesOf(r, nowLabel) {
    if (r.verdict === 'few') {
      return [nowLabel + '：失点 ' + r.now.losses + '点。あと' + r.need + '点記録すると、前の試合と比べられます'];
    }
    const now = nowLabel + '：' + r.now.hits + '回（失点 ' + r.now.losses + '点のうち ' + pct(r.now.rate) + '）';
    if (r.verdict === 'first') return [now, '比べられる前の試合はまだありません。次の試合で、この試合と比べられます'];
    // 差は「○ポイント」と言わず、前と今の割合を並べる（ポイントが得点に読めるため）
    const fromTo = '前の試合（' + dateOf(r.prev) + '）の ' + pct(r.prev.rate) + ' → ' + pct(r.now.rate);
    if (r.verdict === 'down') return [now, fromTo + ' に減りました。練習の成果が出ています'];
    if (r.verdict === 'up') return [now, fromTo + ' に増えました。もう一度、意識してみましょう'];
    return [now, fromTo + '。同じくらいです'];
  }

  // テーマの欄（見出し・テーマの文・結果）を作る
  function card(theme, result, nowLabel) {
    const wrap = document.createDocumentFragment();
    const head = el('div', 'theme-head');
    head.appendChild(el('span', 'theme-title', '練習テーマ'));
    const v = result && VERDICT[result.verdict];
    if (v) head.appendChild(el('span', 'theme-verdict ' + v.cls, v.mark));
    wrap.appendChild(head);
    wrap.appendChild(el('p', 'theme-text', theme.text));
    if (result) linesOf(result, nowLabel).forEach((t) => wrap.appendChild(el('p', 'theme-line', t)));
    return wrap;
  }

  // s：{ theme（Theme.current()）, isHome（試合を開いていない）, hasMatches（試合が1つでもある）,
  //      home（Progress.latest の結果）, match（今の試合の Progress.compare の結果） }
  function render(s) {
    // ホーム：テーマがあれば、いちばん新しい試合の結果。なければ、テーマの決め方を一行だけ
    homeBox.innerHTML = '';
    homeBox.hidden = !s.isHome || !s.hasMatches;
    if (!homeBox.hidden) {
      if (s.theme) {
        homeBox.appendChild(card(s.theme, s.home, s.home ? dateOf(s.home.now) : ''));
        if (!s.home) homeBox.appendChild(el('p', 'theme-line', '失点を ' + Settings.theme.minLosses + '点以上記録した試合で、前の試合と比べます'));
      } else {
        homeBox.appendChild(el('div', 'theme-title', '練習テーマ'));
        homeBox.appendChild(el('p', 'theme-line', '練習のテーマを1つ決めると、試合ごとに前より良くなったかが分かります。試合を開いて、集計の「弱点のひとこと」から選んでください'));
      }
    }

    // 集計の上：今の試合の結果
    statsBox.innerHTML = '';
    statsBox.hidden = s.isHome || !s.theme;
    if (!statsBox.hidden) {
      statsBox.appendChild(card(s.theme, s.match, 'この試合'));
      if (justSet) statsBox.appendChild(el('p', 'theme-line theme-set', '練習のテーマにしました。試合を記録するたびに、前の試合と比べた結果がここに出ます'));
    }
    justSet = false;

    // 記録をおわったときのポップアップ：今の試合の結果
    finished.hidden = !s.theme || !s.match;
    if (!finished.hidden) {
      finished.textContent = '練習テーマ：' + s.theme.text + '　' + linesOf(s.match, 'この試合').join('　');
    }
  }

  return {
    render,
    // テーマを決めた直後に呼ぶ（次に描くときに「練習のテーマにしました」と出す）
    markJustSet: () => { justSet = true; },
    // 集計の上のテーマの欄が見える所までスクロールする
    reveal: () => statsBox.scrollIntoView({ block: 'center' }),
  };
})();
