// 記録のファイル書き出し・読み込み（ファイルのやり取りだけ）。中身の扱いは BackupData（backupData.js）に任せる。
// 分析のページ（試合の記録だけ）と日記のページ（試合の記録＋練習日記）の両方で使う。
// 最後に書き出した日を覚えておき、しばらく書き出していなければ、すすめられるようにする。
const Backup = (() => {
  const LAST_KEY = 'badminton-last-export'; // 最後に書き出した時刻（ミリ秒）
  let getData = null;
  let fileName = '記録';

  // 書き出す（ファイルとして保存してもらう）
  function exportNow() {
    const today = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(getData(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'badminton-' + fileName + '-' + today + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    Store.save(LAST_KEY, Date.now());
  }

  // 最後に書き出してから何日たったか（一度も書き出していなければ null）
  function daysSinceExport() {
    const t = Store.load(LAST_KEY, null);
    return t ? Math.floor((Date.now() - t) / (24 * 60 * 60 * 1000)) : null;
  }

  // getData()：書き出す中身を返す関数 / onLoad(data)：読み込んだ中身を受け取る関数 / name：ファイル名に入れる言葉（「記録」「記録と日記」）
  // onExported()：書き出したあとに呼ぶ（なくてもいい。そばに「書き出しました」を出すときに使う）
  function init({ getData: get, onLoad, name, onExported }) {
    getData = get;
    if (name) fileName = name;
    document.getElementById('exportBtn').onclick = () => {
      exportNow();
      if (onExported) onExported();
    };

    const input = document.getElementById('importInput');
    input.addEventListener('change', async () => {
      const file = input.files[0];
      input.value = ''; // 同じファイルをもう一度選べるように
      if (!file) return;
      let data = null;
      try { data = JSON.parse(await file.text()); } catch (e) { data = null; }
      onLoad(data);
    });
  }

  return { init, exportNow, daysSinceExport };
})();
