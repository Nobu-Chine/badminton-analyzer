// ［書くのをやめる］の表示だけを持つ（日記の入力欄のいちばん下。［今日の日記をおえる］から線で分けて離し、赤い枠のボタンで置く）。
// 書きかけてやめたいとき、書いたものを消して「書かなかったこと」にする。確認の画面は出さない。
// 消したあとは空欄だけが残って何を押せばいいか分からなくなるので、［入口にもどる］［元に戻して続きを書く］の画面を出す（使ってみた感想から）。
// 何も書いていなければ、消すものはないので、そのまま入口へもどる。消す・戻す処理は呼び出し側（diaryMain.js）。文は diaryMenus.js（delete〜・quit〜）。
const DiaryDeleteView = (() => {
  const $ = (id) => document.getElementById(id);
  const home = () => { location.href = 'index.html' + location.search; }; // ?test を引き継ぐ
  let undo = null;

  return {
    // onDelete()：書いたものを消す。戻り値：{ dateLabel, undo() } / 消すものがなければ null
    init({ onDelete }) {
      $('diaryDeleteBtn').textContent = DiaryMenus.deleteLabel;
      $('diaryDeleteNote').textContent = DiaryMenus.deleteNote;
      $('diaryQuitNote').textContent = DiaryMenus.quitNote;
      $('diaryQuitHomeBtn').textContent = DiaryMenus.quitHome;
      $('diaryQuitUndoBtn').textContent = DiaryMenus.quitUndo;
      $('diaryDeleteBtn').onclick = () => {
        const done = onDelete();
        if (!done) { home(); return; }
        undo = done.undo;
        $('diaryQuitTitle').textContent = DiaryMenus.quitTitle(done.dateLabel);
        $('diaryQuit').showModal();
      };
      $('diaryQuitHomeBtn').onclick = home;
      $('diaryQuitUndoBtn').onclick = () => {
        $('diaryQuit').close();
        if (undo) undo();
        undo = null;
      };
    },
    // 書いている日の日記があるか：あれば「書いたものは消える」の一行を出す
    show(has) {
      $('diaryDeleteNote').hidden = !has;
    },
  };
})();
