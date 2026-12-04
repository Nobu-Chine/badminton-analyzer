// しばらくほかのアプリを使ってから戻ってきたとき、起動したときと同じ状態からやり直す。
// スマホのブラウザは、タブを閉じずに前の画面（動画を開いたまま）をそのまま戻すことがあり、
// 「アプリを開いたのに前の試合と動画が選ばれている」ように見えるため。
// 記録は1点ごとに保存ずみなので、ページを読み込み直しても記録は消えない。
const ResumeReset = (() => {
  let hiddenAt = null;

  // minutes：これより長く離れていたらやり直す
  // canReset()：今やり直してよいか（入力途中の記録があるときなどは false）
  // onReset()：やり直す
  function init({ minutes, canReset, onReset }) {
    const away = () => { hiddenAt = Date.now(); };
    const back = () => {
      if (hiddenAt === null) return;
      const long = Date.now() - hiddenAt > minutes * 60 * 1000;
      hiddenAt = null;
      if (long && canReset()) onReset();
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? away() : back()));
    // 戻る・進むで前のページがそのまま出たとき（ブラウザが画面を取っておいた場合）
    window.addEventListener('pagehide', away);
    window.addEventListener('pageshow', (e) => { if (e.persisted) back(); });
  }

  return { init };
})();
