// 動きの調整値。数字を変えるときは、このファイルだけ直せばいい。
const Settings = {
  // 一覧から再生するとき、記録した時間の何秒前から流すか（ラリーの流れを見るため）
  replayLeadSeconds: 3,
  // 「順に再生」で、記録した時間の何秒後まで流してから次の場面に移るか
  replayTailSeconds: 1.5,

  // シングルスのコート寸法（m）。コート図と、落ちた場所の判定の両方で使う
  court: {
    width: 5.18,       // 幅
    half: 6.70,        // ネットからバックラインまで
    shortLine: 1.98,   // ネットからショートサービスラインまで
  },

  // 落ちた場所の分け方
  //   ネット前：ネットからショートサービスラインまで
  //   コート奥：後ろの 1/4
  backZoneRatio: 0.25,

  // 集計のいちばん上の「弱点のひとこと」（weakness.js）
  weakness: {
    minLosses: 3, // 失点がこれだけたまったら出す（少ないと、たまたまの1点で決めつけてしまうため）
    minCount: 2,  // 1つの文にするのに必要な回数（1回だけのものは傾向とみなさない）
  },

  // 動画を選んで最初に「▶ 再生」を押したとき、自動で全画面にするか（focusMode.js）。false で自動にしない
  autoFullscreenOnFirstPlay: true,

  // 記録画面の［🎤 声で選ぶ］を出すか（voiceInput.js）。false で出さない（12/10 いったん止めた。戻すときは true）
  voiceInput: false,

  // このアドレスの終わりで開いたら、?test がなくてもテスト用の入口にする（testMode.js）
  //   Vercel のプレビュー（PR ごとのアドレス）。メールの［Preview］から開くと ?test が付かないため
  //   本番（badminton-analyzer-delta.vercel.app）はこの形ではないので、本物の記録のまま
  previewHostEnd: '-nobu-chines-projects.vercel.app',

  // 練習日記の「やった練習」（メニューのボタン）を出すか（diaryForm.js / diaryList.js）。false で出さない
  //   12/15 隠した：メニューは毎日ほぼ同じで、記録しても気づきが生まれにくいため。戻すときは true（書いた記録は残っている）
  diaryMenus: false,

  // YouTube のリンクを貼って動画を開く（試作 12/20。youtubeLink.js・ytMedia.js・youtubeOpen.js）。限定公開の動画で分析したいという声から
  //   記録の準備（四隅）・小さな画像の読み取りはまだできない。やめるときは false（記録は残る）
  youtubeLink: true,
  // YouTube の動画が縦長かを、小さな画像（480×360）から見分ける目安（youtubeShape.js）。縦長なら縦の枠で出す
  //   左右で同じ位置の縦の線が、ほかの所の edgeRatio 倍くっきりしていて、上から下までの straight の割合でまっすぐ続いていたら縦長
  //   試したら：くっきり具合は縦長 13倍〜・横長 2.4倍以下、まっすぐ続く割合は縦長 0.41〜・横長 0.2以下（12/20）
  youtubeShape: { edgeRatio: 6, straight: 0.3, minDiff: 6, searchFrom: 60, searchTo: 200, skipRows: 50 },

  // 練習日記の印（レベル。diaryLevel.js）：PDCA を回した数（周）が from 以上になると、その印になる（12/20）
  //   書いたことを知らせる文に足して、選手同士の励みにする。段階を増やす・変えるときはここだけ直す
  diaryLevels: [
    { from: 0, mark: '🌱' },
    { from: 5, mark: '🥉' },
    { from: 15, mark: '🥈' },
    { from: 30, mark: '🥇' },
    { from: 50, mark: '🏆' },
  ],

  // 練習日記の目標のふり返り（goalStats.js）
  goalStats: {
    recentCount: 6,      // 目標の欄の下に出す「前に立てた目標」のボタンの数
    improvedStreak: 2,   // 続けてこの回数「できた」なら「できるようになった」
    splitMinSet: 3,      // 同じ目標をこの回数以上立てていて、
    splitDoneRate: 0.34, // 「できた」がこの割合より少ないなら「小さく分けてみる」（目標が大きすぎるかもしれないため）
    shortenMinChecked: 2,      // 同じ目標をこの回数以上ふり返っていて、
    shortenRememberRate: 0.5,  // 「覚えていた」がこの割合より少ないなら「もっと短い言葉にしてみる」（練習中はスマホを見ないので、覚えられる短さに）
    rows: 8,             // ふり返りに出す目標の数（立てた回数の多い順）
    repeatFrom: 2,       // 前の目標をこの回数以上立てていたら、Check に「この目標は○回目」を出す（1回目は出しても気づきがないため）
  },

  // 前の試合の課題（progress.js）：前の試合でいちばん多かった失点の原因が、失点の何%かを前の試合と比べる
  theme: {
    minLosses: 5,   // 失点がこれだけない試合は比べない（少ないと、たまたまの1点で大きく動いてしまうため）
    samePoints: 5,  // 割合の差がこれ（%）より小さいときは「同じくらい」にする
    barCount: 5,    // 試合ごとの棒を、新しいほうから何試合まで出すか（themeView.js）
  },

  // 記録をおわったとき、最後に書き出してからこの日数たっていたら、書き出しをすすめる（finishView.js）
  backupRemindDays: 14,

  // 練習の後の通知（reminderCal.js・reminderView.js）：カレンダーに入れる毎週の予定（12/22）
  //   defaultTime：初めて開いたときの時刻 / minutes：予定の長さ（鳴るのは始まりのとき）
  //   show：出すか。12/22 に隠した（カレンダーに入れる流れが中学生には分かりにくい。使ってみた感想から）。仲間の「書いた」を合図にする形へ
  reminder: { show: false, defaultTime: '19:00', minutes: 10 },

  // チームの練習の日（0＝日〜6＝土）。この曜日に書いた日記は、知らせる文の1行目を変える（diaryMenus.js の shareTitleTeamDay。12/22）
  //   毎週月曜の練習の参加者は、かならず日記を書く運営にする予定。曜日を変えたら shareTitleTeamDay の言葉も変える
  teamPracticeDay: 1,

  // 「◀ ○秒」「○秒 ▶」で動く秒数（player.js）
  skipSeconds: 3,

  // スマホでほかのアプリに切り替えて、この分数より長くたってから戻ってきたら、起動したときと同じ
  // 「どの試合も選んでいない状態」からやり直す（resumeReset.js）。前の動画が開いたままだと、結果だけ見たいときに迷うため
  resumeResetMinutes: 30,
  // 動画の上で落ちた所をタップしたあと、赤い点を見せてから記録画面を開くまでの時間（ミリ秒）
  landingMarkDelayMs: 400,

  // 細かく確認するための再生操作（playbackTools.js）
  playbackRates: [1, 0.5, 0.25], // 速度の選択肢（1 が普通の速さ）
  // 下の再生の列の真ん中のバー。false：動画全体の再生位置のバー / true：前後数秒だけ動かす細かいバー
  //   細かいバーはあまり使わなかったので 12/05 から隠した（使ってみた感想から）。2〜3週間困らなければコードごと消す
  showFineSeek: false,
  fineSeekSeconds: 3,            // 細かいバーで動かせる幅（今の位置の前後 何秒）
  frameSeconds: 1 / 30,          // 「1コマ」で進む・戻る秒数（30コマ/秒の動画で1コマ）
  holdRepeatDelayMs: 400,        // 「1コマ」を押し続けたとき、続けて動き始めるまでの待ち（ミリ秒）
  holdRepeatIntervalMs: 100,     // 続けて動くときの間隔（ミリ秒）。100 で1秒に10コマ
  // 記録の準備の画面：画面の幅がこれより狭く、動画が縦長のときは、ボタンを動画の右に縦に並べる（prepView.js）
  prepSideMaxWidth: 600,

  // 前の試合の一覧に出す、動画の小さな画像（thumbnail.js）。この端末に保存するので小さくする（1枚数KB）
  //   atSeconds：この秒数より後のコマで撮る（始まりの真っ黒なコマを避けるため）
  thumbnail: { longSide: 160, quality: 0.6, atSeconds: 0.5 },
  // 前の試合を［削除］したあと、［元に戻す］を出しておく秒数（undoBar.js）
  undoSeconds: 8,
  // 消した試合・動画・記録を「最近削除した項目」に取っておく日数（trash.js）。過ぎたら自動で消す
  trashDays: 30,
};
