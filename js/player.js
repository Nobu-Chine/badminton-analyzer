// 動画の再生と再生操作（どの動画を流すかは Clips から受け取る）
const Player = (() => {
  const video = document.getElementById('video');
  const playBtn = document.getElementById('playBtn');
  const nowTime = document.getElementById('nowTime');

  // 秒数を「分:秒」に変換
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function hasVideo() {
    return video.hasAttribute('src');
  }

  function togglePlay() {
    if (!hasVideo()) return;
    video.paused ? video.play() : video.pause();
  }

  function skip(sec) {
    if (!hasVideo()) return;
    video.currentTime = Math.max(0, video.currentTime + sec);
  }

  function showTime() {
    nowTime.textContent = formatTime(video.currentTime) + ' / ' + formatTime(video.duration || 0);
  }

  const placeholder = document.getElementById('placeholder');
  const defaultMessage = placeholder.innerHTML;
  const bar = document.getElementById('videoBar');
  const seek = document.getElementById('videoSeek');
  let seeking = false; // バーを指で動かしている間は、再生位置でバーを動かさない

  // 再生位置のバーを、今の位置に合わせる
  function showSeek() {
    seek.max = video.duration || 0;
    if (!seeking) seek.value = video.currentTime;
  }

  // 動画をブラウザ内だけで再生（URL.createObjectURL はファイルをアップロードせずに参照する仕組み）
  function load(file) {
    if (video.src) URL.revokeObjectURL(video.src);
    video.src = URL.createObjectURL(file);
    video.style.display = 'block';
    bar.hidden = false;
    placeholder.style.display = 'none';
    document.getElementById('fileName').textContent = file.name;
  }

  // 動画を外して、案内を出す（message がなければ最初の案内）
  function clear(message) {
    if (video.src) URL.revokeObjectURL(video.src);
    video.removeAttribute('src');
    video.load();
    video.style.display = 'none';
    bar.hidden = true;
    placeholder.innerHTML = message || defaultMessage;
    placeholder.style.display = 'block';
    document.getElementById('fileName').textContent = '';
    showTime();
  }

  // isBlocked：true を返す間はスペースキーを無効にする（入力画面を開いているときなど）
  function init({ isBlocked }) {
    playBtn.onclick = togglePlay;
    // 秒数は settings.js の skipSeconds。ボタンの文字も合わせる
    const sec = Settings.skipSeconds;
    document.getElementById('backBtn').textContent = '◀ ' + sec + '秒';
    document.getElementById('fwdBtn').textContent = sec + '秒 ▶';
    document.getElementById('backBtn').onclick = () => skip(-sec);
    document.getElementById('fwdBtn').onclick = () => skip(sec);

    // ボタンの表示と時間表示を動画の状態に合わせる
    //   最後まで行ったら、押すと最初から流れることが分かるように「↺ 最初から」にする（気づかずにもう一度見てしまわないように）
    const showPlayLabel = () => {
      playBtn.textContent = !video.paused ? '⏸ 停止' : video.ended ? '↺ 最初から' : '▶ 再生';
    };
    ['play', 'pause', 'ended', 'seeked', 'emptied'].forEach((type) => video.addEventListener(type, showPlayLabel));
    video.addEventListener('timeupdate', showTime);
    video.addEventListener('loadedmetadata', showTime);
    // 動画を切り替えると速さが 1倍 に戻るブラウザがあるので、選んだ速さに合わせ直す
    video.addEventListener('loadedmetadata', () => { video.playbackRate = video.defaultPlaybackRate; });

    // 標準の操作の代わり：動画をタップで再生・停止、再生位置のバー（全画面は focusMode.js）
    // 動画を押すと再生・止める。ただし「ここで記録」のあとの帯が出ている間だけは、落ちた所のタップとして受け取る（videoTap.js）
    video.addEventListener('click', (e) => { if (!VideoTap.take(video, e)) togglePlay(); });
    video.addEventListener('timeupdate', showSeek);
    video.addEventListener('loadedmetadata', showSeek);
    seek.addEventListener('input', () => { seeking = true; video.currentTime = Number(seek.value); });
    seek.addEventListener('change', () => { seeking = false; });

    // PC：スペースキーで再生・停止
    document.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || isBlocked()) return;
      e.preventDefault();
      togglePlay();
    });
  }

  return {
    init,
    load,
    clear,
    formatTime,
    hasVideo,
    isPaused: () => video.paused,
    isEnded: () => video.ended,
    pause: () => video.pause(),
    play: () => video.play(),
    // 再生位置が変わったとき（再生中・移動したとき・動画を切り替えたとき）に呼ぶ関数を登録する
    onTimeChange(callback) {
      ['timeupdate', 'seeked', 'loadedmetadata'].forEach((type) => video.addEventListener(type, callback));
    },
    // 動画が画面の上に来るまでスクロールする（スマホで一覧や集計から再生したとき、動画が見えるように）
    //   なめらかに動かす指定は、環境によって動かないことがあったので、すぐ移動する
    reveal: () => video.scrollIntoView({ block: 'start' }),
    // 動画の上の端が画面に見えているか（見えていなければ、再生したときに動画まで戻る）
    isInView() {
      const r = video.getBoundingClientRect();
      return r.top >= 0 && r.top < window.innerHeight * 0.5;
    },
    currentTime: () => video.currentTime,
    sourceUrl: () => (hasVideo() ? video.src : null), // 今の動画のURL（別の場所で同じ動画を読むため）
    duration: () => video.duration || 0,
    // 指定の時間へ移動する（動画の長さの範囲におさめる）。動画を切り替えた直後は、長さが読めてから移動する
    seekTo(time) {
      if (!hasVideo()) return;
      const go = () => { video.currentTime = Math.min(Math.max(0, time), video.duration || 0); };
      if (video.readyState >= 1) go();
      else video.addEventListener('loadedmetadata', go, { once: true });
    },
    // 再生の速さ。動画を切り替えても同じ速さのままにする（defaultPlaybackRate）
    setRate(rate) {
      video.defaultPlaybackRate = rate;
      video.playbackRate = rate;
    },
    seekAndPlay(time) {
      const go = () => {
        video.currentTime = Math.max(0, time);
        video.play();
      };
      // 動画を切り替えた直後は、長さなどの情報が読めてから移動する
      if (video.readyState >= 1) go();
      else video.addEventListener('loadedmetadata', go, { once: true });
    },
  };
})();
