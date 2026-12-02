// 「サンプルで試す」：サンプル動画を読み込んで、「動画を選ぶ」と同じ流れに渡すだけ。
// サンプルの中身（動画の場所・記録など）は sampleData.js。記録の入れ方や、読み込み中の見せ方は受け取った関数に任せる。
const Sample = (() => {
  const btn = document.getElementById('sampleBtn');
  let handlers = null;
  let loading = false;

  // 動画を少しずつ読み込み、進み具合（0〜1）を知らせる。大きさが分からないときは null を知らせる
  async function fetchWithProgress(url, onProgress) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const total = Number(res.headers.get('Content-Length')) || 0;
    if (!res.body || !res.body.getReader) { onProgress(null); return res.blob(); }
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress(total ? Math.min(1, got / total) : null);
    }
    return new Blob(chunks, { type: 'video/mp4' });
  }

  // サンプルを読み込む（画面の［サンプルで試す］と、手順の案内の［サンプルで試す］の両方から）
  async function load() {
    if (loading) return;
    loading = true;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '読み込み中…';
    handlers.onStart();
    try {
      const blob = await fetchWithProgress(SampleData.url, handlers.onProgress);
      const file = new File([blob], SampleData.fileName, { type: 'video/mp4', lastModified: SampleData.lastModified });
      // 自分で動画を選んだときと同じ処理を通す
      const input = document.getElementById('fileInput');
      const list = new DataTransfer();
      list.items.add(file);
      input.files = list.files;
      input.dispatchEvent(new Event('change'));
      handlers.onLoaded(); // そのあとは、自分の動画と同じ手順の案内が出る
    } catch (err) {
      handlers.onError();
    } finally {
      loading = false;
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  // onStart()：読み込みを始めたとき / onProgress(0〜1 か null)：進み具合 / onLoaded()：「動画を選ぶ」に渡したあと
  // onError()：読み込めなかったとき
  function init(h) {
    handlers = h;
    btn.onclick = load;
  }

  return { init, load };
})();
