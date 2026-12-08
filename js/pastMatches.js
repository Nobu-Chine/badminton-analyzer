// 前の試合を開く：動画をまだ選んでいないときに、
//   ①今の試合の続きを記録するには、どの動画を選べばいいか（小さな画像と長さで見せる。ファイル名は使う人に分からないので出さない）
//   ②前に記録した試合の一覧（押すとその試合に切り替わり、動画がなくても集計と記録一覧が見られる）
// を出す。表示だけを持つ。試合の切り替えや、動画を選ぶ画面を開くのは呼び出し側（main.js）。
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

  // onOpen(id)：一覧の試合を押したとき / onChoose()：［動画を選ぶ］を押したとき / onStats()：［集計を見る］を押したとき
  // onRename(id, name)：［名前を変える］を押したとき / onDelete(id, name)：［削除］を押したとき
  // onResume()：［続きを記録する］を押したとき（記録をおわって閉じた動画をまた開く）
  function init(h) {
    handlers = h;
  }

  // history：Matches.history() / currentId：今の試合 / hasVideo：動画を再生できる状態か
  // canResume：今の試合の動画を選び直さずに開けるか（記録をおわって閉じただけのとき）
  function render({ history, currentId, hasVideo, canResume }) {
    box.innerHTML = '';
    const shown = history.filter((m) => m.count > 0 || m.videos.length > 0);
    box.hidden = hasVideo || shown.length === 0;
    if (box.hidden) return;

    // ①今の試合の続き：選ぶ動画を見せる
    const cur = shown.find((m) => m.id === currentId);
    // 記録をおわって動画を閉じただけなら、選び直さずに［続きを記録する］で開ける
    if (cur && canResume) {
      const need = el('div', 'pm-need');
      need.appendChild(el('div', 'pm-title', '「' + cur.name + '」の記録をおわりました'));
      need.appendChild(el('p', 'pm-note', 'そのまま記録を足さないよう、動画を閉じました'));
      const actions = el('div', 'pm-actions');
      const resume = el('button', 'pm-main', '続きを記録する（動画を開く）');
      resume.type = 'button';
      resume.onclick = () => handlers.onResume();
      actions.appendChild(resume);
      need.appendChild(actions);
      box.appendChild(need);
    } else if (cur && cur.videos.length > 0) {
      const need = el('div', 'pm-need');
      need.appendChild(el('div', 'pm-title', '「' + cur.name + '」の続きを記録する'));
      need.appendChild(el('p', 'pm-note', cur.videos.length > 1
        ? 'この' + cur.videos.length + '本の動画を選んでください（まとめて選べます）'
        : 'この動画を選んでください'));
      const row = el('div', 'pm-videos');
      cur.videos.forEach((v) => {
        const item = el('div', 'pm-video');
        item.appendChild(thumbOf(v));
        if (v.duration) item.appendChild(el('span', 'pm-dur', '長さ ' + formatDuration(v.duration)));
        row.appendChild(item);
      });
      need.appendChild(row);
      need.appendChild(el('p', 'pm-hint', '写真アプリで、同じ見た目・同じ長さの動画を探してください'));
      const actions = el('div', 'pm-actions');
      const choose = el('button', 'pm-main', '動画を選ぶ');
      choose.type = 'button';
      choose.onclick = () => handlers.onChoose();
      actions.appendChild(choose);
      if (cur.count > 0) {
        const stats = el('button', 'pm-sub', '集計を見る（動画なしで見られます）');
        stats.type = 'button';
        stats.onclick = () => handlers.onStats();
        actions.appendChild(stats);
      }
      need.appendChild(actions);
      box.appendChild(need);
    }

    // ②前に記録した試合。どの試合も開いていないとき（ホーム）は、ここがホームだと分かるようにする
    if (!currentId) box.appendChild(el('div', 'pm-home', '🏠 ホーム'));
    box.appendChild(el('div', 'pm-title', '前に記録した試合'));
    const list = el('ul', 'pm-list');
    shown.forEach((m) => {
      const li = el('li', 'pm-item');
      const btn = el('button', 'pm-match' + (m.id === currentId ? ' current' : ''));
      btn.type = 'button';
      // 自分で選んだ画像 → 画像がある動画 の順に使う
      btn.appendChild(thumbOf(m.cover ? { thumb: m.cover } : m.videos.find((v) => v.thumb) || m.videos[0]));
      const text = el('span', 'pm-text');
      text.appendChild(el('span', 'pm-name', m.name));
      text.appendChild(el('span', 'pm-meta', [formatDate(m.created), '記録' + m.count + '点'].filter(Boolean).join('・')));
      btn.appendChild(text);
      btn.appendChild(el('span', 'pm-state', m.id === currentId ? '表示中' : '開く ▶'));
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
    // 画像のない試合があれば、付け方を一言
    if (shown.some((m) => !m.cover && !m.videos.some((v) => v.thumb))) {
      box.appendChild(el('p', 'pm-hint', '「画像なし」の試合は、その試合の動画を開いて少し再生すると画像が付きます'));
    }
  }

  function reveal() { box.scrollIntoView({ block: 'start' }); }

  return { init, render, reveal };
})();
