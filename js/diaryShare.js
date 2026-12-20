// 書いたことを知らせる：送る文（そのまま見せる）と［書いたことを知らせる］のボタン、送ったかどうかの一行の表示、スマホの共有の画面を開く処理だけを持つ。
// 送るのは「今日の日記を書いた」ことと PDCA の周の数・印・今週書いた回数だけ（印と回数は 12/20。diaryLevel.js）。日記の中身（3つ・考え・目標）は送らない（練習日記は保護者・コーチにも見せないため）。
// 誰に送るか・送るかどうかは選手がその場で決める（LINE・メッセージ・メールなど。アプリは相手を覚えない。サーバーもいらない）。
// スマホの共有の画面が開けないとき（PC など）は、送る文をコピーして、自分で貼って送ってもらう。
// 文は diaryMenus.js（share〜）。
const DiaryShare = (() => {
  const $ = (id) => document.getElementById(id);
  let info = { laps: 0, mark: '', week: 0 }; // 送る周の数・印・今週書いた回数

  function status(text) {
    $('diaryShareStatus').textContent = text;
  }

  async function share() {
    const text = DiaryMenus.shareText(info.laps, info.mark, info.week);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        status(DiaryMenus.shareDone);
      } catch (e) {
        // 共有の画面で［キャンセル］したとき（AbortError）は、何も出さない
        if (e && e.name !== 'AbortError') status(DiaryMenus.shareFailed);
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      status(DiaryMenus.shareCopied);
    } catch (e) {
      status(DiaryMenus.shareFailed);
    }
  }

  return {
    init() {
      $('diaryShareBtn').textContent = DiaryMenus.shareLabel;
      $('diaryShareNote').textContent = DiaryMenus.shareNote;
      $('diaryShareBtn').onclick = share;
    },
    // おえたときのポップアップを開くたびに：送る周の数・印・今週の回数を覚え、前の一行を消す
    prepare(data) {
      info = data;
      $('diaryShareText').textContent = DiaryMenus.shareText(info.laps, info.mark, info.week);
      status('');
    },
  };
})();
