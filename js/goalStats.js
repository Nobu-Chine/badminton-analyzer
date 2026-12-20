// 練習日記の「次の練習の目標」を数える計算だけを持つ（画面には触らない）。
// 同じ目標を何回立てたか・次の練習で覚えていたか・できたかを、目標ごとにまとめる。自分だけで見るためのもの。
// 目標は文のまま比べる（前後の空白だけ除く）。同じ文になるよう、入力欄で「前に立てた目標」をボタンで選べるようにしている。
// 目安の数字（いつ「小さく分けてみる」を出すか など）は settings.js の goalStats。
const GoalStats = (() => {
  const norm = (t) => String(t || '').trim();

  // entries：Diary.list()（新しい日から）
  // 戻り値：[{ goal, set（立てた回数）, checked（覚えていたかを答えた回数）, remembered, done（できた）, little（少しできた）,
  //           lastDate, tag: 'improved'（できるようになった）/ 'shorten'（もっと短い言葉に）/ 'split'（小さく分けてみる）/ null }]
  //   立てた回数の多い順（同じなら新しく立てた順）
  function summarize(entries, opt = Settings.goalStats) {
    const byGoal = new Map();
    const row = (goal) => {
      if (!byGoal.has(goal)) byGoal.set(goal, { goal, set: 0, checked: 0, remembered: 0, done: 0, little: 0, lastDate: '', results: [] });
      return byGoal.get(goal);
    };
    // 古い日から順に見る（「続けてできた」を数えるため）
    entries.slice().reverse().forEach((e) => {
      const c = e.check;
      if (c && norm(c.goal) && c.remembered !== null && c.remembered !== undefined) {
        const r = row(norm(c.goal));
        r.checked += 1;
        if (c.remembered) r.remembered += 1;
        if (c.done === 'できた') r.done += 1;
        if (c.done === '少しできた') r.little += 1;
        r.results.push(c.done === 'できた');
      }
      const g = norm(e.goal);
      if (g) {
        const r = row(g);
        r.set += 1;
        r.lastDate = e.date;
      }
    });
    return [...byGoal.values()]
      .filter((r) => r.set > 0)
      .map((r) => {
        const last = r.results.slice(-opt.improvedStreak);
        const improved = last.length === opt.improvedStreak && last.every(Boolean);
        // 忘れてばかりなら、まず覚えられる短さに（できたかどうかより先）
        const shorten = !improved && r.checked >= opt.shortenMinChecked && r.remembered / r.checked < opt.shortenRememberRate;
        const split = !improved && !shorten && r.set >= opt.splitMinSet && r.checked > 0 && r.done / r.checked < opt.splitDoneRate;
        const { results, ...rest } = r;
        return Object.assign(rest, { tag: improved ? 'improved' : shorten ? 'shorten' : split ? 'split' : null });
      })
      .sort((a, b) => (b.set - a.set) || (a.lastDate < b.lastDate ? 1 : -1));
  }

  // 前に立てた目標（新しく立てた順・同じ文は1つ）。入力欄のボタンに出す
  function recentGoals(entries, n = Settings.goalStats.recentCount) {
    const seen = [];
    entries.forEach((e) => {
      const g = norm(e.goal);
      if (g && !seen.includes(g)) seen.push(g);
    });
    return seen.slice(0, n);
  }

  // その日より前に、この目標を何回立てたかと、前回ふり返ったときの結果（Check の「この目標は○回目」に出す。12/20）
  //   entries：Diary.list() / goal：前の練習の目標 / date：いま書いている日（この日のふり返りは数えない）
  //   戻り値：{ count: 立てた回数, last: 'できた' / '少しできた' / 'できなかった' / '忘れていた' / null（まだふり返っていない） }
  function history(entries, goal, date) {
    const g = norm(goal);
    const before = entries.filter((e) => e.date < date); // 新しい日から
    const count = before.filter((e) => norm(e.goal) === g).length;
    const c = (before.find((e) => e.check && norm(e.check.goal) === g && e.check.remembered !== null && e.check.remembered !== undefined) || {}).check;
    const last = !c ? null : c.remembered ? (c.done || null) : '忘れていた';
    return { count, last };
  }

  return { summarize, recentGoals, history };
})();
