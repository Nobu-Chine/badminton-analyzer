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

  // YouTube に上げる（youtubeAuth.js / youtubeUpload.js / youtubeSync.js）
  youtube: {
    // Google Cloud で作ったログインの窓口（OAuth クライアント ID）。空のあいだは［YouTube に上げる］を出さない
    clientId: '277529996333-mj0q0307ols4nikr8m201jacft1fgddo.apps.googleusercontent.com',
    privacy: 'unlisted', // 限定公開（URL を知っている人だけが見られる。検索には出ない）
    categoryId: '17',    // YouTube のカテゴリ「スポーツ」
    chunkMB: 8,          // 1回に送る大きさ（MB）。途中で止まっても、この単位で続きから送れる
  },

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

  // ラリーの印（rallyNav.js）
  // 画面に出すか。false の間は「前のラリー／＋ ラリー開始／次のラリー」「ラリーを自動で見つける」「印の一覧」と
  // 手順の案内の「ラリーを見つける」を出さない（分析には必須ではないので、今は隠している。true で戻る）
  showRallyTools: false,
  rallyMinGap: 1,      // これより近い印は同じ印とみなす（秒）
  rallyBackSeconds: 1.5, // 「前のラリー」：ラリーの始まりからこれ以上たっていたら、今のラリーの始まりに戻る

  // つなぎ目で区切る（cutDetect.js / frameScan.js）。RallyShot などで切り取ってつないだ動画用
  cutDetect: {
    scanRate: 2,       // 解析のとき、動画を何倍速で流すか
    minChange: 0.007,  // 前のコマから、画面のこれだけの割合が変わったら候補（0.7%）
    ratio: 3.5,        // まわりのコマのふだんの変わり方より、何倍跳ねたらつなぎ目か
                       //   本物は6〜20倍（iPhone はコマの読み方の違いで弱めに出る）。切り取っていない動画の大きな動きは3.3倍ほど
    floor: 0.0007,     // ふだんの変わり方がこれより小さくても、これとして比べる（静止した画面で誤検出しないため）
    around: 12,        // ふだんの変わり方を見る範囲（前後のコマ数）
    minGap: 2,         // つなぎ目どうしの最小の間隔（秒）。ラリーはこれより短くならない
  },
};
