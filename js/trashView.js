// 最近削除した項目の表示だけ（ホームの一番下）。［元に戻す］［完全に削除］の処理は呼び出し側（main.js）。
// 完全に削除は取り消せないので、押すと［本当に消す（元に戻せません）］に変わり、もう一度押したときだけ消す
// （「OK／キャンセル」の確認画面は使わない）。しばらく押さなければ元の［完全に削除］に戻る。
const TrashView = (() => {
  const box = document.getElementById('trash');
  const summary = document.getElementById('trashSummary');
  const list = document.getElementById('trashItems');
  const status = document.getElementById('trashStatus');
  const ARM_MS = 4000; // ［本当に消す］のまま待つ時間
  let handlers = null;
  let statusTimer = null;
  const errors = new Map(); // id → 戻せなかった理由（次に描き直すまで出しておく）

  // 戻せなかった理由（Matches の restore〜 が返す reason）→ 次にすること
  const REASONS = {
    noMatch: 'この試合が削除されています。先に、この一覧で試合（または、その試合の動画）を元に戻してください',
    noVideo: 'この記録の動画が削除されています。先に、この一覧でその動画を元に戻してください',
    diaryExists: 'この日の日記をもう一度書いています。戻すなら、先にその日の日記を消してください',
  };

  // onRestore(id)：［元に戻す］ / onPurge(id)：［本当に消す］を押したとき
  function init(h) {
    handlers = h;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function date(t) {
    const d = new Date(t);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  // items：Trash.list() / visible：出してよいか（ホームのときだけ） / daysLeft(item)：あと何日で消えるか
  function render(items, { visible, daysLeft }) {
    box.hidden = !visible || items.length === 0;
    summary.textContent = '🗑 最近削除した項目（' + items.length + '件）';
    list.innerHTML = '';
    items.forEach((item) => {
      const li = el('li', 'trash-item');
      const text = el('div', 'trash-text');
      text.appendChild(el('span', 'trash-label', item.label));
      const meta = (item.matchName ? '「' + item.matchName + '」・' : '') +
        date(item.removedAt) + ' に削除・あと' + daysLeft(item) + '日で消えます';
      text.appendChild(el('span', 'trash-meta', meta));
      if (errors.has(item.id)) text.appendChild(el('span', 'trash-error', REASONS[errors.get(item.id)] || '元に戻せませんでした'));
      li.appendChild(text);

      const actions = el('div', 'trash-actions');
      const restore = el('button', 'trash-restore', '元に戻す');
      restore.type = 'button';
      restore.onclick = () => { errors.delete(item.id); handlers.onRestore(item.id); };
      actions.appendChild(restore);
      // 危ない操作は離して、小さく置く。1回目で［本当に消す］に変わる
      const purge = el('button', 'trash-purge', '完全に削除');
      purge.type = 'button';
      let armTimer = null;
      purge.onclick = () => {
        if (!purge.classList.contains('armed')) {
          purge.classList.add('armed');
          purge.textContent = '本当に消す（元に戻せません）';
          armTimer = setTimeout(() => { purge.classList.remove('armed'); purge.textContent = '完全に削除'; }, ARM_MS);
          return;
        }
        clearTimeout(armTimer);
        errors.delete(item.id);
        handlers.onPurge(item.id);
      };
      actions.appendChild(purge);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  // 戻せなかったとき：その項目のすぐ下に、理由と次にすることを出す（描き直しは呼び出し側）
  function setError(id, reason) {
    errors.set(id, reason);
  }

  // 「〇〇を元に戻しました」などを、一覧の上にしばらく出す
  function showStatus(message) {
    clearTimeout(statusTimer);
    status.textContent = message;
    status.hidden = false;
    statusTimer = setTimeout(() => { status.hidden = true; }, Settings.undoSeconds * 1000);
  }

  return { init, render, setError, showStatus };
})();
