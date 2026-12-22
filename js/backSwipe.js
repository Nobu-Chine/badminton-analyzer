// iPhone で画面の左端からなぞって戻る（ブラウザの「戻る」）と、試合を開いているときは試合の一覧に戻るようにするだけの部品（12/22）。
//   分析のページは、試合を開いてもページは同じまま中身だけ切り替わるので、何もしないと「戻る」で前のページ（トップなど）まで戻ってしまう。
//   そこで試合を開いたら「1つ進んだ」とブラウザに知らせ（history.pushState）、戻ったら左上の［← 試合の一覧］と同じことをする。
//   試合を開いているか・一覧に戻る処理は、呼び出し側（main.js）が持つ。
const BackSwipe = (() => {
  const MARK = 'matchOpen'; // 試合を開いたときに足した履歴の印
  let isOpen = () => false;
  let onBack = () => true;
  let leaving = false; // 足した履歴を消している途中（history.back は少しあとで終わるので、2回消さないように）
  const marked = () => !!(history.state && history.state[MARK]);

  // isOpen()：試合を開いているか / back()：一覧に戻る。戻らなかったとき（入力途中で「やめない」を選んだなど）は false を返す
  function init(h) {
    isOpen = h.isOpen;
    onBack = h.back;
    window.addEventListener('popstate', () => {
      leaving = false;
      if (!isOpen() || marked()) return; // 一覧にいるときの「戻る」は、ふつうに前のページへ
      if (!onBack()) history.pushState({ [MARK]: true }, ''); // 戻らなかったら、印を付け直して試合のまま
    });
  }

  // 試合を開いた・閉じたあとに呼ぶ。履歴の印を、今の状態にそろえる
  //   ボタンで一覧に戻ったときは、足した履歴を1つ消す（次の「戻る」で、もう一度一覧に戻るだけにならないように）
  function sync() {
    if (isOpen() && !marked()) history.pushState({ [MARK]: true }, '');
    else if (!isOpen() && marked() && !leaving) { leaving = true; history.back(); }
  }

  return { init, sync };
})();
