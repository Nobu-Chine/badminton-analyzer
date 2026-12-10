// 「YouTube に上げる」の表示だけを持つ（ボタン・進み具合・止まった理由）。何を出すかは YouTubeSync.state() から受け取る。
const UploadView = (() => {
  const panel = document.getElementById('ytPanel');
  const btn = document.getElementById('ytBtn');
  const note = document.getElementById('ytNote');
  const bar = document.getElementById('ytProgress');

  // 止まった理由と、次にすること
  const ERRORS = {
    network: 'ネットが切れました。つながったら、自動で続きから上げます',
    server: 'YouTube 側の調子が悪いようです。少し待ってから、自動で続きから上げます',
    gone: '送り先が使えなくなったので、この動画を最初から上げ直します',
    auth: 'ログインの期限が切れました。［ログインして続きを上げる］を押してください',
    closed: 'YouTube に上げるには、Google の画面でアカウントを選んで、許可してください',
    blocked: 'Google のログイン画面を開けませんでした。ブラウザのポップアップの設定を確かめて、もう一度押してください',
    'not-ready': 'Google のログインの準備ができていません。ネットにつながっているか確かめて、少し待ってからもう一度押してください',
    'no-channel': 'この Google アカウントには YouTube のチャンネルがありません。YouTube アプリでチャンネルを作ってから、もう一度押してください',
    quota: '今日 YouTube に上げられる数を超えました。明日、もう一度押してください',
    failed: 'YouTube に上げられませんでした。もう一度押してください',
  };
  const BUTTONS = { auth: 'ログインして続きを上げる', closed: 'YouTube に上げる（限定公開）', 'not-ready': 'YouTube に上げる（限定公開）' };

  const percent = (p) => Math.floor(p * 100) + '%';

  function render(s) {
    panel.hidden = s.mode === 'off';
    if (panel.hidden) return;
    btn.hidden = s.mode === 'done';
    btn.disabled = s.mode === 'running';
    bar.hidden = !(s.mode === 'running' || s.mode === 'stopped');
    note.className = 'yt-note' + (s.mode === 'stopped' && !s.autoRetry ? ' error' : '');

    if (s.mode === 'ready') {
      btn.textContent = 'YouTube に上げる（限定公開）';
      note.textContent = (s.count > 1 ? s.count + '本の動画を' : '') +
        'YouTube に上げておくと、スマホから動画を消しても、あとで見返せます。URL を知っている人だけが見られます';
      return;
    }
    if (s.mode === 'done') {
      note.textContent = s.justNow > 0
        ? 'YouTube に上げました（' + s.justNow + '本）。スマホの動画は消しても、このアプリで見返せます'
        : 'この試合の動画は YouTube に上がっています（限定公開）';
      return;
    }
    bar.value = s.progress;
    const which = '「' + s.matchName + '」の動画' + (s.count > 1 ? '（' + s.no + ' / ' + s.count + '本目）' : '');
    if (s.mode === 'running') {
      btn.textContent = 'YouTube に上げています…';
      note.textContent = which + 'を上げています ' + percent(s.progress) +
        '。終わるまで、この画面を開いたままにしてください（ほかのアプリに切り替えると止まります）';
      return;
    }
    // 止まっている（ログインの所で止まったときは、まだ何も送っていないので理由だけ出す）
    btn.textContent = BUTTONS[s.error] || '今すぐ続きを上げる';
    const atLogin = ['closed', 'blocked', 'not-ready'].includes(s.error);
    bar.hidden = atLogin;
    note.textContent = (atLogin ? '' : which + '：' + percent(s.progress) + ' で止まっています。') + (ERRORS[s.error] || ERRORS.failed);
  }

  // onStart()：ボタンが押されたとき
  function init(onStart) {
    btn.onclick = onStart;
  }

  return { init, render };
})();
