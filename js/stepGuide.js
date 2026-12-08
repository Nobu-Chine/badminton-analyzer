// 手順の案内：「次にやること」を1つだけ、画面の手前（重ねた小さな画面）に出し、済んだら自動で次へ進む。
// 文と並びは stepGuideData.js。ボタンを押したときの操作は受け取った関数に任せる。
//   初めての動画：動画を選んだあとのステップから順に聞く
//   前に使った動画：「準備ができています（向き・自分の場所・記録のしかた）」を出し、このまま進むか、やり直すかを選ぶ
// どこまで進んだかは、動画ごとにこの端末へ保存する。
const StepGuide = (() => {
  const KEY = 'badminton-step-guide';
  const OFF_KEY = 'badminton-step-guide-off'; // 「次から案内を出さない」を選んだか（この端末に保存）
  let off = !!Store.load(OFF_KEY, false);
  const box = document.getElementById('stepGuide');
  // 動画の key → { active: 案内の途中か, rally: 'auto'|'manual'|'skip', orientation, side: true, method: 'video'|'court', done: true }
  let progress = Store.load(KEY, {});
  let closedWithoutVideo = false; // 動画を選ぶ前に閉じたら、このページを開いている間は出さない
  const answered = new Set(); // このページで「準備ができています」に答えた動画
  const pickAgain = new Set(); // 「前に戻る」でステップ1（動画を選ぶ）まで戻った動画
  let onAction = null;
  let shownKey = ''; // 同じ内容なら描き直さない（再生中は何度も呼ばれるため）
  let current = null; // 今出している状態（閉じるときに使う）

  function progressOf(videoKey) {
    return progress[videoKey] || {};
  }

  // その動画の進み具合を変えて保存する（replace が true なら入れ替え）
  function mark(videoKey, change, replace = false) {
    if (!videoKey) return;
    progress[videoKey] = Object.assign({}, replace ? {} : progressOf(videoKey), change);
    Store.save(KEY, progress);
  }

  // 前に使った動画か（案内を通した・印や記録がある）
  function isKnown(s) {
    return !!progress[s.videoKey] || s.rallyCount > 0 || s.sideCount > 0 || s.recordCount > 0;
  }

  // 今の状態から、出すステップの id を決める（出さないときは null）
  //   s：{ videoKey, hidden, rallyCount, sideCount, recordCount, calibrated, setup, sample }
  //   sample：サンプルのとき { hints: ステップごとの一言, mission: お題 }（なければ null）
  function stepFor(s) {
    if (off) return null; // 「次から案内を出さない」を選んでいる
    if (!s.videoKey) return closedWithoutVideo ? null : 'video';
    if (s.hidden) return null;
    if (pickAgain.has(s.videoKey)) return 'video';
    const p = progressOf(s.videoKey);
    if (!p.active) {
      if (isKnown(s)) return answered.has(s.videoKey) ? null : 'ready';
      mark(s.videoKey, { active: true }, true); // 初めての動画：ここから順に聞く
    }
    // 案内の途中で1件記録したら、使い方は分かったので終える
    if (s.recordCount > 0) { finish(s.videoKey); return null; }
    // 自動で見つけるを選んだのに印がない（やめた・見つからなかった）ときは、もう一度選んでもらう
    const rally = progressOf(s.videoKey).rally;
    if (Settings.showRallyTools && (!rally || (rally === 'auto' && s.rallyCount === 0))) return 'rally';
    const now = progressOf(s.videoKey);
    if (!now.side) return now.orientation ? 'side' : 'orientation';
    // 記録のしかた（縦のときだけ）。動画の上を選んだのに準備が済んでいない（やめた）ときは、もう一度選んでもらう
    if (now.orientation === 'vertical' && (!now.method || (now.method === 'video' && !s.calibrated))) return 'method';
    return 'record';
  }

  // 出すステップだけで数えた「何番目か」と「全部でいくつか」（ラリーのステップを隠しても 1,2,3 になる）
  //   横のときは「記録のしかた」を出さないので数えない
  function numbering(data, p) {
    const groups = [...new Set(StepGuideData.steps
      .filter((x) => x.number && (!x.rallyTools || Settings.showRallyTools))
      .filter((x) => !x.verticalOnly || p.orientation !== 'horizontal')
      .map((x) => x.number))].sort((a, b) => a - b);
    return { index: groups.indexOf(data.number) + 1, total: groups.length };
  }

  function finish(videoKey) {
    mark(videoKey, { active: false, done: true });
    answered.add(videoKey);
  }

  function add(parent, tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
  }

  function draw(step, s) {
    box.innerHTML = '';
    const data = StepGuideData.steps.find((x) => x.id === step);
    const p = progressOf(s.videoKey);

    const n = numbering(data, p);
    add(box, 'div', 'step-head', data.number ? 'ステップ ' + n.index + '／' + n.total + '　' + data.title : data.title);
    if (data.lead) add(box, 'p', 'step-lead', data.lead);
    add(box, 'p', 'step-text', data.textBy ? data.textBy[p.method === 'video' && s.calibrated ? 'video' : 'court'] : data.text);
    // サンプルのとき：そのステップの答えを目立たせて添え（ボタンより先に読めるよう上に）、「記録する」ではお題を出す
    if (s.sample && s.sample.hints[step]) add(box, 'p', 'step-sample', s.sample.hints[step]);
    if (s.sample && step === 'record') add(box, 'p', 'guide-mission', s.sample.mission);
    // 前に使った動画：今の準備の中身を見せる
    if (step === 'ready') add(box, 'p', 'step-summary', StepGuideData.summary(s.setup, Settings.showRallyTools));

    const buttons = (data.buttonsBy ? data.buttonsBy[p.orientation] : data.buttons).filter((b) => !b.needs || s[b.needs]);
    const row = add(box, 'div', 'step-buttons');
    buttons.forEach((b) => {
      const btn = add(row, 'button', b.main ? 'main' : '', b.label);
      // 自分の場所は、先に選んだ縦／横と一緒に渡す
      btn.onclick = () => press(Object.assign({ orientation: p.orientation }, b), s.videoKey);
    });

    if (data.tip) add(box, 'p', 'step-tip', data.tip);
    if (step === 'record' && p.orientation === 'horizontal') add(box, 'p', 'step-tip', StepGuideData.horizontalTip);
    // 「自分で区切る」を選んで、まだ印がないときは一言添える
    if (p.active && step !== 'rally' && p.rally === 'manual' && s.rallyCount === 0) {
      add(box, 'p', 'step-tip', StepGuideData.manualRallyTip);
    }

    // 下の段：「← 前に戻る」（戻れるときだけ）と「案内を閉じる」
    const foot = add(box, 'div', 'step-foot');
    if (canGoBack(step, s)) {
      const back = add(foot, 'button', 'link-btn', StepGuideData.backLabel);
      back.onclick = () => goBack(step, s.videoKey);
    }
    // ステップ1まで戻ってきたときは、選び直さずに今の動画のまま進むこともできる
    if (step === 'video' && pickAgain.has(s.videoKey)) {
      const keep = add(foot, 'button', 'link-btn', StepGuideData.keepVideoLabel);
      keep.onclick = () => { pickAgain.delete(s.videoKey); onAction({ action: 'refresh' }); };
    }
    const never = add(foot, 'button', 'link-btn', StepGuideData.neverLabel);
    never.onclick = () => setOff(true);
    const close = add(foot, 'button', 'link-btn', StepGuideData.closeLabel);
    close.onclick = closeGuide;
  }

  // 前のステップに戻れるか（動画を選ぶ前・「準備ができています」・選び直し中のステップ1では戻らない）
  function canGoBack(step, s) {
    return !!s.videoKey && step !== 'video' && step !== 'ready';
  }

  // 1つ前のステップに戻す（そのステップで選んだことを取り消して、もう一度聞く）
  function goBack(step, videoKey) {
    if (step === 'record') {
      // 縦なら「記録のしかた」へ、横なら「自分の場所」へ戻る
      if (progressOf(videoKey).orientation === 'vertical') mark(videoKey, { method: null });
      else mark(videoKey, { side: false });
    }
    if (step === 'method') mark(videoKey, { side: false });
    if (step === 'side') mark(videoKey, { orientation: null });
    if (step === 'orientation') {
      if (Settings.showRallyTools) mark(videoKey, { rally: null }); // ラリーのステップへ
      else pickAgain.add(videoKey); // ステップ1（動画を選ぶ）へ
    }
    if (step === 'rally') pickAgain.add(videoKey);
    onAction({ action: 'refresh' });
  }

  // 案内を出す／出さないを切り替える（出さないときは、今出している案内も閉じる）
  function setOff(value) {
    off = value;
    Store.save(OFF_KEY, off);
    if (off && current && current.videoKey) finish(current.videoKey);
    if (!off) { closedWithoutVideo = false; answered.clear(); } // また出すときは、今の動画の案内から出し直す
    shownKey = null; // 必ず描き直す（閉じる・出し直す）
    onAction({ action: 'refresh' });
  }

  function closeGuide() {
    if (current && current.videoKey) { pickAgain.delete(current.videoKey); finish(current.videoKey); }
    else closedWithoutVideo = true;
    onAction({ action: 'refresh' });
  }

  // ボタンを押したとき：済んだことを覚えてから、操作を頼む
  function press(button, videoKey) {
    const a = button.action;
    if (a === 'autoRally') mark(videoKey, { rally: 'auto' });
    if (a === 'manualRally') mark(videoKey, { rally: 'manual' });
    if (a === 'skipRally') mark(videoKey, { rally: 'skip' });
    if (a === 'orientation') mark(videoKey, { orientation: button.orientation });
    if (a === 'side') mark(videoKey, { side: true });
    if (a === 'prepMethod') mark(videoKey, { method: 'video' });
    if (a === 'courtMethod') mark(videoKey, { method: 'court' });
    if (a === 'finish' || a === 'keep') finish(videoKey);
    if (a === 'redo') mark(videoKey, { active: true }, true); // ステップ2から聞き直す
    if (a === 'pastMatches') closedWithoutVideo = true; // 前の試合の一覧を見せるので、いったんしまう
    if (a === 'chooseVideo') {
      closedWithoutVideo = true; // 選ぶ画面を開くので、いったんしまう
      pickAgain.delete(videoKey); // 選び直さなかったときは、今の動画の続きのステップに戻る
    }
    if (a === 'sample') pickAgain.delete(videoKey); // サンプルは、読み込み中の様子を案内の中に出す（閉じない）
    onAction(button);
    if (a !== 'sample') onAction({ action: 'refresh' }); // サンプルは読み込み中の知らせを出したままにする（描き直すと消えるため）
  }

  // handler(button)：ボタンの操作をする。button.action は stepGuideData.js の action（'refresh' は描き直しだけ）
  function init(handler) {
    onAction = handler;
    // Esc キーなどで閉じたときも「案内を閉じる」と同じにする
    box.addEventListener('cancel', (e) => { e.preventDefault(); closeGuide(); });
  }

  function render(s) {
    const step = stepFor(s);
    const key = step === null ? ''
      : [step, s.videoKey, s.rallyCount === 0, progressOf(s.videoKey).rally, s.calibrated, step === 'ready' ? JSON.stringify(s.setup) : ''].join('|');
    if (key === shownKey) return;
    shownKey = key;
    current = s;
    if (step === null) {
      if (box.open) box.close();
      return;
    }
    draw(step, s);
    if (!box.open) box.showModal();
  }

  // その動画の進み具合を消す（サンプルを最初からやり直すとき）
  function forget(videoKey) {
    delete progress[videoKey];
    Store.save(KEY, progress);
    answered.delete(videoKey);
    shownKey = null;
  }

  // 読み込み中などの一時的な知らせを、案内の画面に出す（次に描き直すときに、いつもの案内に戻る）
  //   text：知らせ / progress：0〜1（なければバーを出さない） / isError：失敗したときは閉じるボタンも出す
  function showNotice(text, progress = null, isError = false) {
    box.innerHTML = '';
    add(box, 'div', 'step-head', StepGuideData.sampleLoading.title);
    add(box, 'p', 'step-text', text);
    if (progress !== null) {
      const bar = add(box, 'progress', 'scan-bar');
      bar.max = 1;
      bar.value = progress;
    }
    if (isError) {
      const close = add(box, 'button', 'link-btn', StepGuideData.closeLabel);
      close.onclick = () => { closedWithoutVideo = true; shownKey = null; box.close(); };
    }
    shownKey = null; // 次の描き直しで、いつもの案内に戻す
    if (!box.open) box.showModal();
  }

  // 動画を選ぶ前の案内（ステップ1）を、このページを開いている間は出さない（［🏠 ホーム］を押したとき・記録をおわって動画を閉じたとき）
  function skipVideoStep() { closedWithoutVideo = true; }

  return { init, render, forget, showNotice, skipVideoStep, isOff: () => off, turnOn: () => setOff(false) };
})();
