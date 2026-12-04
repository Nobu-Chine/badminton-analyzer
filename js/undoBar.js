// 「〇〇を削除しました［元に戻す］」の帯。消したあと、決まった秒数だけ出す（Settings.undoSeconds）。
// 確認の画面を出さずに消せるよう、間違えたらここで戻せるようにする。表示だけを持つ。戻す処理は呼び出し側。
const UndoBar = (() => {
  const bar = document.getElementById('undoBar');
  const text = document.getElementById('undoText');
  const btn = document.getElementById('undoBtn');
  let timer = null;

  function hide() {
    clearTimeout(timer);
    timer = null;
    bar.hidden = true;
    btn.onclick = null;
  }

  // message：出す文 / onUndo()：［元に戻す］を押したとき
  function show(message, onUndo) {
    hide();
    text.textContent = message;
    btn.onclick = () => { hide(); onUndo(); };
    bar.hidden = false;
    timer = setTimeout(hide, Settings.undoSeconds * 1000);
  }

  return { show, hide };
})();
