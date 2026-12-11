// 記録をおわる：試合名を付けて保存する画面と、保存したあとの知らせ。
// 表示だけを持つ。保存（Matches.rename）や、そのあと集計を見せるのは呼び出し側（main.js）。
// 記録そのものは1点ごとに自動で保存されているので、ここで保存するのは試合名だけ。
const FinishView = (() => {
  const $ = (id) => document.getElementById(id);
  const dlg = $('finishDialog');
  const input = $('finishName');
  const done = $('finishDone');
  const coverImg = $('finishCoverImg');
  const coverNote = $('finishCoverNote');
  let onSave = null;

  // 一覧の画像を出す（なければ「画像なし」）
  function showCover(thumb) {
    coverImg.hidden = !thumb;
    if (thumb) coverImg.src = thumb;
    $('finishNoCover').hidden = !!thumb;
  }

  // onSave(name)：［保存しておわる］を押したとき
  // onCover()：［今の場面を一覧の画像にする］を押したとき。決めた画像を返す（取れなければ null）
  // 保存したあとのポップアップ：onStats()［集計を見る］/ onResume()［続きを記録する］/ onHome()［ホームにもどる］
  //   onExport()［記録を書き出す］
  function init({ onSave: save, onCover, onStats, onResume, onHome, onExport }) {
    onSave = save;
    const finished = $('finishedDialog');
    $('finishedExportBtn').onclick = () => {
      onExport();
      $('finishedExportNote').textContent = 'ファイルに書き出しました。iPhone では「ファイル」アプリの「ダウンロード」に入ります';
    };
    [['finishedStatsBtn', onStats], ['finishedResumeBtn', onResume], ['finishedHomeBtn', onHome]].forEach(([id, fn]) => {
      $(id).onclick = () => { finished.close(); fn(); };
    });
    // Esc などで閉じたときは［集計を見る］と同じにする（保存したあと、いちばん見たいのは集計なので）
    finished.addEventListener('cancel', (e) => { e.preventDefault(); finished.close(); onStats(); });
    $('finishCoverBtn').onclick = () => {
      const thumb = onCover();
      if (thumb) showCover(thumb);
      coverNote.textContent = thumb ? '一覧の画像にしました' : '画像を取れませんでした。動画を少し再生してから、もう一度押してください';
    };
    $('finishSaveBtn').onclick = () => {
      const name = input.value.trim() || input.placeholder;
      dlg.close();
      onSave(name);
    };
    $('finishBackBtn').onclick = () => dlg.close();
    // 入力中に「改行（完了）」を押したときも保存する
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('finishSaveBtn').click(); } });
  }

  // info：Matches.currentInfo() / counts：{ total, points, losses } / cover：今の一覧の画像（なければ null）
  function open(info, counts, cover) {
    // 自分で名前を付けていなければ、自動の名前（「12/3 の試合」）を初めから入れておく
    input.placeholder = info.name;
    input.value = info.name;
    showCover(cover);
    coverNote.textContent = '動画を止めている場面が画像になります';
    $('finishCount').textContent = 'この試合の記録：' + counts.total + '点（得点 ' + counts.points + '・失点 ' + counts.losses + '）';
    dlg.showModal();
  }

  // 保存したあとのポップアップ：次にすること（集計を見る／続きを記録する／ホームにもどる）を選んでもらう
  //   canResume：動画を選び直さずに続きを記録できるか（できなければ［続きを記録する］は出さない）
  //   daysSinceExport：最後に書き出してからの日数（一度もなければ null）。しばらくたっていたら書き出しをすすめる
  function showFinished(name, total, canResume, daysSinceExport) {
    $('finishedText').textContent = '「' + name + '」を保存しました（記録 ' + total + '点）。次にすることを選んでください';
    $('finishedResumeBtn').hidden = !canResume;
    const remind = daysSinceExport === null || daysSinceExport >= Settings.backupRemindDays;
    $('finishedBackup').hidden = !remind;
    $('finishedExportNote').textContent = '';
    $('finishedBackupText').textContent = '記録はこのスマホのブラウザの中にだけあります。しばらく開かないと消えることがあるので、ときどきファイルに書き出しておくと安心です（' +
      (daysSinceExport === null ? 'まだ書き出していません' : '前に書き出したのは ' + daysSinceExport + '日前') + '）';
    $('finishedDialog').showModal();
  }

  // 保存したあとの知らせ（集計の上に出す）。次に記録したり動画を替えたりしたら消す
  function showDone(name) {
    done.textContent = '「' + name + '」を保存しました。集計で、いちばん多い失点の傾向を見てみましょう（続きを記録するときは、上の［続きを記録する］から）';
    done.hidden = false;
  }
  function hideDone() { done.hidden = true; }

  return { init, open, showFinished, showDone, hideDone };
})();
