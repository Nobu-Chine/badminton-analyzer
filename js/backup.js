// 記録のファイル書き出し・読み込み（ファイルのやり取りだけ）。中身の扱いは Matches に任せる。
// 最後に書き出した日を覚えておき、しばらく書き出していなければ、すすめられるようにする。
const Backup = (() => {
  const LAST_KEY = 'badminton-last-export'; // 最後に書き出した時刻（ミリ秒）
  let getData = null;

  // 書き出す（ファイルとして保存してもらう）
  function exportNow() {
    const today = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(getData(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'badminton-記録-' + today + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    Store.save(LAST_KEY, Date.now());
  }

  // 最後に書き出してから何日たったか（一度も書き出していなければ null）
  function daysSinceExport() {
    const t = Store.load(LAST_KEY, null);
    return t ? Math.floor((Date.now() - t) / (24 * 60 * 60 * 1000)) : null;
  }

  // getData()：書き出す中身を返す関数 / onLoad(data)：読み込んだ中身を受け取る関数
  function init({ getData: get, onLoad }) {
    getData = get;
    document.getElementById('exportBtn').onclick = exportNow;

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
