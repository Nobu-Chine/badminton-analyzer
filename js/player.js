// 動画の再生と再生操作（どの動画を流すかは Clips から受け取る）
// ファイルの動画は <video> で、YouTube の動画は YtMedia（ytMedia.js。<video> と同じ形で扱える）で流す（YouTube は試作 12/20）
const Player = (() => {
  const video = document.getElementById('video');
  let yt = false; // YouTube の動画を開いているか
  const m = () => (yt ? YtMedia : video); // 今流している動画
  // 合図は両方に付けておく（どちらを開いても同じように動くように）
  const on = (type, fn, opt) => { video.addEventListener(type, fn, opt); YtMedia.addEventListener(type, fn, opt); };
  const playBtn = document.getElementById('playBtn');
  const nowTime = document.getElementById('nowTime');

  // 秒数を「分:秒」に変換
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function hasVideo() {
    return yt || video.hasAttribute('src');
  }

  function togglePlay() {
    if (!hasVideo()) return;
    m().paused ? m().play() : m().pause();
  }

  function skip(sec) {
    if (!hasVideo()) return;
    m().currentTime = Math.max(0, m().currentTime + sec);
  }

  function showTime() {
    nowTime.textContent = formatTime(m().currentTime) + ' / ' + formatTime(m().duration || 0);
  }

  const placeholder = document.getElementById('placeholder');
  const defaultMessage = placeholder.innerHTML;
  const bar = document.getElementById('videoBar');
  const seek = document.getElementById('videoSeek');
  let seeking = false; // バーを指で動かしている間は、再生位置でバーを動かさない

  // 再生位置のバーを、今の位置に合わせる
  function showSeek() {
    seek.max = m().duration || 0;
    if (!seeking) seek.value = m().currentTime;
  }

  // 動画をブラウザ内だけで再生（URL.createObjectURL はファイルをアップロードせずに参照する仕組み）
  //   YouTube の動画（file.youtube がある。youtubeLink.js の source）は YouTube から流す
  function load(file) {
    if (video.src) URL.revokeObjectURL(video.src);
    if (file.youtube) {
      if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
      video.style.display = 'none';
      yt = true;
      YtMedia.load(file.youtube, { onNeedTap });
    } else {
      yt = false;
      YtMedia.clear();
      video.src = URL.createObjectURL(file);
      video.style.display = 'block';
    }
    bar.hidden = false;
    placeholder.style.display = 'none';
    document.getElementById('fileName').textContent = file.name;
  }

  // 動画を外して、案内を出す（message がなければ最初の案内）
  function clear(message) {
    yt = false;
    YtMedia.clear();
    if (video.src) URL.revokeObjectURL(video.src);
    video.removeAttribute('src');
    video.load();
    video.style.display = 'none';
    bar.hidden = true;
    placeholder.innerHTML = message || defaultMessage;
    placeholder.style.display = placeholder.innerHTML ? 'block' : 'none';
    document.getElementById('fileName').textContent = '';
    showTime();
  }

  // YouTube で、再生を頼んでも始まらなかったとき（iPhone の最初の1回など）。動画そのものを押してもらう
  let needTapMessage = null;
  function onNeedTap() {
    if (needTapMessage) needTapMessage();
  }

  // isBlocked：true を返す間はスペースキーを無効にする（入力画面を開いているときなど）
  // onNeedTap：YouTube の動画が再生を始めなかったとき（試作）
  function init({ isBlocked, onNeedTap: needTap }) {
    needTapMessage = needTap || null;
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
      playBtn.textContent = !m().paused ? '⏸ 停止' : m().ended ? '↺ 最初から' : '▶ 再生';
    };
    ['play', 'pause', 'ended', 'seeked', 'emptied'].forEach((type) => on(type, showPlayLabel));
    on('timeupdate', showTime);
    on('loadedmetadata', showTime);
    // 動画を切り替えると速さが 1倍 に戻るブラウザがあるので、選んだ速さに合わせ直す
    video.addEventListener('loadedmetadata', () => { video.playbackRate = video.defaultPlaybackRate; });
    // YouTube の動画をタップしたときは、YouTube が再生・停止する（その合図でボタンの表示が変わる）

    // 標準の操作の代わり：動画をタップで再生・停止、再生位置のバー（全画面は focusMode.js）
    // 動画を押すと再生・止める。ただし「ここで記録」のあとの帯が出ている間だけは、落ちた所のタップとして受け取る（videoTap.js）
    video.addEventListener('click', (e) => { if (!VideoTap.take(video, e)) togglePlay(); });
    on('timeupdate', showSeek);
    on('loadedmetadata', showSeek);
    seek.addEventListener('input', () => { seeking = true; m().currentTime = Number(seek.value); });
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
    isPaused: () => m().paused,
    isEnded: () => m().ended,
    pause: () => m().pause(),
    play: () => m().play(),
    isYouTube: () => yt,
    // 再生位置が変わったとき（再生中・移動したとき・動画を切り替えたとき）に呼ぶ関数を登録する
    onTimeChange(callback) {
      ['timeupdate', 'seeked', 'loadedmetadata'].forEach((type) => on(type, callback));
    },
    // 動画の合図を受け取る（'ended' など。ファイルの動画でも YouTube でも届く）
    on(types, callback) {
      [].concat(types).forEach((type) => on(type, callback));
    },
    // 動画が画面の上に来るまでスクロールする（スマホで一覧や集計から再生したとき、動画が見えるように）
    //   なめらかに動かす指定は、環境によって動かないことがあったので、すぐ移動する
    reveal: () => (yt ? YtMedia.element : video).scrollIntoView({ block: 'start' }),
    // 動画の上の端が画面に見えているか（見えていなければ、再生したときに動画まで戻る）
    isInView() {
      const r = (yt ? YtMedia.element : video).getBoundingClientRect();
      return r.top >= 0 && r.top < window.innerHeight * 0.5;
    },
    currentTime: () => m().currentTime,
    sourceUrl: () => (hasVideo() && !yt ? video.src : null), // 今の動画のURL（別の場所で同じ動画を読むため。YouTube は null）
    duration: () => m().duration || 0,
    // 指定の時間へ移動する（動画の長さの範囲におさめる）。動画を切り替えた直後は、長さが読めてから移動する
    seekTo(time) {
      if (!hasVideo()) return;
      const v = m();
      const go = () => { v.currentTime = Math.min(Math.max(0, time), v.duration || 0); };
      if (v.readyState >= 1) go();
      else v.addEventListener('loadedmetadata', go, { once: true });
    },
    // 再生の速さ。動画を切り替えても同じ速さのままにする（defaultPlaybackRate）
    setRate(rate) {
      [video, YtMedia].forEach((v) => { v.defaultPlaybackRate = rate; v.playbackRate = rate; });
    },
    seekAndPlay(time) {
      const v = m();
      const go = () => {
        v.currentTime = Math.max(0, time);
        v.play();
      };
      // 動画を切り替えた直後は、長さなどの情報が読めてから移動する
      if (v.readyState >= 1) go();
      else v.addEventListener('loadedmetadata', go, { once: true });
    },
  };
})();
