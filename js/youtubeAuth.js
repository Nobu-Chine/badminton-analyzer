// YouTube に上げるための Google ログインだけを持つ（画面の表示はしない）。
// Google 公式のログイン部品（Google Identity Services）を Google から読み込んで使う。
//   手で作ると、iPhone の Safari でログインの画面から戻れないことがあるため。
// ログインの許可は1時間ほどで切れる。サーバーがないので長くは覚えておけない。切れたら、押したときにもう一度聞く。
const YouTubeAuth = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
  const SCRIPT = 'https://accounts.google.com/gsi/client';
  let client = null;  // 読み込めたログイン部品
  let loading = false;
  let token = null;   // { value, expiresAt }
  let waiting = null; // ログインの画面の結果を待っている { resolve, reject }

  // 失敗の種類（どう伝えるかは表示の側で決める）
  //   'not-ready'：部品をまだ読み込めていない / 'closed'：ログインの画面を閉じた・許可しなかった
  //   'blocked'：ログインの画面を開けなかった / 'failed'：そのほか
  function fail(code) {
    const e = new Error(code);
    e.code = code;
    return e;
  }

  function finish(err, value) {
    const w = waiting;
    waiting = null;
    if (!w) return;
    if (err) w.reject(err); else w.resolve(value);
  }

  // 部品を先に読み込んでおく。押してから読み込むと、iPhone ではログインの画面が開かなくなるため
  function preload() {
    if (client || loading || !Settings.youtube.clientId) return;
    loading = true;
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => {
      loading = false;
      client = google.accounts.oauth2.initTokenClient({
        client_id: Settings.youtube.clientId,
        scope: SCOPE,
        callback(res) {
          if (res.error || !google.accounts.oauth2.hasGrantedAllScopes(res, SCOPE)) {
            finish(fail(res.error === 'access_denied' || !res.error ? 'closed' : 'failed'));
            return;
          }
          // 切れる少し前に、切れたものとして扱う（送っている途中で切れないように）
          token = { value: res.access_token, expiresAt: Date.now() + (Number(res.expires_in) - 120) * 1000 };
          finish(null, token.value);
        },
        error_callback(err) {
          finish(fail(err && err.type === 'popup_failed_to_open' ? 'blocked' : 'closed'));
        },
      });
    };
    s.onerror = () => { loading = false; s.remove(); }; // ネットがないときなど。次に呼ばれたときにまた読む
    document.head.appendChild(s);
  }

  // まだ使えるログインの許可（なければ null）
  function validToken() {
    return token && Date.now() < token.expiresAt ? token.value : null;
  }

  // ログインして許可をもらう。ボタンを押した処理の中で、すぐ呼ぶこと（あとで呼ぶと画面が開かない）
  function signIn() {
    const t = validToken();
    if (t) return Promise.resolve(t);
    if (!client) { preload(); return Promise.reject(fail('not-ready')); }
    if (waiting) finish(fail('closed')); // 前のログインの画面が残っていたら、それはやめたことにする
    return new Promise((resolve, reject) => {
      waiting = { resolve, reject };
      client.requestAccessToken();
    });
  }

  return {
    preload,
    signIn,
    validToken,
    // 期限が切れたと YouTube に言われたとき、覚えている許可を捨てる
    forget: () => { token = null; },
  };
})();
