// 今の試合の動画を YouTube に上げる流れだけを持つ（1本ずつ順番に・止まったら続きから・上げている間は画面を消さない）。
// ログインは youtubeAuth.js、送るのは youtubeUpload.js、画面への表示は uploadView.js。
const YouTubeSync = (() => {
  // job：{ matchId, matchName, items: [{ key, name, no, total }], at（今送っている items の位置）,
  //        progress（0〜1）, error（失敗の種類）, finished }
  let job = null;
  let running = false;
  let retryTimer = null;
  let retries = 0;
  let deps = null;
  const AUTO_RETRY = ['network', 'server', 'gone']; // 待てば直りそうな失敗は、自動で続きから送り直す
  const AT_LOGIN = ['closed', 'blocked', 'not-ready']; // ログインの所で止まった（まだ何も送っていない）

  const configured = () => !!Settings.youtube.clientId;

  function changed() {
    deps.onChange();
  }

  // 今の試合で、まだ YouTube にない・このページで選ばれている動画
  function targets() {
    const all = deps.videos();
    return all
      .map((v, i) => ({ key: v.key, name: v.name, youtubeId: v.youtubeId, no: i + 1, total: all.length }))
      .filter((v) => !v.youtubeId && deps.fileOf(v.key));
  }

  function newJob() {
    const items = targets();
    if (items.length === 0) return null;
    return { matchId: deps.matchId(), matchName: deps.matchName(), items, at: 0, progress: 0, error: null, finished: false };
  }

  function titleOf(item) {
    return item.total > 1 ? job.matchName + '（動画' + item.no + '）' : job.matchName;
  }

  async function run() {
    if (running || !job || job.finished) return;
    clearTimeout(retryTimer);
    running = true;
    job.error = null;
    ScreenAwake.hold();
    changed();
    try {
      while (job.at < job.items.length) {
        const item = job.items[job.at];
        const file = deps.fileOf(item.key);
        if (file) { // 上げている間に試合から外された動画は飛ばす
          const meta = { key: item.key, title: titleOf(item), description: 'バドミントン ミス記録で上げた動画' };
          const id = await YouTubeUpload.upload(file, meta, YouTubeAuth.validToken, (p) => { job.progress = p; changed(); });
          deps.onUploaded(item.key, id);
        }
        job.at++;
        job.progress = 0;
        retries = 0;
      }
      job.finished = true;
    } catch (e) {
      job.error = e.code || 'failed';
      if (job.error === 'auth') YouTubeAuth.forget();
      if (AUTO_RETRY.includes(job.error)) {
        // 5秒・10秒・20秒…と間をあけて、最大1分ごとに試す
        retryTimer = setTimeout(run, Math.min(60, 5 * 2 ** retries) * 1000);
        retries++;
      }
      if (!AUTO_RETRY.includes(job.error)) console.warn('YouTube に上げられなかった', e);
    } finally {
      running = false;
      ScreenAwake.release();
      changed();
    }
  }

  // ［YouTube に上げる］［続きを上げる］を押したとき。ログインの画面を開くので、押した処理の中ですぐ呼ぶ
  function start() {
    if (running) return;
    // ログインの所で止まっていたときは、今の試合の動画で数え直す（その間に動画が増えたかもしれないため）
    if (!job || job.finished || AT_LOGIN.includes(job.error)) job = newJob();
    if (!job) return;
    if (YouTubeAuth.validToken()) { run(); return; }
    YouTubeAuth.signIn().then(run, (e) => {
      job.error = e.code || 'failed';
      changed();
    });
  }

  // 画面に出すための今の様子
  //   mode：'off'（出さない）/ 'ready'（上げられる）/ 'running'（上げている）/ 'stopped'（止まっている）
  //         / 'done'（この試合の動画は全部 YouTube にある）
  function state() {
    if (!configured()) return { mode: 'off' };
    // ログインの所で止まったまま別の試合に移ったら、その話は終わりにする（まだ何も送っていないため）
    if (job && AT_LOGIN.includes(job.error) && job.matchId !== deps.matchId()) job = null;
    if (job && !job.finished && (running || job.error)) {
      const item = job.items[Math.min(job.at, job.items.length - 1)];
      return {
        mode: running ? 'running' : 'stopped',
        error: job.error,
        autoRetry: AUTO_RETRY.includes(job.error),
        matchName: job.matchName,
        no: job.at + 1,
        count: job.items.length,
        videoNo: item.no,
        progress: job.progress,
      };
    }
    const all = deps.videos();
    if (all.length === 0) return { mode: 'off' };
    const ready = targets().length;
    if (ready > 0) return { mode: 'ready', count: ready };
    if (all.every((v) => v.youtubeId)) {
      const justNow = job && job.finished && job.matchId === deps.matchId() ? job.items.length : 0;
      return { mode: 'done', justNow };
    }
    return { mode: 'off' }; // YouTube にない動画が、このページでまだ選ばれていない
  }

  // videos()：今の試合の動画 [{ key, name, youtubeId }] / matchId()・matchName()：今の試合
  // fileOf(key)：このページで選ばれている動画ファイル（なければ null）
  // onUploaded(key, id)：1本上げ終わったとき / onChange()：様子が変わったとき（描き直す）
  function init(d) {
    deps = d;
    if (configured()) YouTubeAuth.preload();
    // ネットが戻ったとき・ほかのアプリから戻ってきたときは、待たずに続きを送る
    const resume = () => {
      if (!running && job && AUTO_RETRY.includes(job.error) && document.visibilityState === 'visible') run();
    };
    window.addEventListener('online', resume);
    document.addEventListener('visibilitychange', resume);
    // 上げている途中でページを閉じようとしたら、ブラウザに止めてもらう（閉じても、同じ動画を選べば続きから上げられる）
    window.addEventListener('beforeunload', (e) => {
      if (!running) return;
      e.preventDefault();
      e.returnValue = '';
    });
  }

  return { init, start, state };
})();
