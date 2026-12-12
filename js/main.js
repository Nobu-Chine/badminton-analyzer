// 各部品をつなぐだけのファイル。具体的な処理はそれぞれの部品に任せる。

function showStorageWarning() {
  document.getElementById('storageWarn').style.display = 'block';
}

// 保存に失敗したら警告を出す
function saved(ok) {
  if (!ok) showStorageWarning();
}

// 記録や試合が変わったら、試合の切り替え・コートの点・一覧・集計を描き直す
// 集計の棒で絞り込んでいるときは、コートの点と一覧はその記録だけにする
function refresh() {
  const shown = RecordFilter.apply(Matches.records());
  const playing = Playlist.current();
  MatchPicker.render(Matches.list(), Matches.currentId());
  refreshVideoList();
  Court.drawDots(shown, Rules.score);
  RecordList.render(shown, playing ? playing.id : null, emptyText());
  // 集計を「全試合」で見ていても、一覧に出せるのは今の試合の記録だけ
  RecordFilter.render(shown.length, StatsView.scope() === 'all' ? '※この試合の分だけ表示' : '', Playlist.isPlaying());
  refreshStats();
  syncTheme();
  syncSide();
  syncMemo();
  syncRally();
  syncGuide();
  syncPrep();
  syncFinish();
  syncPast();
  syncTrash();
  syncRecordArea();
}

// 動画を開いていないとき（ホーム・動画なしで集計を見ているとき）は、再生ボタンの列とコート図を出さない
//   再生・記録は、試合の動画を開いてからにする（押せそうに見えて押すと「先に動画を選んでください」になるのを避ける）
function syncRecordArea() {
  document.body.classList.toggle('no-video', !Player.hasVideo());
}

// 記録をおわって閉じた動画：{ matchId, key }。［続きを記録する］で選び直さずに開くため（なければ null）
let closedAfterFinish = null;
function canResume() {
  return !!closedAfterFinish && closedAfterFinish.matchId === Matches.currentId() && Clips.has(closedAfterFinish.key);
}
// 記録をおわって閉じた動画を、また開く（［続きを記録する］）
function resumeRecording() {
  if (!canResume()) return;
  const { key } = closedAfterFinish;
  closedAfterFinish = null;
  syncClips(key);
  refresh();
  Player.reveal();
}

// 前の試合を開く：動画をまだ選んでいないときに、続きに選ぶ動画と、前に記録した試合の一覧を出す
function syncPast() {
  PastMatches.render({ history: Matches.history(), currentId: Matches.currentId(), hasVideo: Player.hasVideo(), canResume: canResume() });
  // 試合を開いているときだけ［🏠 ホーム］を出す
  document.getElementById('backToListBtn').hidden = !Matches.currentId();
}

// 記録を足した・直した・消した試合の id（［記録をおわる］で保存するまで。なければ null）
//   開き直しただけ・見ただけの試合では［記録をおわる］を出さないため（PC で、変えていないファイルは保存を聞かれないのと同じ）
let changedMatchId = null;
function markChanged() {
  changedMatchId = Matches.currentId();
}

// 「記録をおわる」：今の試合の記録を変えたときだけ出す
function syncFinish() {
  // 動画がないとき（前の試合を見ているだけのとき）や、記録を変えていないときは出さない
  document.getElementById('finishRow').hidden = Matches.records().length === 0 || !Player.hasVideo() ||
    changedMatchId !== Matches.currentId();
}

// 記録の準備のボタン：動画があるときだけ出す。コートの向きが「横」のときは、まだ使えないことを出して押せなくする
function syncPrep() {
  const key = Clips.currentKey();
  document.getElementById('prepRow').hidden = !Player.hasVideo() || !key;
  if (!key) return;
  const horizontal = CourtView.get().orientation === 'horizontal';
  const done = !!Matches.calibOf(key);
  const btn = document.getElementById('prepBtn');
  btn.textContent = done ? '記録の準備をやり直す' : '動画の上で記録する準備をする';
  btn.disabled = horizontal;
  document.getElementById('prepNote').textContent = horizontal
    ? '横から撮った動画は、まだ使えません'
    : done ? '準備ずみ' : '最初に1回だけ';
}

// 手順の案内を、今の動画で済んだことに合わせる（サンプルには専用の使い方があるので出さない）
function syncGuide() {
  const key = Player.hasVideo() ? Clips.currentKey() : null;
  // サンプルも同じ案内で進む。各ステップに「サンプルのときの答え」とお題を添える（sampleData.js）
  const isSample = !!key && key.startsWith(SampleData.fileName + '|');
  StepGuide.render({
    videoKey: key,
    // 検出中の画面を出している間は、案内を重ねない（閉じたら続きを出す）
    // 記録の準備の画面を出している間も重ねない
    hidden: FrameScan.isRunning() || ScanView.isOpen() || PrepView.isOpen(),
    sample: isSample ? { hints: SampleData.hints, mission: SampleData.mission } : null,
    hasPast: Matches.history().some((m) => m.count > 0), // 前に記録した試合があるか（ステップ1に「前の試合の続きをする」を出す）
    rallyCount: key ? Matches.rallyStarts(key).length : 0,
    sideCount: key ? Matches.sideChanges(key).length : 0,
    recordCount: key ? Matches.records().filter((r) => r.videoKey === key).length : 0,
    calibrated: !!(key && Matches.calibOf(key)),
    setup: Object.assign({ rallyCount: key ? Matches.rallyStarts(key).length : 0, calibrated: !!(key && Matches.calibOf(key)) },
      CourtView.describe()),
  });
}

// ラリーの印の表示を、今の動画・今の時間に合わせる
function syncRally() {
  const key = Clips.currentKey();
  RallyNav.render(key ? Matches.rallyStarts(key) : [], Player.currentTime(), Player.hasVideo(), Player.formatTime);
}

// 今流れている場面の記録にメモがあれば、動画の下に出す
function syncMemo() {
  const key = Clips.currentKey();
  // 動画を記録していない古い記録は、今の動画の記録として扱う
  const records = Matches.records().filter((r) => !r.videoKey || r.videoKey === key);
  SceneMemo.render(Player.hasVideo() ? records : [], Player.currentTime());
}

// 今の動画・今の時間で、自分がどちら側にいるかをコート図に反映する（コートチェンジ）
//   force：向きが変わっていなくても描き直す
function syncSide(force = false) {
  const key = Clips.currentKey();
  const side = key ? Matches.sideAt(key, Player.currentTime(), CourtView.get().meSide) : CourtView.get().meSide;
  if (CourtView.showSide(side) || force) Court.setView(CourtView.get());
  CourtView.renderChanges(key ? Matches.sideChanges(key) : [], Player.formatTime);
}

// 記録の場面を流す（その動画に切り替えて、少し前から）。流せなければ false
function playRecord(record) {
  if (record.videoKey && !Clips.show(record.videoKey)) return false;
  if (!Player.hasVideo()) return false;
  // 落ちた瞬間ではなく、その少し前から流す（記録した時間そのものは変えない）
  Player.seekAndPlay(record.time - Settings.replayLeadSeconds);
  return true;
}

// 集計は「この試合」か「全試合」を選べる
function refreshStats() {
  const records = StatsView.scope() === 'all' ? Matches.allRecords() : Matches.records();
  const summary = Stats.summarize(records, { scoreOf: Rules.score, zoneOf: Rules.zone });
  StatsView.render(summary, Weakness.find(summary), emptyText(), (choice) => Theme.keyOf(choice) === Theme.currentKey());
}

// 練習テーマ：試合ごとにテーマに当てはまる失点の割合を出し、前の試合と比べて見せる（計算は progress.js）
function syncTheme() {
  const theme = Theme.current();
  const rows = theme ? Progress.perMatch(Matches.byMatch(), theme.choice, { scoreOf: Rules.score, zoneOf: Rules.zone }) : [];
  const id = Matches.currentId();
  const home = theme ? Progress.latest(rows) : null;
  ThemeView.render({
    theme,
    isHome: !id,
    home,
    match: theme && id ? Progress.compare(rows, id) : null,
    homeBars: home ? Progress.history(rows, home.now.id) : [],
    matchBars: theme && id ? Progress.history(rows, id) : [],
  });
}

// 記録一覧・集計が空のときの文。起動直後（試合を選んでいない）なら、前の試合の一覧から選べることを書く
function emptyText() {
  return !Matches.currentId() && Matches.list().length > 0
    ? '上の「前に記録した試合」から試合を選ぶと、ここに記録が出ます'
    : 'まだ記録はありません';
}

// この試合の動画の一覧（再生中・選択中・未選択の表示があるので、動画が切り替わったときも描き直す）
function refreshVideoList() {
  VideoList.render(Matches.videos(), { isLoaded: Clips.has, currentKey: Clips.currentKey(), hasMatch: !!Matches.currentId() });
}

// 今の試合の動画の並びを Clips に渡す（preferKey があればその動画を出す）
function syncClips(preferKey) {
  Clips.setOrder(Matches.videoKeys(), preferKey);
}

saved(Matches.init(Rules.upgrade));
TestMode.seedIfEmpty(Matches, Rules.upgrade); // テスト用の入口（?test）のときだけ、テスト用の試合を入れる
saved(Trash.init()); // 最近削除した項目（期限が過ぎたものはここで消える）
Theme.init(); // 練習テーマ

Player.init({ isBlocked: () => RecordDialog.isOpen() });
PlaybackTools.init(); // 速さ・細かいバー・1コマ送り

Clips.init({
  // 動画が選ばれたら、その動画の試合に切り替える（'add' のときは今の試合に足す）
  onFilesChosen(videos, mode) {
    Playlist.stop();
    if (mode === 'open') {
      saved(Matches.openForVideos(videos));
      syncClips(videos[0].key);
      refresh();
      return;
    }
    // 「同じ試合の続きの動画を足す」：別の試合に入っている動画は足さず、理由を伝える
    const result = Matches.addVideos(videos);
    saved(result.ok);
    syncClips(result.added.length > 0 ? result.added[0].key : Clips.currentKey());
    refresh();
    if (result.skipped.length > 0) {
      alert('次の動画は別の試合に入っているので、追加しませんでした。\n\n' +
        result.skipped.map((s) => '・' + s.name + '（試合：' + s.matchName + '）').join('\n') +
        '\n\nこの試合に移したいときは、先に元の試合の「この試合の動画」から削除してください。');
    }
  },
  onChange(file) {
    // 記録の途中で別の動画に切り替えたら、途中の記録は捨てる（違う動画に保存しないため）
    const draftKey = RecordDialog.draftVideoKey();
    if (draftKey && draftKey !== Clips.currentKey()) RecordDialog.discard();
    refreshVideoList();
    FinishView.hideDone();
    LandingMark.hide();
    VideoTap.stop(); // 別の動画に切り替えたら、落ちた所のタップを待つのはやめる
    if (file) { Player.load(file); firstPlayDone = false; syncGuide(); syncPrep(); syncPast(); syncRecordArea(); return; }
    // この試合の動画がまだ選ばれていないときは、どの動画を選べばいいかを前の試合の所に出す（pastMatches.js）
    Player.clear();
    syncPast();
    syncRecordArea();
  },
});

VideoList.init((video) => {
  // 動画を試合から外す（その動画の記録も消える）。確認は出さず、しばらく［元に戻す］で戻せる（undoBar.js）
  //   戻したときに動画を選び直さなくていいよう、ファイルは控えておく
  const wasShown = Clips.currentKey() === video.key;
  const file = Clips.fileOf(video.key);
  const n = Matches.recordCountOfVideo(video.key);
  Playlist.stop();
  const matchName = currentMatchName();
  const { ok, removed } = Matches.removeVideo(video.key);
  saved(ok);
  if (!removed) return;
  Clips.forget(video.key);
  syncClips(Clips.currentKey()); // 再生中の動画を消したときは、残りの動画に切り替わる
  refresh();
  trashAndOffer({
    kind: 'video', label: '動画「' + video.name + '」' + (n > 0 ? 'と記録' + n + '件' : ''), matchName,
    payload: removed, memo: { key: video.key, file, wasShown },
  });
});

// 今開いている試合の名前（なければ null）
function currentMatchName() {
  const m = Matches.list().find((x) => x.id === Matches.currentId());
  return m ? m.name : null;
}

// ===== 消したものを「最近削除した項目」へ入れる（trash.js / trashView.js）=====
// 試合・動画・記録は、確認を出さずに消す。消した直後は8秒の帯（undoBar.js）から、あとからでもホームの一番下から戻せる
function trashAndOffer(item) {
  const { ok, id } = Trash.add(item);
  saved(ok);
  syncTrash();
  UndoBar.show(item.label + 'を削除しました', () => restoreFromTrash(id, true));
}

const RESTORE = { match: Matches.restoreMatch, video: Matches.restoreVideo, record: Matches.restoreRecord };
// select：戻した試合を開くか（8秒の帯からは、消す前と同じ状態に戻すので開く。ホームの一覧からは開かない）
function restoreFromTrash(id, select) {
  const item = Trash.get(id);
  if (!item) return;
  const { ok, restored, reason } = RESTORE[item.kind](item.payload, select);
  saved(ok);
  if (!restored) {
    TrashView.setError(id, reason);
    syncTrash();
    return;
  }
  // 動画を戻したら、選び直さなくていいようにファイルも覚え直す
  const memo = Trash.memoOf(id);
  if (memo) Clips.remember(memo.key, memo.file);
  saved(Trash.remove(id));
  if (select) {
    if (item.kind !== 'match') markChanged(); // 記録が変わったので［記録をおわる］を出す
    syncClips(memo && memo.wasShown ? memo.key : Clips.currentKey());
  } else {
    TrashView.showStatus(item.label + 'を元に戻しました');
  }
  refresh();
}

// 最近削除した項目は、ホーム（動画を開いていないとき）だけ出す
function syncTrash() {
  TrashView.render(Trash.list(), { visible: !Player.hasVideo(), daysLeft: Trash.daysLeft });
}
TrashView.init({
  onRestore: (id) => restoreFromTrash(id, false),
  // 完全に削除（取り消せない。trashView.js で2回押してもらう）
  onPurge(id) {
    saved(Trash.remove(id));
    syncTrash();
  },
});

Tabs.init();

Backup.init({
  getData: () => Matches.exportData(),
  onLoad(data) {
    const result = Matches.importData(data, Rules.upgrade);
    if (!result) { alert('このファイルは読み込めません。書き出した記録のファイルを選んでください'); return; }
    saved(result.ok);
    syncClips(Clips.currentKey()); // 動画が増えたかもしれないので並びを取り直す（今の動画はそのまま）
    refresh();
    alert('読み込みました（増えた記録：' + result.added + '件）');
  },
});
StatsView.init({
  onScopeChange: refresh,
  // いちばん多い失点（weakness.js）の［これを練習する］：テーマを決めて、集計の上のテーマの欄を見せる
  onPickTheme(line) {
    saved(Theme.set(line.choice, line.theme));
    ThemeView.markJustSet();
    refresh();
    ThemeView.reveal();
  },
  // 集計の棒を押したら、その場面だけに絞り込んで、すぐに順に再生する（動画まで移動）
  //   動画がまだ選ばれていないときは、絞り込んだ記録一覧を見せる
  onSelect(choice) {
    Playlist.stop();
    RecordFilter.set(Stats.filterFor(choice, { zoneOf: Rules.zone }), choice.description);
    Tabs.select('list');
    refresh();
    if (!playFiltered()) RecordFilter.reveal();
  },
});

RecordFilter.init({
  onClear() {
    Playlist.stop();
    RecordFilter.clear();
    refresh();
  },
  // 絞り込んだ場面を順に再生（再生中にもう一度押すと止める）
  onPlay() {
    if (Playlist.isPlaying()) { Playlist.stop(); return; }
    playFiltered();
  },
});

// 絞り込んだ場面を順に再生する。流せたら true（集計の棒と「▶ 順に再生」の両方から使う）
function playFiltered() {
  const ok = Playlist.play(RecordFilter.apply(Matches.records()));
  if (!ok) alert('この場面の動画がまだ選ばれていません。「動画を選ぶ」で選んでください');
  else Player.reveal(); // 始めたときだけ動画まで移動（途中で一覧を見ても引き戻さない）
  refresh();
  return ok;
}

Playlist.init({
  start: playRecord,
  now: Player.currentTime,
  ended: Player.isEnded,
  pause: Player.pause,
  onChange: refresh,
  // 最後まで流し終えたら、始めた所（集計の、押した棒・文のあたり）に戻る
  //   記録一覧の絞り込みは残すので、あとで1件ずつ見直せる
  onFinished() {
    Tabs.select('stats');
    refresh();
    StatsView.revealPicked();
  },
});

MatchPicker.init((id) => {
  Playlist.stop();
  saved(Matches.select(id));
  syncClips();
  refresh();
});

// ホームにもどる：動画を閉じて、どの試合も選んでいない状態（起動したときと同じ。前の試合の一覧）にする
//   スマホでは、ほかのアプリから戻ってもページが読み込み直されず、前の試合が開いたままのことがあるため
function goHome() {
  if (RecordDialog.hasDraft() && !confirm('入力途中の記録をやめて、ホームにもどりますか？')) return;
  RecordDialog.discard();
  Playlist.stop();
  if (FocusMode.isOn()) FocusMode.exit();
  saved(Matches.select(null));
  StepGuide.skipVideoStep(); // 結果を見たくてもどったので、「動画を選ぶ」の案内はかぶせない
  syncClips(); // 今の試合の動画がなくなるので、動画も閉じる
  FinishView.hideDone();
  refresh();
  window.scrollTo(0, 0);
}
document.getElementById('backToListBtn').onclick = goHome;

// コート図の向き（縦／横、自分をどちら側に置くか）
const courtView = CourtView.init({
  onOrientation: (view) => { Court.setView(view); syncPrep(); },
  onSidePressed: setMeSide,
  onRemoveChange(index) {
    saved(Matches.removeSideChange(Clips.currentKey(), index));
    syncSide(true);
    syncGuide();
  },
});

// 「自分：上／下（横なら左／右）」を押したら、今の動画の今の時間をコートチェンジとして覚える
function setMeSide(side) {
  const key = Clips.currentKey();
  if (key) saved(Matches.setSide(key, Player.currentTime(), side));
  else CourtView.showSide(side); // 動画がないときは、向きを変えるだけ
  syncSide(true);
  syncGuide();
}
// ラリーの印：今の時間に印を付ける／前・次のラリーの始まりへ飛ぶ／印を消す
RallyNav.init({
  onMark() {
    const key = Clips.currentKey();
    if (!key) return;
    saved(Matches.addRallyStart(key, Player.currentTime()));
    syncRally();
    syncGuide();
  },
  onJump(time) {
    Playlist.stop();
    Player.seekAndPlay(time);
  },
  onRemove(index) {
    if (!confirm('このラリーの印を消しますか？')) return;
    saved(Matches.removeRallyStart(Clips.currentKey(), index));
    syncRally();
    syncGuide();
  },
  onCutScan: cutScan,
  onCutScanStop: stopScan,
  starts: () => (Clips.currentKey() ? Matches.rallyStarts(Clips.currentKey()) : []),
  now: Player.currentTime,
});

// 検出をやめる（手前の画面の［やめる］と、ラリーの印の所の「やめる」）
function stopScan() {
  FrameScan.stop();
}

// 検出中の画面：［やめる］で止める。結果を見て閉じたら、手順の案内の続きを出す
ScanView.init({ onStop: stopScan, closed: syncGuide });

// つなぎ目で区切る：切り取ってつないだ動画のつなぎ目を探し、各ラリーの始まりに印を付ける
//   「つなぎ目で区切る」のほか、手順の案内の「はい → 自動で区切る」からも使う
function cutScan() {
  const key = Clips.currentKey();
  const url = Player.sourceUrl();
  if (!key || !url) return;
  const opt = Settings.cutDetect;
  // 検出中は手前の画面に出す（ほかのアプリに切り替えないよう伝える）
  const minutes = Math.max(1, Math.round(Player.duration() / opt.scanRate / 60));
  const progress = (p) => ScanView.progress(p, 'ほかのアプリに切り替えず、この画面のまま待ってください（' + minutes + '分ほど）');
  // 結果は手前の画面と、ラリーの印の所の両方に出す（あとから見返せるように）
  const finish = (heading, text) => { ScanView.done(heading, text); RallyNav.showScan(text, false); };
  RallyNav.showScan('', true);
  progress(0);
  FrameScan.scan(url, opt.scanRate, progress).then((changes) => {
    if (!changes) { RallyNav.showScan('', false); ScanView.hide(); return; } // やめた
    const cuts = CutDetect.findCuts(changes, opt);
    if (cuts.length === 0) {
      finish('ラリーが見つかりませんでした', 'ラリーの場面だけをつないだ動画ではないかもしれません。ラリーの始まりで「＋ ラリー開始」を押すと、自分で印を付けられます');
      return;
    }
    // 最初のラリーは動画の始まりから。あとはつなぎ目ごとに1本
    const starts = [0].concat(cuts);
    let ok = true;
    // すでに印があれば、置き換えるか聞く（何度も押したとき、印が二重にならないように）
    const existing = Matches.rallyStarts(key).length;
    if (existing > 0 && confirm('今ある印（' + existing + '個）を消して、つなぎ目の印（' + starts.length +
      '個）に置き換えますか？\n\nキャンセルすると、今の印は残して、足りない所にだけ足します。')) {
      ok = Matches.clearRallyStarts(key);
    }
    const before = Matches.rallyStarts(key).length;
    starts.forEach((t) => { ok = Matches.addRallyStart(key, t); });
    saved(ok);
    const added = Matches.rallyStarts(key).length - before;
    finish(starts.length + '本のラリーが見つかりました', added +
      '個の印を付けました。違う所があれば「印の一覧」の「削除」で消せます');
    syncRally();
  }).catch((err) => {
    finish('ラリーを探せませんでした', err.message);
  });
}

// 再生位置が変わったら、その時間の向きに合わせる（巻き戻したときも自動で戻る）
Player.onTimeChange(() => { syncSide(); syncMemo(); syncRally(); });

// 「ここで記録 ↓」：シャトルが落ちた瞬間に押すと、止めてコート図まで移動する（あとはコートをタップするだけ）
//   保存すると、今までどおり動画の所に戻って続きを再生する
//   全画面で押したときは、全画面を抜けてコート図へ行き、保存したら全画面に戻る
//   記録の準備をした動画（コートの向き「縦」）では、コート図へは行かず、その場で動画の上の落ちた所をタップしてもらう（全画面のままでもいい）
document.getElementById('recordHereBtn').onclick = () => {
  if (!Player.hasVideo()) { alert('先に動画を選んでください'); return; }
  Player.pause();
  const key = Clips.currentKey();
  const calib = Matches.calibOf(key);
  if (calib && CourtView.get().orientation === 'vertical') {
    if (!FocusMode.isOn()) Player.reveal();
    // タップした所に赤い点を出し、少し見せてから記録画面を開く（どこを押したか分かるように）
    VideoTap.start((imgPt) => {
      LandingMark.show(imgPt);
      setTimeout(() => recordAt(courtFromVideo(calib, key, imgPt)), Settings.landingMarkDelayMs);
    });
    return;
  }
  if (FocusMode.isOn()) { FocusMode.exit(); backToFocus = true; }
  Court.reveal();
};

// 動画の上の位置（動画の元のピクセル）→ コート図の位置（メートル、自分が y>0）
//   準備はカメラから見た向き（手前が y>0）。その時間に自分が上（奥）にいるなら、向きをひっくり返す
function courtFromVideo(calib, key, imgPt) {
  const H = Homography.compute(calib.img, calib.court);
  const [x, y] = Homography.apply(H, imgPt);
  const side = Matches.sideAt(key, Player.currentTime(), CourtView.get().meSide); // 縦：right＝下（手前）、left＝上（奥）
  return side === 'right' ? [x, y] : [Settings.court.width - x, -y];
}

// その位置で記録画面を開く（コート図をタップしたときと同じ）
function recordAt([x, y]) {
  if (!Player.isPaused()) Player.pause();
  RecordDialog.open(Player.currentTime(), x, y, { videoKey: Clips.currentKey() });
}
VideoTap.init({ onCancel: () => {} });

// 全画面モード：動画と操作ボタンだけを画面いっぱいに出す（focusMode.js）
//   backToFocus：記録を保存したら全画面に戻るか。「✕ 全画面をやめる」や記録の「やめる」で取り消す（行ったり来たりが止まらないように）
let backToFocus = false;
FocusMode.init({ onExit: () => { backToFocus = false; } });
document.getElementById('fullscreenBtn').onclick = () => { if (Player.hasVideo()) FocusMode.enter(); };

// 記録の準備：動画の上でコートの四隅をタップする画面を開く（prepView.js）。結果は動画ごとに覚える
PrepView.init({
  onDone(result) {
    saved(Matches.setCalib(Clips.currentKey(), result));
    syncPrep();
  },
  onClose: syncGuide, // 閉じたら、手順の案内の続きを出す
});
function openPrep() {
  if (!Player.hasVideo() || CourtView.get().orientation === 'horizontal') return;
  Player.pause();
  if (FocusMode.isOn()) FocusMode.exit();
  PrepView.open(Player.sourceUrl(), Player.currentTime());
}
document.getElementById('prepBtn').onclick = openPrep;

// 動画を選んで最初に「▶ 再生」を押したときだけ、自動で全画面にする（settings.js の autoFullscreenOnFirstPlay）
//   2回目からは自動にしない（止めて1コマ送りで確かめてから再生し直すたびに全画面になると邪魔なため）
let firstPlayDone = false;
document.getElementById('playBtn').addEventListener('click', () => {
  if (VideoTap.isActive()) VideoTap.stop(); // 落ちた所のタップを待っている間に再生したら、待つのをやめる
  LandingMark.hide(); // 再生したら、落ちた所の赤い点は消す
  if (!Player.hasVideo() || Player.isPaused()) return; // 止めたときは何もしない
  if (!firstPlayDone && Settings.autoFullscreenOnFirstPlay) {
    firstPlayDone = true;
    if (!FocusMode.isOn()) FocusMode.enter();
    return;
  }
  // 再生を始めたら、動画が見える所に戻る（5秒送りや1コマ送り、「ここで記録」の押し間違いのあとでも）
  //   全画面から「ここで記録」で抜けてきた途中なら全画面に戻る。そうでなければ、動画が画面の外のときだけ動画まで戻る
  if (backToFocus) { backToFocus = false; FocusMode.enter(); return; }
  if (!FocusMode.isOn() && !Player.isInView()) Player.reveal();
});

// 動画の最後まで来たら知らせる（endNotice.js）。気づかずに ▶ を押して、また最初から見てしまわないように
//   「順に再生」の途中は、次の場面へ自動で移るので出さない。再生したり位置を動かしたりしたら消す
EndNotice.init({
  onNext: () => document.getElementById('nextClipBtn').click(),
  onFinish: () => document.getElementById('finishBtn').click(),
});
const videoEl = document.getElementById('video');
videoEl.addEventListener('ended', () => {
  if (Playlist.isPlaying()) return;
  const next = document.getElementById('nextClipBtn');
  EndNotice.show({ hasNext: !document.getElementById('clipNav').hidden && !next.disabled, count: Matches.records().length });
});
['play', 'seeking', 'emptied'].forEach((t) => videoEl.addEventListener(t, EndNotice.hide));

Court.init((x, y) => {
  if (!Player.hasVideo()) { alert('先に動画を選んでください'); return; }
  // 再生中にタップしたら、その場で止めて記録する（「止めてから」と覚えておかなくていいように）
  if (!Player.isPaused()) Player.pause();
  RecordDialog.open(Player.currentTime(), x, y, { videoKey: Clips.currentKey() });
}, courtView);

// 記録画面の［🎤 声で選ぶ］：聞き取った文からボタンを選ぶ（当てはめ方は voiceParse.js）
VoiceInput.init({
  onHeard(texts) {
    const r = VoiceParse.best(texts, RecordDialog.current(), Rules);
    RecordDialog.apply(r.values);
    return r.picked;
  },
});

RecordDialog.init({
  missingItems: Rules.missingItems,
  inactiveKeys: Rules.inactiveKeys,
  choicesFor: Rules.choicesFor,
  invalidKeys: Rules.invalidKeys,
  onSave(record) {
    LandingMark.hide();
    // 直した記録（id がある）は上書きするだけ。再生はしない
    if (record.id) {
      saved(Matches.updateRecord(record));
      markChanged();
      refresh();
      return;
    }
    // どの動画の記録か（コートをタップしたときの動画。open で入れてある）
    record.videoKey = record.videoKey || Clips.currentKey();
    saved(Matches.addRecord(record));
    markChanged();
    FinishView.hideDone(); // 記録を続けたら「保存しました」は消す
    refresh();
    // 記録したら、動画に戻って次を見る。次のラリーの印があればそこへ飛び、なければ続きを再生する
    //   ラリーの印を隠しているときは、見えない印へ飛ばない（続きを再生する）
    //   全画面から記録しに来たときは、全画面に戻る
    if (backToFocus) { backToFocus = false; FocusMode.enter(); } else Player.reveal();
    const next = Settings.showRallyTools ? RallyNav.nextStart(Matches.rallyStarts(record.videoKey), record.time) : null;
    if (next !== null && record.videoKey === Clips.currentKey()) Player.seekAndPlay(next);
    else Player.play();
  },
  // 記録の「やめる」：全画面には戻らない（ここで抜けられるように）
  onCancel: () => { backToFocus = false; LandingMark.hide(); },
  // 「記録の続きに戻る」：見直しでどこまで動かしていても、記録しようとした時点に動画を戻す（保存したら、そこから続きを流す）
  //   全画面で見直していたら、「ここで記録」と同じく全画面を抜けて記録画面を出し、保存したら全画面に戻る
  onResume(draft) {
    Playlist.stop();
    Player.pause();
    if (draft.videoKey && draft.videoKey !== Clips.currentKey()) Clips.show(draft.videoKey);
    Player.seekTo(draft.time);
    if (FocusMode.isOn()) { FocusMode.exit(); backToFocus = true; }
  },
  // 「動画を見直す」：入力は残したまま、動画が見える所まで動かす
  //   直している記録なら、その場面を流して確認できるようにする
  onReview(draft) {
    if (draft.id) { Playlist.stop(); playRecord(draft); }
    Player.reveal();
    LandingMark.place();
  },
});

RecordList.init({
  scoreOf: Rules.score,
  setupByOf: Rules.sweetBallBy,
  zoneOf: Rules.zone,
  videoNumberOf: (record) => Matches.videoNumber(record),
  isPlayable: (record) => (record.videoKey ? Clips.has(record.videoKey) : Player.hasVideo()),
  onSelect(record) {
    Playlist.stop(); // 1件を選んだら、順に再生はやめる
    if (playRecord(record)) { Player.reveal(); return; }
    // 流せなかった理由を伝える（その動画が選ばれていない／動画がない）
    const no = Matches.videoNumber(record);
    if (record.videoKey) alert((no ? '動画' + no : 'この記録の動画') + 'がまだ選ばれていません。「動画を選ぶ」で選んでください');
    else alert('先に動画を選んでください');
  },
  onEdit(record) {
    // 見直し中の記録があるときは、黙って消さずに確かめる
    if (RecordDialog.hasDraft() && !confirm('入力途中の記録をやめて、この記録を直しますか？')) return;
    Playlist.stop();
    Player.pause();
    RecordDialog.edit(record);
  },
  // 記録を1件消す。確認は出さず、元に戻せるようにする（最近削除した項目へ）
  onDelete(record) {
    const matchName = currentMatchName();
    const { ok, removed } = Matches.removeRecord(record.id);
    saved(ok);
    if (!removed) return;
    markChanged();
    refresh();
    const what = [record.player, record.shot].filter(Boolean).join(' ');
    trashAndOffer({ kind: 'record', label: '記録（' + Player.formatTime(record.time) + (what ? ' ' + what : '') + '）', matchName, payload: removed });
  },
});

// 手順の案内のボタン（文と並びは stepGuideData.js）
StepGuide.init((button) => {
  if (button.action === 'chooseVideo') document.getElementById('fileInput').click();
  if (button.action === 'pastMatches') PastMatches.reveal(); // 前の試合の一覧まで動かす
  if (button.action === 'sample') Sample.load();
  if (button.action === 'autoRally') cutScan();
  if (button.action === 'orientation') CourtView.setOrientation(button.orientation);
  if (button.action === 'side') {
    CourtView.setOrientation(button.orientation);
    setMeSide(button.side);
  }
  if (button.action === 'prepMethod') openPrep(); // 記録のしかた：動画の上 → 記録の準備の画面を開く
  if (button.action === 'refresh') syncGuide();
  document.getElementById('showGuideBtn').hidden = !StepGuide.isOff();
});
// 「次から案内を出さない」を選んだあとでも、ここからまた出せる
document.getElementById('showGuideBtn').hidden = !StepGuide.isOff();
document.getElementById('showGuideBtn').onclick = () => StepGuide.turnOn();

// しばらくほかのアプリを使ってから戻ってきたら、起動したときと同じ状態（試合を選んでいない）からやり直す
//   入力途中の記録や、ラリーを探している最中は、消えないようにやり直さない
ResumeReset.init({
  minutes: Settings.resumeResetMinutes,
  canReset: () => !RecordDialog.hasDraft() && !FrameScan.isRunning() && !PrepView.isOpen(),
  onReset: () => location.reload(),
});

// 前の試合を開く（pastMatches.js）
PastMatches.init({
  // 一覧の試合を押したら、その試合に切り替える（動画がなくても集計と記録一覧は見られる）
  onOpen(id) {
    Playlist.stop();
    saved(Matches.select(id));
    syncClips();
    refresh();
  },
  onChoose: () => document.getElementById('fileInput').click(),
  onRename: (id, name) => RenameView.open(id, name),
  // 記録をおわって閉じた動画を、また開く
  onResume: resumeRecording,
  // 試合を消す。確認は出さず、元に戻せるようにする（最近削除した項目へ）
  onDelete(id, name) {
    Playlist.stop();
    const count = (Matches.list().find((m) => m.id === id) || {}).count || 0;
    const { ok, removed } = Matches.removeMatch(id);
    saved(ok);
    if (!removed) return;
    if (removed.wasCurrent) syncClips();
    refresh();
    trashAndOffer({ kind: 'match', label: '試合「' + name + '」' + (count > 0 ? '（記録' + count + '件）' : ''), payload: removed });
  },
  onStats() {
    Tabs.select('stats');
    document.querySelector('.list-card').scrollIntoView({ block: 'start' });
  },
});

// 試合の名前を変える（前の試合の一覧から。動画を開かなくてもいい）
RenameView.init({
  onSave(id, name) {
    saved(Matches.rename(name, id));
    refresh();
  },
});

// 動画の見た目（小さな画像と長さ）を、最初に少し再生・移動したときに1回だけ覚える
//   前の試合の一覧で「どの動画を選べばいいか」を見せるため（ファイル名は使う人に分からない）
const mainVideo = document.getElementById('video');
function rememberLook() {
  const key = Clips.currentKey();
  if (!key || !Player.hasVideo() || mainVideo.currentTime < Settings.thumbnail.atSeconds || Matches.hasVideoLook(key)) return;
  const thumb = Thumbnail.capture(mainVideo);
  if (thumb) saved(Matches.setVideoLook(key, { thumb, duration: mainVideo.duration || null }));
}
['timeupdate', 'seeked'].forEach((t) => mainVideo.addEventListener(t, rememberLook));

// 記録をおわる：試合名を付けて保存し、集計を見せる（記録そのものは1点ごとに保存ずみ）
document.getElementById('finishBtn').onclick = () => {
  const info = Matches.currentInfo();
  if (!info) return;
  Player.pause();
  if (FocusMode.isOn()) FocusMode.exit();
  const records = Matches.records();
  FinishView.open(info, {
    total: records.length,
    points: records.filter((r) => Rules.score(r) === '得点').length,
    losses: records.filter((r) => Rules.score(r) === '失点').length,
  }, coverOfCurrent());
};
// 今の試合の、一覧に出している画像（自分で選んだ画像、なければ動画の画像）
function coverOfCurrent() {
  const m = Matches.history().find((x) => x.id === Matches.currentId());
  if (!m) return null;
  return m.cover || (m.videos.find((v) => v.thumb) || {}).thumb || null;
}
FinishView.init({
  // 今の場面を一覧の画像にする
  onCover() {
    const thumb = Thumbnail.capture(mainVideo);
    if (thumb) saved(Matches.setCover(thumb));
    return thumb;
  },
  onSave(name) {
    saved(Matches.rename(name));
    changedMatchId = null; // 保存したので、また記録を変えるまで［記録をおわる］は出さない
    Playlist.stop();
    // 動画を閉じる：そのまま ▶ を押して、おわった試合に記録を足してしまわないように
    //   続きを記録するときは、前の試合の所の［続きを記録する］で選び直さずに開ける
    const key = Clips.currentKey();
    if (key) {
      closedAfterFinish = { matchId: Matches.currentId(), key };
      StepGuide.skipVideoStep(); // 結果を見るために閉じたので、「動画を選ぶ」の案内はかぶせない
      Clips.close();
    }
    refresh();
    // 次にすることを選んでもらう（集計を見る／続きを記録する／ホームにもどる）。しばらく書き出していなければ、すすめる
    FinishView.showFinished(name, Matches.records().length, canResume(), Backup.daysSinceExport());
    Store.askToKeep();
  },
  onStats() {
    Tabs.select('stats');
    FinishView.showDone(Matches.currentInfo() ? Matches.currentInfo().name : '');
    document.querySelector('.list-card').scrollIntoView({ block: 'start' });
  },
  onResume: resumeRecording,
  onHome: goHome,
  onExport: Backup.exportNow,
});

// 「サンプルで試す」：サンプルの試合に記録とラリーの印がまだなければ入れる（中身は sampleData.js）
Sample.init({
  // 押したらすぐ、案内の画面に読み込み中の様子を出す（約8MBあり、すぐには終わらないため）
  onStart: () => { if (!StepGuide.isOff()) StepGuide.showNotice(StepGuideData.sampleLoading.text(0), 0); },
  onProgress: (p) => { if (!StepGuide.isOff()) StepGuide.showNotice(StepGuideData.sampleLoading.text(p), p); },
  onError: () => {
    if (StepGuide.isOff()) alert(StepGuideData.sampleLoading.error);
    else StepGuide.showNotice(StepGuideData.sampleLoading.error, null, true);
  },
  onLoaded() {
    const key = Clips.currentKey();
    if (!key) return;
    let ok = true;
    // 前に試した記録や印が残っていれば、消して最初から始めるか聞く（サンプルの動画の分だけ消す）
    const tried = Matches.records().some((r) => r.videoKey === key) || Matches.rallyStarts(key).length > 0 || !!Matches.calibOf(key);
    if (tried && confirm('前に試した記録が残っています。消して最初から始めますか？')) {
      ok = Matches.clearVideoData(key);
      StepGuide.forget(key); // 手順の案内も最初から
    }
    if (Matches.records().length === 0) {
      SampleData.records.forEach((r) => {
        ok = Matches.addRecord(Object.assign({ course: null, winType: null, missType: null, cause: null,
          setupShot: null, memo: null }, r, { videoKey: key }));
      });
    }
    SampleData.rallies.forEach((t) => { ok = Matches.addRallyStart(key, t); });
    saved(ok);
    refresh();
  },
});

syncClips();
refresh();
