// 「サンプルで試す」の中身。差し替えるときは、このファイルと sample/ の動画だけ直せばいい。
// 今は練習で撮った26秒の動画（縦長・後ろから撮影。奥が自分、手前が相手。相手の方には了承を得ている）。
// 試合の動画がない人が、とりあえず画面と操作を確かめられるようにするためのもの。
// 位置はメートル（x：コートの幅 0〜5.18、y：ネットが 0、自分のコートがプラス・相手のコートがマイナス）
const SampleData = {
  url: 'sample/sample.mp4',
  fileName: 'サンプル動画.mp4',
  lastModified: 1795564800000, // 2026-11-25。いつ開いても同じ動画として扱うため固定

  // サンプルも、自分の動画と同じ手順の案内で進む（サンプルで覚えた操作が、そのまま自分の動画で使えるように）。
  // ここは、案内の各ステップに添える「サンプルのときの答え」と、最後の「記録する」に出すお題。
  //   キーは手順の案内のステップの id（stepGuideData.js）
  hints: {
    orientation: 'サンプルは「縦」（奥が自分、手前が相手）',
    side: 'サンプルは「上」',
    method: 'どちらでも試せます',
  },
  mission: '動画を見て、ラリーの最後の1球を記録してみましょう', // お題（「記録する」のステップで目立たせて出す）

  // 最初から入れておくラリーの印（秒）と記録。
  // 見る人に自分で操作（コートをタップして記録 など）を試してもらうため、今は空にしている。
  // 最初から入れたいときは、例のように書き足す。
  //   rallies: [3, 18, 33],
  //   records: [{ time: 12, x: 2.5, y: -7.0, player: '自分', shot: 'クリア', outcome: 'ミス',
  //               missType: 'バックアウト', cause: '余裕があったのにミスした', memo: 'クリアが長すぎた' }],
  rallies: [],
  records: [],

  // 見本の試合（動画なし・記録だけ）。［サンプルで試す］を押すと、前の試合の一覧に入る（sampleMatches.js が試合の形にする）。
  // 試合を撮らなくても、集計・弱点のひとこと・練習テーマ（前の試合と比べる）を試せるようにするため。
  // 見本は見本どうしでだけ比べる（自分の試合とは比べない。progress.js）。
  //   話の筋：1つ目は「甘い球を上げた」が失点16点のうち6点（38%）でいちばん多い → テーマにする
  //           → 2つ目は 15点のうち3点（20%）に減った。代わりに「動きが遅れた」がいちばん多くなる（次の弱点）
  //   date：試合の日（一覧の並びと「前の試合（11/22）」の日付に使う。自分の試合より前になるように古い日にしている）
  //   records：1点ずつ。書いていない項目は空になる。位置はメートル（上の説明と同じ。自分のコートがプラス）
  matches: [
    {
      key: '1', name: '見本の試合（1）', date: '2026-11-22T10:00:00+09:00',
      records: [
        // 失点：甘い球を上げた（6点）
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', cause: '甘い球を上げた', setupShot: 'ロブ', x: 4.2, y: 3.6 },
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '触ったが返せなかった', cause: '甘い球を上げた', setupShot: 'ロブ', x: 1.0, y: 4.0 },
        { player: '相手', shot: 'プッシュ', outcome: '決まった', winType: '取れなかった', cause: '甘い球を上げた', setupShot: 'ロブ', x: 3.8, y: 2.6 },
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', cause: '甘い球を上げた', setupShot: 'クリア', x: 4.5, y: 4.4 },
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', cause: '甘い球を上げた', setupShot: 'クリア', x: 0.7, y: 3.3 },
        { player: '相手', shot: 'プッシュ', outcome: '決まった', winType: '取れなかった', cause: '甘い球を上げた', setupShot: 'レシーブ', x: 1.6, y: 2.4 },
        // 失点：そのほか（10点）
        { player: '相手', shot: 'ドロップ', outcome: '決まった', winType: '取れなかった', cause: '動きが遅れた', x: 1.2, y: 1.1 },
        { player: '相手', shot: 'ドロップ', outcome: '決まった', winType: '取れなかった', cause: '動きが遅れた', x: 4.0, y: 1.4 },
        { player: '自分', shot: 'ロブ', outcome: 'ミス', missType: 'バックアウト', cause: '動きが遅れた', x: 2.4, y: -7.1 },
        { player: '自分', shot: 'クリア', outcome: 'ミス', missType: 'バックアウト', cause: '余裕があったのにミスした', x: 2.0, y: -7.2 },
        { player: '自分', shot: 'ドロップ', outcome: 'ミス', missType: 'ネットにかける', cause: '余裕があったのにミスした', x: 2.6, y: 0.2 },
        { player: '相手', shot: 'カット', outcome: '決まった', winType: '取れなかった', cause: '読みが外れた', x: 0.6, y: 2.2 },
        { player: '相手', shot: 'ドライブ', outcome: '決まった', winType: '取れなかった', cause: '読みが外れた', x: 4.7, y: 4.8 },
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '触ったが返せなかった', cause: '相手の球が良かった', x: 4.6, y: 5.2 },
        { player: '自分', shot: 'レシーブ', outcome: 'ミス', missType: 'ネットにかける', cause: '相手の球が良かった', x: 2.2, y: 0.3 },
        { player: '相手', shot: 'ドロップ', outcome: '決まった', winType: '取れなかった', cause: 'ネットインで仕方なかった', x: 2.9, y: 0.6 },
        // 得点（14点）
        { player: '自分', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', x: 4.4, y: -4.0 },
        { player: '自分', shot: 'スマッシュ', outcome: '決まった', winType: '触ったが返せなかった', x: 0.8, y: -3.4 },
        { player: '自分', shot: 'プッシュ', outcome: '決まった', winType: '取れなかった', x: 1.5, y: -2.3 },
        { player: '自分', shot: 'ドロップ', outcome: '決まった', winType: '取れなかった', x: 3.9, y: -1.2 },
        { player: '自分', shot: 'カット', outcome: '決まった', winType: '取れなかった', x: 0.9, y: -1.6 },
        { player: '自分', shot: 'クリア', outcome: '決まった', winType: '取れなかった', x: 4.6, y: -6.2 },
        { player: '自分', shot: 'プッシュ', outcome: '決まった', winType: '取れなかった', x: 3.6, y: -2.6 },
        { player: '相手', shot: 'クリア', outcome: 'ミス', missType: 'バックアウト', x: 2.5, y: 7.2 },
        { player: '相手', shot: 'ロブ', outcome: 'ミス', missType: 'バックアウト', x: 1.9, y: 7.1 },
        { player: '相手', shot: 'ドロップ', outcome: 'ミス', missType: 'ネットにかける', x: 2.7, y: -0.2 },
        { player: '相手', shot: 'レシーブ', outcome: 'ミス', missType: 'ネットにかける', x: 2.0, y: -0.3 },
        { player: '相手', shot: 'スマッシュ', outcome: 'ミス', missType: 'ネットにかける', x: 3.1, y: -0.2 },
        { player: '相手', shot: 'カット', outcome: 'ミス', missType: 'サイドアウト', x: -0.3, y: 2.4 },
        { player: '相手', shot: 'ドライブ', outcome: 'ミス', missType: 'サイドアウト', x: 5.5, y: 3.8 },
      ],
    },
    {
      key: '2', name: '見本の試合（2）', date: '2026-11-29T10:00:00+09:00',
      records: [
        // 失点：甘い球を上げた（3点。前の試合より減った）
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', cause: '甘い球を上げた', setupShot: 'ロブ', x: 4.3, y: 3.9 },
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '触ったが返せなかった', cause: '甘い球を上げた', setupShot: 'クリア', x: 0.9, y: 4.2 },
        { player: '相手', shot: 'プッシュ', outcome: '決まった', winType: '取れなかった', cause: '甘い球を上げた', setupShot: 'レシーブ', x: 3.7, y: 2.5 },
        // 失点：動きが遅れた（5点。いちばん多くなった＝次の弱点）
        { player: '相手', shot: 'ドロップ', outcome: '決まった', winType: '取れなかった', cause: '動きが遅れた', x: 1.1, y: 1.0 },
        { player: '相手', shot: 'ドロップ', outcome: '決まった', winType: '取れなかった', cause: '動きが遅れた', x: 4.1, y: 1.2 },
        { player: '相手', shot: 'カット', outcome: '決まった', winType: '取れなかった', cause: '動きが遅れた', x: 0.8, y: 1.7 },
        { player: '相手', shot: 'ドロップ', outcome: '決まった', winType: '触ったが返せなかった', cause: '動きが遅れた', x: 3.6, y: 0.9 },
        { player: '自分', shot: 'ロブ', outcome: 'ミス', missType: 'ネットにかける', cause: '動きが遅れた', x: 2.3, y: 0.2 },
        // 失点：そのほか（7点）
        { player: '自分', shot: 'クリア', outcome: 'ミス', missType: 'バックアウト', cause: '余裕があったのにミスした', x: 2.1, y: -7.2 },
        { player: '自分', shot: 'プッシュ', outcome: 'ミス', missType: 'ネットにかける', cause: '余裕があったのにミスした', x: 2.8, y: 0.2 },
        { player: '相手', shot: 'ドライブ', outcome: '決まった', winType: '取れなかった', cause: '読みが外れた', x: 4.8, y: 4.5 },
        { player: '相手', shot: 'カット', outcome: '決まった', winType: '取れなかった', cause: '読みが外れた', x: 0.5, y: 2.0 },
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', cause: '相手の球が良かった', x: 4.7, y: 5.0 },
        { player: '自分', shot: 'レシーブ', outcome: 'ミス', missType: 'サイドアウト', cause: '相手の球が良かった', x: 5.4, y: -3.0 },
        { player: '相手', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', cause: '球の選び方が悪かった', x: 0.6, y: 5.5 },
        // 得点（15点）
        { player: '自分', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', x: 4.5, y: -4.2 },
        { player: '自分', shot: 'スマッシュ', outcome: '決まった', winType: '取れなかった', x: 0.7, y: -3.8 },
        { player: '自分', shot: 'スマッシュ', outcome: '決まった', winType: '触ったが返せなかった', x: 2.6, y: -4.6 },
        { player: '自分', shot: 'プッシュ', outcome: '決まった', winType: '取れなかった', x: 1.4, y: -2.2 },
        { player: '自分', shot: 'プッシュ', outcome: '決まった', winType: '取れなかった', x: 3.8, y: -2.4 },
        { player: '自分', shot: 'ドロップ', outcome: '決まった', winType: '取れなかった', x: 4.0, y: -1.1 },
        { player: '自分', shot: 'カット', outcome: '決まった', winType: '取れなかった', x: 1.0, y: -1.5 },
        { player: '自分', shot: 'ドライブ', outcome: '決まった', winType: '取れなかった', x: 4.7, y: -4.9 },
        { player: '相手', shot: 'クリア', outcome: 'ミス', missType: 'バックアウト', x: 2.4, y: 7.2 },
        { player: '相手', shot: 'ロブ', outcome: 'ミス', missType: 'バックアウト', x: 2.0, y: 7.1 },
        { player: '相手', shot: 'ドロップ', outcome: 'ミス', missType: 'ネットにかける', x: 2.6, y: -0.2 },
        { player: '相手', shot: 'レシーブ', outcome: 'ミス', missType: 'ネットにかける', x: 2.2, y: -0.3 },
        { player: '相手', shot: 'カット', outcome: 'ミス', missType: 'ネットにかける', x: 3.0, y: -0.2 },
        { player: '相手', shot: 'ドライブ', outcome: 'ミス', missType: 'サイドアウト', x: 5.5, y: 4.0 },
        { player: '相手', shot: 'スマッシュ', outcome: 'ミス', missType: 'サイドアウト', x: -0.3, y: 3.2 },
      ],
    },
  ],
};
