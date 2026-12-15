// 入口（index.html）の部品をつなぐだけ。日記・試合・練習テーマのデータを読んで、EntryView に渡す。
Diary.init();
Matches.init(Rules.upgrade);
Theme.init();
// テスト用の入口（?test・PR のプレビュー）のときだけ、テスト用の試合と日記を入れる
TestMode.seedIfEmpty(Matches, Rules.upgrade);
TestMode.seedDiaryIfEmpty(Diary);

(() => {
  const today = Diary.today();
  const prev = Diary.previousGoal(today);
  const theme = Theme.current();
  const result = theme
    ? Progress.latest(Progress.perMatch(Matches.byMatch(), theme.choice, { scoreOf: Rules.score, zoneOf: Rules.zone }))
    : null;
  EntryView.render({
    diary: { written: Diary.list().some((e) => e.date === today), goal: prev ? prev.goal : '' },
    analysis: { theme: theme ? theme.text : '', result, matchCount: Matches.list().length },
  });
})();
