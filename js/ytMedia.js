// YouTube の動画を、動画の要素（<video>）と同じ形で扱うための部品（試作 12/20）。
// player.js は、ファイルの動画なら <video>、YouTube の動画ならこれを使う。どちらも
//   currentTime（読む・入れる）・duration・paused・ended・readyState・playbackRate・play()・pause()・addEventListener
// と、'play' 'pause' 'ended' 'timeupdate' 'seeking' 'seeked' 'loadedmetadata' 'emptied' の合図を同じように持つ。
// 再生は YouTube が用意している埋め込みの仕組み（IFrame Player API）を使う。動画はアプリに保存しない。
// できないこと：動画の絵を読み取ること（小さな画像・記録の準備の四隅）。1コマ送りは秒数で動かすので、ぴったり1コマにならないことがある。
const YtMedia = (() => {
  const box = document.getElementById('ytBox');
  const events = new EventTarget();
  const fire = (type) => events.dispatchEvent(new Event(type));
  const S = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }; // YT.PlayerState と同じ数

  let api = null;          // IFrame Player API を読み込む約束（1回だけ読む）
  let player = null;       // YT.Player
  let ready = false;       // YouTube の再生の部品が使えるようになったか（動画を切り替えても使える）
  let meta = false;        // 今の動画の長さが分かったか（Shorts などは、再生するまで分からないことがある）
  let state = -1;          // YouTube の再生の状態
  let wantPlay = false;    // 再生を頼んだか（読み込み中も「再生中」と扱うため）
  let holdPause = false;   // 止めたまま移動したとき、YouTube が勝手に再生を始めたら止め直す
  let seekTo = null;       // 移動を頼んだ位置（YouTube の位置が追いつくまで、この位置を返す）
  let seekTimer = null;
  let ticker = null;       // 再生中に 'timeupdate' を出すタイマー
  let rate = 1;
  let onNeedTap = null;    // 再生を頼んでも始まらないとき（iPhone で最初の再生）
  let current = null;      // 今開いている動画の ID

  function loadApi() {
    if (api) return api;
    api = new Promise((resolve) => {
      if (window.YT && window.YT.Player) { resolve(); return; }
      window.onYouTubeIframeAPIReady = resolve;
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
    return api;
  }

  // 長さが分かったら、読み込めた合図を出す（動画を切り替えたあとも）
  function checkMeta() {
    if (meta || !player || !player.getDuration || !(player.getDuration() > 0)) return;
    meta = true;
    player.setPlaybackRate(rate);
    fire('loadedmetadata');
    fire('timeupdate');
  }
  function onReady() {
    ready = true;
    checkMeta();
  }

  function onState(e) {
    state = e.data;
    checkMeta();
    if (state === S.PLAYING && holdPause) { holdPause = false; player.pauseVideo(); return; }
    if (state === S.PLAYING) {
      wantPlay = true;
      if (!ticker) ticker = setInterval(() => { checkMeta(); fire('timeupdate'); }, 250);
      fire('play');
    } else if (state !== S.BUFFERING) {
      clearInterval(ticker);
      ticker = null;
    }
    if (state === S.PAUSED) { wantPlay = false; fire('pause'); }
    if (state === S.ENDED) { wantPlay = false; fire('pause'); fire('ended'); }
    fire('timeupdate');
  }

  async function load(id, handlers = {}) {
    onNeedTap = handlers.onNeedTap || null;
    meta = false;
    wantPlay = false;
    holdPause = false;
    seekTo = null;
    state = -1;
    box.hidden = false;
    // 縦長の動画は、縦の枠で出す（ファイルの動画と同じくらいの大きさにする。見分けられなければ横長の枠のまま。12/20）
    box.classList.remove('vertical');
    current = id;
    YouTubeShape.detect(id).then((shape) => { if (current === id) box.classList.toggle('vertical', shape === 'vertical'); });
    await loadApi();
    if (box.hidden) return; // 読み込んでいる間に閉じた
    if (player) { player.cueVideoById(id); return; } // 長さが分かったら onState → checkMeta
    const el = document.createElement('div');
    box.replaceChildren(el);
    player = new window.YT.Player(el, {
      videoId: id,
      width: '100%',
      height: '100%',
      // playsinline：iPhone で YouTube の全画面にならず、ページの中で流す / controls・fs・disablekb：アプリの操作ボタンだけにする
      playerVars: { playsinline: 1, controls: 0, fs: 0, disablekb: 1, rel: 0, modestbranding: 1, origin: location.origin },
      events: { onReady, onStateChange: onState },
    });
  }

  function clear() {
    if (box.hidden) return;
    box.hidden = true;
    current = null;
    if (player && player.stopVideo) player.stopVideo();
    clearInterval(ticker);
    ticker = null;
    meta = false;
    wantPlay = false;
    fire('emptied');
  }

  const media = {
    load,
    clear,
    get element() { return box; },
    get currentTime() {
      if (seekTo !== null) return seekTo;
      return player && player.getCurrentTime ? player.getCurrentTime() || 0 : 0;
    },
    set currentTime(t) {
      if (!player || !ready) return;
      const playing = !this.paused;
      seekTo = Math.max(0, Math.min(t, this.duration || t));
      // 止めているときに移動すると、YouTube は再生を始めることがあるので、始めたら止め直す
      if (!playing && state !== S.PAUSED) holdPause = true;
      fire('seeking');
      player.seekTo(seekTo, true);
      clearTimeout(seekTimer);
      seekTimer = setTimeout(() => { seekTo = null; fire('seeked'); fire('timeupdate'); }, 400);
      fire('timeupdate');
    },
    get duration() { return player && player.getDuration ? player.getDuration() || 0 : 0; },
    get paused() { return !(wantPlay || state === S.PLAYING); },
    get ended() { return state === S.ENDED; },
    get readyState() { return meta ? 1 : 0; },
    get playbackRate() { return rate; },
    set playbackRate(r) { rate = r; if (player && player.setPlaybackRate) player.setPlaybackRate(r); },
    get defaultPlaybackRate() { return rate; },
    set defaultPlaybackRate(r) { rate = r; },
    play() {
      if (!player || !ready) return Promise.resolve();
      wantPlay = true;
      holdPause = false;
      player.playVideo();
      fire('play');
      // iPhone では、最初の1回は動画そのものを押さないと再生が始まらないことがある。少し待って始まらなければ知らせる
      setTimeout(() => {
        if (wantPlay && state !== S.PLAYING && state !== S.BUFFERING) {
          wantPlay = false;
          fire('pause');
          if (onNeedTap) onNeedTap();
        }
      }, 1500);
      return Promise.resolve();
    },
    pause() {
      wantPlay = false;
      if (player && player.pauseVideo) player.pauseVideo();
      fire('pause');
    },
    addEventListener: (type, fn, opt) => events.addEventListener(type, fn, opt),
    removeEventListener: (type, fn, opt) => events.removeEventListener(type, fn, opt),
  };
  return media;
})();
