// 細かく確認するための再生操作：速さの切り替え、今の位置の前後だけを動かすバー（今は隠している）、1コマ送り。
// 数字（速さの選択肢・バーの幅・1コマの秒数）は settings.js、動画への命令は Player に任せる。
const PlaybackTools = (() => {
  const rateRow = document.getElementById('rateRow');
  const fine = document.getElementById('fineSeek');
  const note = document.getElementById('fineNote');
  const range = Settings.fineSeekSeconds;
  let center = 0;        // 細かいバーの真ん中にあたる動画の時間
  let dragging = false;  // 細かいバーを動かしている間

  // 秒を「分:秒.2桁」で（1コマは約0.03秒なので、1/100秒まで出して進んだことが分かるように）
  function preciseTime(sec) {
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(2).padStart(5, '0');
    return m + ':' + s;
  }

  // バーを動かしている間・1コマ送りのあとだけ、今の時間を出す（ふだんは何も出さない）
  function showTime(time, offset) {
    note.textContent = preciseTime(time) +
      (offset === undefined ? '' : '（' + (offset >= 0 ? '+' : '') + offset.toFixed(2) + '秒）');
  }

  function renderRates(current) {
    rateRow.querySelectorAll('button').forEach((b) => b.remove());
    Settings.playbackRates.forEach((rate) => {
      const btn = document.createElement('button');
      btn.textContent = rate + '倍';
      if (rate === current) btn.className = 'selected';
      btn.onclick = () => { Player.setRate(rate); renderRates(rate); };
      rateRow.appendChild(btn);
    });
  }

  // 1コマ進む・戻る（止めてから動かす）
  function step(direction) {
    if (!Player.hasVideo()) return;
    Player.pause();
    const target = Math.max(0, Player.currentTime() + direction * Settings.frameSeconds);
    Player.seekTo(target);
    showTime(target);
  }

  function init() {
    renderRates(Settings.playbackRates[0]);

    // 列の真ん中には、細かいバーか動画全体のバーのどちらか1本だけを出す（settings.js の showFineSeek）
    fine.hidden = !Settings.showFineSeek;
    document.getElementById('videoSeek').hidden = Settings.showFineSeek;

    fine.min = -range;
    fine.max = range;
    fine.step = Settings.frameSeconds;
    fine.value = 0;
    // 動かしている間：真ん中の時間を基準に、前後だけを動かす
    fine.addEventListener('input', () => {
      if (!Player.hasVideo()) { fine.value = 0; return; }
      if (!dragging) { dragging = true; Player.pause(); }
      Player.seekTo(center + Number(fine.value));
      showTime(center + Number(fine.value), Number(fine.value));
    });
    // 指を離したら、そこを新しい真ん中にしてバーを中央に戻す（続けて細かく動かせる）
    fine.addEventListener('change', () => {
      dragging = false;
      center = Player.currentTime();
      fine.value = 0;
      showTime(center);
    });
    // 再生や他の操作で位置が変わったら、真ん中をそこに合わせる
    // 再生が始まったら時間の表示は消す
    Player.onTimeChange(() => {
      if (dragging) return;
      center = Player.currentTime();
      if (!Player.isPaused()) note.textContent = '';
    });

    // 押し続けると1コマずつ続けて動く（holdRepeat.js）
    HoldRepeat.attach(document.getElementById('framePrevBtn'), () => step(-1));
    HoldRepeat.attach(document.getElementById('frameNextBtn'), () => step(1));
  }

  return { init };
})();
