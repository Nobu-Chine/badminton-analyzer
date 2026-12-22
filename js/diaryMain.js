// 練習日記のページ（diary.html）の部品をつなぐだけ。
// データ：Diary（diary.js）/ 入力欄：DiaryForm（diaryForm.js）/ 一覧：DiaryList（diaryList.js）
// 目標のふり返り：GoalStats（goalStats.js。数える）・GoalStatsView（goalStatsView.js。出す）
// 自分で回す PDCA：Pdca（pdca.js。数える）・PdcaView（pdcaView.js。出す）/ 今日の日記をおえる：DiaryFinishView（diaryFinishView.js）
// 書くのをやめる：DiaryDeleteView（diaryDeleteView.js）・最近削除した日記：Trash（trash.js）・TrashView
// 日記をファイルに残す・戻す：Backup（backup.js。ファイルのやり取り）・BackupData（backupData.js。中身）・DiaryBackupView（diaryBackupView.js。表示）
// 今日はおわる：DiaryEndView（diaryEndView.js）/ 書いたことを知らせる：DiaryShare（diaryShare.js。表示）・SharePrefs（sharePrefs.js。選んだひとこと）
// 練習の後に知らせる：Reminder（reminder.js。覚える）・ReminderCal（reminderCal.js。予定を作る）・ReminderView（reminderView.js。表示）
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
  const entry = Diary.get(diaryDate);
  const step = DiaryStep.of(entry, !!Diary.previousGoal(diaryDate));
  PdcaView.render(Pdca.laps(entries), Pdca.steps(entry), DiaryStep.letter(step.now));
  DiaryStepView.render(step); // いまはここ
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
  const prevGoal = Diary.previousGoal(diaryDate);
  const prevHistory = prevGoal ? GoalStats.history(Diary.list(), prevGoal.goal, diaryDate) : null;
  DiaryForm.show({ entry: Diary.get(diaryDate), prevGoal, prevHistory, extras: Diary.extraMenus(), today: Diary.today(), pastGoals });
  // 前の目標がない日だけ、初めての人への一言（ほかの日の日記が1つもなければ「はじめての日記」）
  DiaryFirstView.render({ hasPrevGoal: !!prevGoal, first: !Diary.list().some((e) => e.date !== diaryDate) });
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

// いちばん下の［日記をファイルに残す］［残したファイルから戻す］：試合の記録と日記を1つのファイルにする。結果はボタンのそばに出す
DiaryBackupView.init({ onExport: Backup.exportNow });
Backup.init({
  name: DiaryMenus.backupFileName,
  getData: () => BackupData.build(true),
  onExported: DiaryBackupView.exported,
  onLoad(data) {
    const result = BackupData.load(data, Rules.upgrade);
    if (result) {
      DiaryForm.saved(result.ok);
      showDiary();
    }
    DiaryBackupView.restored(result);
  },
});

// 練習の後に知らせる：選んだ曜日・時刻を覚え、カレンダーに入れる予定を作る（Reminder・ReminderCal・ReminderView）
ReminderView.init({
  state: Reminder.load(),
  onChange(changes) {
    DiaryForm.saved(Reminder.update(changes));
    return Reminder.load();
  },
  onBook(app) {
    DiaryForm.saved(Reminder.book(app));
    return Reminder.load();
  },
});

// 日記をおえたポップアップの［書いたことを知らせる］：選んだひとことを覚える（SharePrefs）
DiaryShare.init({ word: SharePrefs.word(), onWord: (key) => DiaryForm.saved(SharePrefs.setWord(key)) });

// 日記をおえたポップアップのいちばん下の［🏁 今日はおわる］：おわりの画面に、次に通知が鳴る日時を出す
DiaryEndView.init({ getNextReminder: () => (Settings.reminder.show ? Reminder.next(new Date()) : null) }); // 通知を隠しているあいだは出さない

// いちばん下の［今日の日記をおえる］：次の練習の目標を大きく出す
DiaryFinishView.init({
  getGoal: () => Diary.get(diaryDate).goal,
  getLaps: () => Pdca.laps(Diary.list()),
  getWeek: () => DiaryLevel.weekCount(Diary.list(), Diary.today()), // 今週書いた回数（知らせる文に足す）
  isTeamDay: () => Diary.weekday(diaryDate) === Settings.teamPracticeDay, // チームの練習の日なら、知らせる文の1行目を変える
  // しばらくファイルに残していなければ、ポップアップのいちばん下で声をかける
  onOpen() {
    DiaryBackupView.prepareNudge(Backup.daysSinceExport(), (Diary.list().slice(-1)[0] || {}).date);
    ReminderView.reset(); // 前に押した「予約した」の一行は消す
  },
});

showDiary();

