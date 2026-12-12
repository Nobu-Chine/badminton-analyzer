// 弱点のひとこと：集計の結果（Stats.summarize）から、いちばん目立つ失点の傾向を短い文にする。
// 計算だけを持つ（画面には触らない）。何点たまったら出すかは settings.js の weakness。
// どの区切り・内訳を使うかは下の RULES。増やす・変えるときはここだけ書き換える。
const Weakness = (() => {
  const NONE = '（未選択）';

  // section：Stats の区切りの番号 / key：内訳 / text(名前, 回数, 失点の合計)：文（押したときの説明に使う）
  // label：画面で名前の上に小さく出す見出し / unit：回数の単位（画面は文にせず「見出し・名前・回数」だけで見せる）
  // theme(名前)：この文を練習のテーマにしたときの、テーマの文
  // skip：いちばん多いものを探すときに数えない名前（ネットインは運の要素が大きく、練習につながらないため）
  const RULES = [
    { section: 0, key: 'cause', label: '原因', unit: '点', skip: [Options.netIn.cause], text: (name, n, losses) => '失点' + losses + '点のうち、いちばん多い原因は「' + name + '」（' + n + '点）',
      theme: (name) => '「' + name + '」での失点を減らす' },
    { section: 1, key: 'shot', label: 'ミスしたショット', unit: '回', text: (name, n) => '自分のミスは「' + name + '」がいちばん多い（' + n + '回）',
      theme: (name) => '「' + name + '」のミスを減らす' },
    { section: 2, key: 'zone', label: '決められた場所', unit: '回', text: (name, n) => '相手に決められたのは「' + name + '」がいちばん多い（' + n + '回）',
      theme: (name) => '「' + name + '」に決められるのを減らす' },
  ];

  // 内訳の中でいちばん多いもの（同じ数なら「A」「B」と並べる）。少なすぎるときは null
  function topOf(group, minCount, skip = []) {
    const items = group.items.filter((i) => i.label !== NONE && !skip.includes(i.label));
    if (items.length === 0 || items[0].count < minCount) return null;
    const best = items.filter((i) => i.count === items[0].count);
    return { names: best.map((i) => i.label), first: best[0].label, count: best[0].count };
  }

  // 戻り値：{ ready: 出せるか, need: あと何点で出せるか, lines: [{ text, label, name, count, unit, choice, theme }] }
  //   label・name・count・unit は画面に出す「見出し・名前（同じ数なら A・B）・回数・単位」
  //   theme は、練習のテーマにしたときの文（同じ数で並んだときは、いちばん目のもの）
  //   choice は集計の棒と同じ形（押すとその場面を順に再生するため）
  function find(summary, opt = Settings.weakness) {
    if (summary.losses < opt.minLosses) return { ready: false, need: opt.minLosses - summary.losses, lines: [] };
    const lines = [];
    RULES.forEach((rule) => {
      const sec = summary.sections[rule.section];
      const group = sec && sec.groups.find((g) => g.key === rule.key);
      const top = group && topOf(group, opt.minCount, rule.skip);
      if (!top) return;
      lines.push({
        text: rule.text(top.names.join('」「'), top.count, summary.losses),
        label: rule.label, name: top.names.join('・'), count: top.count, unit: rule.unit,
        theme: rule.theme(top.first),
        choice: { section: sec.index, key: group.key, label: top.first,
          description: sec.title + '／' + group.label + '：' + top.first },
      });
    });
    return { ready: true, need: 0, lines };
  }

  return { find };
})();
