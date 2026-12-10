// 画面が自動で消えないようにする（YouTube に上げている間など）。対応していないブラウザでは何もしない。
// iPhone の Safari は、画面が消えたりほかのアプリに切り替えたりすると、送るのが止まるため。
const ScreenAwake = (() => {
  let wanted = false;
  let lock = null;

  async function grab() {
    if (!wanted || lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch (e) {
      lock = null; // 電池の節約モードなどで断られたときは、そのまま続ける
    }
  }

  // ほかのアプリから戻ってくると外れているので、取り直す
  document.addEventListener('visibilitychange', grab);

  return {
    hold() { wanted = true; grab(); },
    release() {
      wanted = false;
      if (lock) { lock.release(); lock = null; }
    },
  };
})();
