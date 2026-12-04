// 「AIに聞く文章」を組み立てる係。集計（Stats.summarize の結果）とメモを、AI が読みやすい文章に並べる。
// 決まった文面は aiPromptData.js。画面のこと・コピーのことは知らない。
const AiPrompt = (() => {
  const NONE = '（未選択）';

  // 集計の区切り → 「■ 失点：自分のミス（5回）」と、内訳ごとに「ショット：スマッシュ 3、クリア 2」
  function statsLines(summary) {
    const lines = [];
    summary.sections.filter((s) => s.count > 0).forEach((s) => {
      lines.push('■ ' + s.title + '（' + s.count + '回）');
      s.groups.forEach((g) => {
        const items = g.items.map((i) => (i.label === NONE ? '未選択' : i.label) + ' ' + i.count);
        lines.push('　' + g.label + '：' + items.join('、'));
      });
    });
    return lines;
  }

  // メモのある記録 → 「・失点／自分・スマッシュ・ミス（原因：動きが遅れた）：足が止まっていた」
  function memoLines(records, scoreOf) {
    const withMemo = records.filter((r) => r.memo && r.memo.trim());
    if (withMemo.length === 0) return [];
    const limit = AiPromptData.memoLimit;
    const lines = ['【メモ】'];
    withMemo.slice(0, limit).forEach((r) => {
      const what = [r.player, r.shot, r.outcome].filter(Boolean).join('・');
      const cause = r.cause ? '（原因：' + r.cause + '）' : '';
      lines.push('・' + scoreOf(r) + '／' + what + cause + '：' + r.memo.trim());
    });
    if (withMemo.length > limit) lines.push('（ほか' + (withMemo.length - limit) + '件は省略）');
    return lines;
  }

  // scopeLabel：「1試合」「全3試合」など / scoreOf(record)：'得点' か '失点'
  function build(summary, records, { scopeLabel, scoreOf }) {
    const memos = memoLines(records, scoreOf);
    return [
      AiPromptData.intro,
      '対象：' + scopeLabel + '（' + summary.total + '点ぶん：得点 ' + summary.points + '／失点 ' + summary.losses + '）',
      '',
      ...AiPromptData.rules,
      '',
      '【集計】',
      ...statsLines(summary),
      ...(memos.length ? ['', ...memos] : []),
      '',
      ...AiPromptData.practice,
      '',
      ...AiPromptData.request,
    ].join('\n');
  }

  return { build };
})();
