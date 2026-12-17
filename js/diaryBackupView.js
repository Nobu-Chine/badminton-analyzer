// 日記をファイルに残す・戻す の表示だけ（日記のページ）。ファイルのやり取りは Backup（backup.js）、中身は BackupData（backupData.js）。
// いちばん下のたたんだ欄と、［今日の日記をおえる］のポップアップの声かけを出す。
//   声かけは、しばらく残していないときだけ（日数は settings.js の backupRemindDays）。
//   一度も残していないときは、いちばん古い日記からの日数で決める（書き始めたばかりの日には出さない）
// 文は diaryMenus.js（backup〜・restore〜）。
const DiaryBackupView = (() => {
  const $ = (id) => document.getElementById(id);

  // '2026-12-01' から今日まで何日か
  function daysFrom(date) {
    const [y, m, d] = date.split('-').map(Number);
    return Math.floor((Date.now() - new Date(y, m - 1, d).getTime()) / (24 * 60 * 60 * 1000));
  }

  return {
    // onExport()：ファイルに残す（ポップアップの声かけのボタンから）
    init({ onExport }) {
      $('backupSummary').textContent = DiaryMenus.backupTitle;
      $('backupNote').textContent = DiaryMenus.backupNote;
      $('exportBtn').textContent = DiaryMenus.backupLabel;
      $('restoreLabel').textContent = DiaryMenus.restoreLabel;
      $('diaryBackupNudgeBtn').textContent = DiaryMenus.backupLabel;
      $('diaryBackupNudgeBtn').onclick = () => {
        onExport();
        $('diaryBackupNudgeBtn').hidden = true;
        $('diaryBackupNudgeText').textContent = DiaryMenus.backupDone; // どこに入ったか・どう戻すかを、押したそばに出す
      };
    },

    // いちばん下の欄で残したあと
    exported() {
      $('backupStatus').textContent = DiaryMenus.backupDone;
    },

    // 戻したあと（result：BackupData.load の戻り値。読めないファイルなら null）
    restored(result) {
      $('backupStatus').textContent = result ? DiaryMenus.restoreDone(result.days, result.records) : DiaryMenus.restoreFailed;
    },

    // ポップアップを出す前に、声かけを出すか決める
    //   days：前に残してからの日数（null＝まだ残していない）/ oldestDate：いちばん古い日記の日（なければ undefined）
    prepareNudge(days, oldestDate) {
      const age = days !== null ? days : (oldestDate ? daysFrom(oldestDate) : 0);
      $('diaryBackupNudge').hidden = age < Settings.backupRemindDays;
      $('diaryBackupNudgeBtn').hidden = false;
      $('diaryBackupNudgeText').textContent = DiaryMenus.backupNudge(days);
    },
  };
})();
