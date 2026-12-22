// 今日はおわる：日記をおえたポップアップのいちばん下の［🏁 今日はおわる］と、そのあとのおわりの画面の表示だけ（12/22）。
// 日記をおえたあとは「知らせる → 通知 → 今日はおわる」の順に並べ、最後にここで「今日はおわり」とはっきり見せる。
//   前は［入口にもどる］しかなく、いつ終わったのか分かりにくかった（使ってみた感想から）
//   おわりの画面には、次に通知が鳴る日時（予約していれば）と「スマホを閉じていい」を出す。することはもうない、と分かるように
// 文は diaryMenus.js（end〜）。
const DiaryEndView = (() => {
  const $ = (id) => document.getElementById(id);

  // 12/23（水）19:00
  function label(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return (d.getMonth() + 1) + '/' + d.getDate() + '（' + DiaryMenus.reminderDayNames[d.getDay()] + '）' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  return {
    // getNextReminder()：次に通知が鳴る日時（予約していなければ null）
    init({ getNextReminder }) {
      $('diaryEndBtn').textContent = DiaryMenus.endLabel;
      $('diaryEndTitle').textContent = DiaryMenus.endTitle;
      $('diaryEndThanks').textContent = DiaryMenus.endThanks;
      $('diaryEndClose').textContent = DiaryMenus.endClose;
      $('diaryEndHomeBtn').textContent = DiaryMenus.endHome;
      $('diaryEndBackBtn').textContent = DiaryMenus.endBack;

      $('diaryEndBtn').onclick = () => {
        const next = getNextReminder();
        $('diaryEndNext').hidden = !next;
        if (next) $('diaryEndNext').textContent = DiaryMenus.endNext(label(next));
        $('diaryFinish').close();
        $('diaryEnd').showModal();
      };
      $('diaryEndHomeBtn').onclick = () => { location.href = 'index.html' + location.search; };
      $('diaryEndBackBtn').onclick = () => $('diaryEnd').close();
    },
  };
})();
