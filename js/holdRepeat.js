// ボタンを押し続けている間、同じ操作をくり返す（1コマ送りなど）。
// 押した瞬間に1回、少し待ってから一定の間隔でくり返し、指を離したら止まる。待ち時間と間隔は settings.js。
const HoldRepeat = (() => {
  function attach(button, action) {
    let delayTimer = null;
    let repeatTimer = null;

    function stop() {
      clearTimeout(delayTimer);
      clearInterval(repeatTimer);
      delayTimer = repeatTimer = null;
    }

    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return; // 左クリック・指だけ
      e.preventDefault();         // 長押しで文字の選択やメニューが出ないように
      stop();
      action();
      delayTimer = setTimeout(() => {
        repeatTimer = setInterval(action, Settings.holdRepeatIntervalMs);
      }, Settings.holdRepeatDelayMs);
    });
    // 指を離した・ボタンの外に出た・スクロールに変わった、のどれでも止める
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) => button.addEventListener(type, stop));
    window.addEventListener('blur', stop);
    button.addEventListener('contextmenu', (e) => e.preventDefault());
    // キーボード（Enter・スペース）で押したときは1回だけ（指やマウスは pointerdown で済んでいる）
    button.addEventListener('click', (e) => { if (e.detail === 0) action(); });
  }

  return { attach };
})();
