// 目標のふり返りの表示だけを持つ（練習日記のページ）。数えるのは GoalStats（goalStats.js）。
// 文で説明しすぎず、目標ごとに「立てた回数（大きな数字と棒）」「覚えていた・できた（分数）」と、目安のひとことだけ出す。
const GoalStatsView = (() => {
  const box = document.getElementById('goalStats');
  const rowsBox = document.getElementById('goalStatsRows');
  // 目安のひとこと（GoalStats の tag）
  const TAGS = {
    improved: { cls: 'improved', text: '✓ できるようになった' },
    shorten: { cls: 'split', text: 'もっと短い言葉にしてみる' },
    split: { cls: 'split', text: '目標を小さく分けてみる' },
  };

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  return {
    // rows：GoalStats.summarize の結果
    render(rows) {
      const shown = rows.slice(0, Settings.goalStats.rows);
      box.hidden = !shown.length;
      const max = Math.max(1, ...shown.map((r) => r.set));
      rowsBox.replaceChildren(...shown.map((r) => {
        const item = el('div', 'gs-row');
        const head = el('div', 'gs-head');
        const count = el('span', 'gs-count');
        count.append(el('b', '', String(r.set)), '回');
        head.append(el('span', 'gs-goal', r.goal), count);
        const bar = el('div', 'gs-bar');
        const fill = el('span');
        fill.style.width = Math.round(r.set / max * 100) + '%';
        bar.appendChild(fill);
        item.append(head, bar);
        item.appendChild(el('div', 'gs-detail', r.checked
          ? '覚えていた ' + r.remembered + '/' + r.checked + '　できた ' + r.done + '/' + r.checked + (r.little ? '（少し ' + r.little + '）' : '')
          : 'まだふり返っていない'));
        if (r.tag) item.appendChild(el('span', 'gs-tag ' + TAGS[r.tag].cls, TAGS[r.tag].text));
        return item;
      }));
    },
  };
})();
