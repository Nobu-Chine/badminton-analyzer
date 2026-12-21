// 前に記録した試合の一覧（ホームだけに出す）。押すとその試合に切り替わり、動画がなくても集計と記録一覧が見られる。
// 表示だけを持つ。試合の切り替えは呼び出し側（main.js）。
// 続きの記録（どの動画を選べばいいか）は、試合を開いたときに集計の下に出す（resumeView.js。12/21 にここから移した）
const PastMatches = (() => {
  const box = document.getElementById('pastMatches');
  let handlers = null;

  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // 写真アプリの一覧と同じ「0:27」の書き方にする（見比べて探しやすいように）
  function formatDuration(sec) {
    if (!sec) return '';
    const total = Math.round(sec);
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  function formatDate(t) {
    if (!t) return '';
    const d = new Date(t);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  // 動画の小さな画像（なければ「画像なし」の灰色の箱）
  function thumbOf(video) {
    const wrap = el('span', 'pm-thumb');
    if (video && video.thumb) {
      const img = el('img');
      img.src = video.thumb;
      img.alt = '';
      wrap.appendChild(img);
    } else {
      wrap.appendChild(el('span', 'pm-nothumb', '画像なし'));
    }
    return wrap;
  }

  // onOpen(id)：一覧の試合を押したとき
  // onRename(id, name)：［名前を変える］を押したとき / onDelete(id, name)：［削除］を押したとき
  function init(h) {
    handlers = h;
  }

  // history：Matches.history() / currentId：今の試合 / hasVideo：動画を再生できる状態か
  function render({ history, currentId, hasVideo }) {
    box.innerHTML = '';
    const shown = history.filter((m) => m.count > 0 || m.videos.length > 0);
    box.hidden = hasVideo || !!currentId || shown.length === 0; // 試合を開いているときは出さない（集計を上に出すため）
    if (box.hidden) return;

    // 前に記録した試合。ここがホームだと分かるようにする
    box.appendChild(el('div', 'pm-home', '🏠 ホーム'));
    box.appendChild(el('div', 'pm-title', '前に記録した試合'));
    const list = el('ul', 'pm-list');
    shown.forEach((m) => {
      const li = el('li', 'pm-item');
      const btn = el('button', 'pm-match');
      btn.type = 'button';
      // 自分で選んだ画像 → 画像がある動画 の順に使う
      btn.appendChild(thumbOf(m.cover ? { thumb: m.cover } : m.videos.find((v) => v.thumb) || m.videos[0]));
      const text = el('span', 'pm-text');
      text.appendChild(el('span', 'pm-name', m.name));
      text.appendChild(el('span', 'pm-meta', [formatDate(m.created), '記録' + m.count + '点'].filter(Boolean).join('・')));
      btn.appendChild(text);
      btn.appendChild(el('span', 'pm-state', '開く ▶'));
      btn.onclick = () => handlers.onOpen(m.id);
      li.appendChild(btn);
      // 名前は動画を開かなくても変えられる。［削除］は押し間違えないよう、［名前を変える］の下に離して置く
      const side = el('div', 'pm-side');
      const rename = el('button', 'pm-rename', '名前を変える');
      rename.type = 'button';
      rename.onclick = () => handlers.onRename(m.id, m.name);
      side.appendChild(rename);
      const del = el('button', 'del-btn pm-del', '削除');
      del.type = 'button';
      del.setAttribute('aria-label', '「' + m.name + '」を削除');
      del.onclick = () => handlers.onDelete(m.id, m.name);
      side.appendChild(del);
      li.appendChild(side);
      list.appendChild(li);
    });
    box.appendChild(list);
    // 12/21：「『画像なし』の試合は、動画を開いて少し再生すると画像が付きます」は消した（文を減らす。使ってみた感想から）
  }

  function reveal() { box.scrollIntoView({ block: 'start' }); }

  // thumbOf・formatDuration は、続きの記録の欄（resumeView.js）でも使う
  return { init, render, reveal, thumbOf, formatDuration };
})();
