// 練習日記のページ（diary.html）の部品をつなぐだけ。
// データ：Diary（diary.js）/ 入力欄：DiaryForm（diaryForm.js）/ 一覧：DiaryList（diaryList.js）
// 目標のふり返り：GoalStats（goalStats.js。数える）・GoalStatsView（goalStatsView.js。出す）
// 自分で回す PDCA：Pdca（pdca.js。数える）・PdcaView（pdcaView.js。出す）/ 今日の日記をおえる：DiaryFinishView（diaryFinishView.js）
// 書くのをやめる：DiaryDeleteView（diaryDeleteView.js）・最近削除した日記：Trash（trash.js）・TrashView
// バックアップ：Backup（backup.js。ファイルのやり取り）・BackupData（backupData.js。中身）
Diary.init();
TestMode.seedDiaryIfEmpty(Diary); // テスト用の入口（?test・PR のプレビュー）のときだけ、テスト用の日記を入れる
Matches.init(Rules.upgrade); // バックアップに試合の記録もいっしょに入れるため（試合はこのページには出さない）
TestMode.seedIfEmpty(Matches, Rules.upgrade);

let diaryDate = Diary.today(); // 入力欄で書いている日（開いたときは今日）

// 一覧と目標のふり返りを描き直す（書き換えるたび）
function showDiaryLists() {
  const entries = Diary.list();
  DiaryList.render(entries, diaryDate, pickDiaryDate);
  GoalStatsView.render(GoalStats.summarize(entries));
  PdcaView.render(Pdca.laps(entries), Pdca.steps(Diary.get(diaryDate)));
  DiaryDeleteView.show(Diary.has(diaryDate));
  syncTrash();
}

// 最近削除した日記（日記だけ。試合・動画・記録は分析のページに出す）
function syncTrash() {
  TrashView.render(Trash.list().filter((i) => i.kind === 'diary'), { visible: true, daysLeft: Trash.daysLeft });
}

// 消した日記を戻す。select：戻した日を入力欄に出すか（消した直後の画面からは出す。一番下の一覧からは出さない）
function restoreDiary(id, select) {
  const item = Trash.get(id);
  if (!item) return;
  const { ok, restored, reason } = Diary.restore(item.payload);
  DiaryForm.saved(ok);
  if (!restored) {
    TrashView.setError(id, reason);
    syncTrash();
    return;
  }
  DiaryForm.saved(Trash.remove(id));
  if (select) diaryDate = item.payload.date;
  else TrashView.showStatus(item.label + 'を元に戻しました');
  showDiary();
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

// ［書くのをやめる］：書いたものを消して、書かなかったことにする。確認は出さず、最近削除した項目に入れる（消した直後の画面からも戻せる）
Trash.init();
TrashView.init({
  onRestore: (id) => restoreDiary(id, false),
  // 完全に削除（取り消せない。trashView.js で2回押してもらう）
  onPurge(id) {
    DiaryForm.saved(Trash.remove(id));
    syncTrash();
  },
});
DiaryDeleteView.init({
  onDelete() {
    const removed = Diary.remove(diaryDate);
    if (!removed) return null; // 何も書いていない：そのまま入口へ
    const dateLabel = Diary.dateLabel(diaryDate);
    const { ok, id } = Trash.add({ kind: 'diary', label: dateLabel + 'の練習日記', payload: removed.payload });
    DiaryForm.saved(removed.ok && ok);
    showDiary();
    return { dateLabel, undo: () => restoreDiary(id, true) };
  },
});

// いちばん下のバックアップ：試合の記録と日記を1つのファイルに書き出す・読み込む。結果はボタンのそばに出す
const backupStatus = document.getElementById('backupStatus');
Backup.init({
  name: '記録と日記',
  getData: () => BackupData.build(true),
  onExported() {
    backupStatus.textContent = 'ファイルに書き出しました。iPhone では「ファイル」アプリの「ダウンロード」に入ります';
  },
  onLoad(data) {
    const result = BackupData.load(data, Rules.upgrade);
    if (!result) {
      backupStatus.textContent = 'このファイルは読み込めません。「badminton-記録と日記-日付.json」のような、書き出したファイルを選んでください';
      return;
    }
    DiaryForm.saved(result.ok);
    showDiary();
    backupStatus.textContent = '読み込みました（増えた日記：' + result.days + '日分・増えた試合の記録：' + result.records + '件）';
  },
});

// いちばん下の［今日の日記をおえる］：次の練習の目標を大きく出す
DiaryFinishView.init({
  getGoal: () => Diary.get(diaryDate).goal,
  getLaps: () => Pdca.laps(Diary.list()),
});

showDiary();

