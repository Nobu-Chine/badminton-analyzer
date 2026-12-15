// 練習日記のページ（diary.html）の部品をつなぐだけ。
// データ：Diary（diary.js）/ 入力欄：DiaryForm（diaryForm.js）/ 一覧：DiaryList（diaryList.js）
Diary.init();
TestMode.seedDiaryIfEmpty(Diary); // テスト用の入口（?test・PR のプレビュー）のときだけ、テスト用の日記を入れる

let diaryDate = Diary.today(); // 入力欄で書いている日（開いたときは今日）

function showDiary() {
  DiaryForm.show({ entry: Diary.get(diaryDate), prevGoal: Diary.previousGoal(diaryDate), extras: Diary.extraMenus(), today: Diary.today() });
  DiaryList.render(Diary.list(), diaryDate, pickDiaryDate);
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
    DiaryList.render(Diary.list(), diaryDate, pickDiaryDate);
  },
  onAddMenu: (name) => Diary.addExtraMenu(name),
  onDate: pickDiaryDate,
});

DoneTyping.attach(document.querySelector('.diary-form')); // 文字を打っている間、欄の下に［書きおわる］

showDiary();

