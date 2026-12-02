// 動画の上で記録：「ここで記録 ↓」のあと、動画の上でシャトルが落ちた所を1回タップしてもらう。
// 帯（「動画の上で、シャトルが落ちた所をタップ」［やめる］）が出ている間だけの、1回きりの手順。
// 動画を押す操作の意味は、帯が出ていないときは今までどおり「再生・止める」のまま（モードを作らない）。
// ここは、帯の出し入れと「押した画面の位置 → 動画の元のピクセル」の計算だけを持つ。
const VideoTap = (() => {
  const banner = document.getElementById('tapBanner');
  let handler = null; // タップを受け取る関数（帯が出ている間だけ）

  // 押した画面の位置を、動画の元のピクセルに直す。動画は枠の中に縦横比を保って収まっている（左右・上下の黒い帯を除く）
  function toImage(video, e) {
    const r = video.getBoundingClientRect();
    const s = Math.min(r.width / video.videoWidth, r.height / video.videoHeight);
    const ox = r.left + (r.width - video.videoWidth * s) / 2;
    const oy = r.top + (r.height - video.videoHeight * s) / 2;
    const x = (e.clientX - ox) / s;
    const y = (e.clientY - oy) / s;
    return x < 0 || y < 0 || x > video.videoWidth || y > video.videoHeight ? null : [x, y];
  }

  // 動画の元のピクセル → 画面の位置（toImage の逆）。動画が見えていないときは null
  function toScreen(video, [x, y]) {
    const r = video.getBoundingClientRect();
    if (!video.videoWidth || !r.width) return null;
    const s = Math.min(r.width / video.videoWidth, r.height / video.videoHeight);
    return [r.left + (r.width - video.videoWidth * s) / 2 + x * s, r.top + (r.height - video.videoHeight * s) / 2 + y * s];
  }

  // onTap([x, y])：動画の上が押されたとき（動画の元のピクセル）
  function start(onTap) {
    handler = onTap;
    banner.hidden = false;
  }

  function stop() {
    handler = null;
    banner.hidden = true;
  }

  // 動画が押されたとき（player.js から）。帯が出ていれば記録の位置として受け取り、true を返す
  function take(video, e) {
    if (!handler) return false;
    const pt = toImage(video, e);
    if (!pt) return true; // 黒い帯の所は受け取らない（帯は出したまま）
    const fn = handler;
    stop();
    fn(pt);
    return true;
  }

  function init({ onCancel }) {
    document.getElementById('tapCancelBtn').onclick = () => { stop(); onCancel(); };
  }

  return { init, start, stop, take, toScreen, isActive: () => !!handler };
})();
