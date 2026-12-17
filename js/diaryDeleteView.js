// ［この日の日記を消す］の表示だけを持つ（日記の入力欄のいちばん下。［今日の日記をおえる］から線で分けて離し、赤い枠のボタンで置く）。
// 書きかけてやめたいとき、書いたものを消して「書かなかったこと」にするためのもの。確認の画面は出さない
// （消したあとは［元に戻す］の帯と、ページの一番下の「最近削除した日記」から戻せる）。消す処理は呼び出し側（diaryMain.js）。
// 文は diaryMenus.js（deleteLabel）。
const DiaryDeleteView = (() => {
  const btn = document.getElementById('diaryDeleteBtn');

  return {
    // onDelete()：押したとき
    init({ onDelete }) {
      btn.textContent = DiaryMenus.deleteLabel;
      btn.onclick = onDelete;
    },
    // 書いている日の日記が保存されているときだけ出す（まだ何も書いていなければ消すものがない）
    show(has) {
      btn.hidden = !has;
    },
  };
})();
