// 記録をおわる：試合名を付けて保存する画面と、保存したあとの知らせ。
// 表示だけを持つ。保存（Matches.rename）や、そのあと集計を見せるのは呼び出し側（main.js）。
// 記録そのものは1点ごとに自動で保存されているので、ここで保存するのは試合名だけ。
const FinishView = (() => {
  const $ = (id) => document.getElementById(id);
  const dlg = $('finishDialog');
  const input = $('finishName');
  const done = $('finishDone');
  let onSave = null;

  // 試合名を決めていないときの名前（作った日から）：「12/3 の試合」
  function defaultName(created) {
    const d = created ? new Date(created) : new Date();
    return (d.getMonth() + 1) + '/' + d.getDate() + ' の試合';
  }

  // onSaveFn(name)：［保存しておわる］を押したとき
  function init({ onSave: save }) {
    onSave = save;
    $('finishSaveBtn').onclick = () => {
      const name = input.value.trim() || input.placeholder;
      dlg.close();
      onSave(name);
    };
    $('finishBackBtn').onclick = () => dlg.close();
    // 入力中に「改行（完了）」を押したときも保存する
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('finishSaveBtn').click(); } });
  }

  // info：Matches.currentInfo() / counts：{ total, points, losses }
  function open(info, counts) {
    const fallback = defaultName(info.created);
    input.placeholder = fallback;
    input.value = info.autoName ? fallback : info.name;
    $('finishCount').textContent = 'この試合の記録：' + counts.total + '点（得点 ' + counts.points + '・失点 ' + counts.losses + '）';
    dlg.showModal();
  }

  // 保存したあとの知らせ（集計の上に出す）。次に記録したり動画を替えたりしたら消す
  function showDone(name) {
    done.textContent = '「' + name + '」を保存しました。集計で、いちばん多い失点の傾向を見てみましょう';
    done.hidden = false;
  }
  function hideDone() { done.hidden = true; }

  return { init, open, showDone, hideDone };
})();
