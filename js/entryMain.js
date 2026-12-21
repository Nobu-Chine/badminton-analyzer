// 入口（index.html）の部品をつなぐだけ。日記・試合のデータと、前の試合の課題の結果を、EntryView に渡す。
Diary.init();
Matches.init(Rules.upgrade);
// テスト用の入口（?test・PR のプレビュー）のときだけ、テスト用の試合と日記を入れる
TestMode.seedIfEmpty(Matches, Rules.upgrade);
TestMode.seedDiaryIfEmpty(Diary);

(() => {
  const today = Diary.today();
  const prev = Diary.previousGoal(today);
  const focus = Progress.latestFocus(Matches.byMatch(), { scoreOf: Rules.score, zoneOf: Rules.zone });
  EntryView.render({
    diary: { written: Diary.list().some((e) => e.date === today), goal: prev ? prev.goal : '' },
    analysis: { focus, matchCount: Matches.list().length },
  });
})();
