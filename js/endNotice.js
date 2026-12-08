// 動画の最後まで来たときの知らせ。「動画の最後まで来ました」と、次にすること（次の動画へ／記録をおわる）を1つ出す。
// 最後で止まったことに気づかず、▶ を押してまた最初から見てしまわないようにする。
// 全画面でも見えるよう、画面の上に固定して出す。表示だけを持つ。次の動画へ進む・記録をおわるのは呼び出し側（main.js）。
const EndNotice = (() => {
  const box = document.getElementById('endNotice');
  const text = document.getElementById('endNoticeText');
  const sub = document.getElementById('endNoticeSub');
  const mainBtn = document.getElementById('endNoticeMain');
  let handlers = null;
  let action = null;

  // onNext()：［次の動画へ ▶］ / onFinish()：［記録をおわる］
  function init(h) {
    handlers = h;
    mainBtn.onclick = () => { const a = action; hide(); if (a === 'next') handlers.onNext(); else handlers.onFinish(); };
    document.getElementById('endNoticeClose').onclick = hide;
  }

  // hasNext：この試合に次の動画があるか / count：この試合の記録の数
  function show({ hasNext, count }) {
    text.textContent = hasNext ? 'この動画の最後まで来ました' : '動画の最後まで来ました';
    sub.textContent = count > 0 ? 'この試合の記録：' + count + '点' : 'この試合の記録はまだありません';
    // 次にすることは1つだけ出す：次の動画があればそちら、なければ記録をおわる（記録があるときだけ）
    action = hasNext ? 'next' : count > 0 ? 'finish' : null;
    mainBtn.hidden = !action;
    mainBtn.textContent = action === 'next' ? '次の動画へ ▶' : '記録をおわる（試合名を付けて保存）';
    box.hidden = false;
  }

  function hide() {
    box.hidden = true;
    action = null;
  }

  return { init, show, hide, isOpen: () => !box.hidden };
})();
