// ［この日の日記を消す］の表示だけを持つ（日記の入力欄のいちばん下。［今日の日記をおえる］から線で分けて離し、赤い枠のボタンで置く）。
// 書きかけてやめたいとき、書いたものを消して「書かなかったこと」にするためのもの。確認の画面は出さない
// （消したあとは［元に戻す］の帯と、ページの一番下の「最近削除した日記」から戻せる）。消す処理は呼び出し側（diaryMain.js）。
// 文は diaryMenus.js（deleteLabel）。
const DiaryDeleteView = (() => {
  const btn = document.getElementById('diaryDeleteBtn');
  const note = document.getElementById('diaryDeleteNote');

  return {
    // onDelete()：押したとき
    init({ onDelete }) {
      btn.textContent = DiaryMenus.deleteLabel;
      note.textContent = DiaryMenus.deleteEmpty;
      btn.onclick = onDelete;
    },
    // ボタンはいつも出す（隠すと、どこにあるか分からないため。使ってみた感想から）。
    // まだ何も書いていない日は、押せない形にして、その下に理由を1行出す
    show(has) {
      btn.disabled = !has;
      note.hidden = has;
    },
  };
})();
