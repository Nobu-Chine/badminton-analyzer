// 練習日記のページ（diary.html）の部品をつなぐだけ。
// データ：Diary（diary.js）/ 入力欄：DiaryForm（diaryForm.js）/ 一覧：DiaryList（diaryList.js）
// 目標のふり返り：GoalStats（goalStats.js。数える）・GoalStatsView（goalStatsView.js。出す）
// 自分で回す PDCA：Pdca（pdca.js。数える）・PdcaView（pdcaView.js。出す）/ 今日の日記をおえる：DiaryFinishView（diaryFinishView.js）
Diary.init();
TestMode.seedDiaryIfEmpty(Diary); // テスト用の入口（?test・PR のプレビュー）のときだけ、テスト用の日記を入れる

let diaryDate = Diary.today(); // 入力欄で書いている日（開いたときは今日）

// 一覧と目標のふり返りを描き直す（書き換えるたび）
function showDiaryLists() {
  const entries = Diary.list();
  DiaryList.render(entries, diaryDate, pickDiaryDate);
  GoalStatsView.render(GoalStats.summarize(entries));
  PdcaView.render(Pdca.laps(entries), Pdca.steps(Diary.get(diaryDate)));
}

function showDiary() {
  // 前に立てた目標は、今書いている日を除いて出す（打っている途中の文がボタンにならないように）
  const pastGoals = GoalStats.recentGoals(Diary.list().filter((e) => e.date !== diaryDate));
  DiaryFinishView.reset();
  DiaryForm.show({ entry: Diary.get(diaryDate), prevGoal: Diary.previousGoal(diaryDate), extras: Diary.extraMenus(), today: Diary.today(), pastGoals });
  showDiaryLists();
}

// 別の日の日記を直す（一覧の［この日を直す］・日付を変えたとき）
function pickDiaryDate(date) {
  diaryDate = date;
  showDiary();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

DiaryForm.init({
  onChange(changes) {
    DiaryForm.saved(Diary.update(diaryDate, changes));
    showDiaryLists();
    if ('goal' in changes) DiaryFinishView.goalChanged(changes.goal);
  },
  onAddMenu: (name) => Diary.addExtraMenu(name),
  onDate: pickDiaryDate,
});

DoneTyping.attach(document.querySelector('.diary-form')); // 文字を打っている間、欄の下に［書きおわる］

// いちばん下の［今日の日記をおえる］：次の練習の目標を大きく出す
DiaryFinishView.init({
  getGoal: () => Diary.get(diaryDate).goal,
  getLaps: () => Pdca.laps(Diary.list()),
});

showDiary();

