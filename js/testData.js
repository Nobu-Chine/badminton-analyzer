// テスト用の入口（testMode.js。アドレスの最後に ?test）で、最初から入れておく試合。動作確認したい場面を増やすときは、ここだけ直す。
// 本物の記録とは別の保存場所に入る。
// 「前の試合の課題」（前の試合でいちばん多かった失点の原因。progress.js）が、試合ごとに 減った・同じくらい・増えた・比べない の全部が出る。
//   テスト1：いちばん多い原因は「甘い球を上げた」38%（前の試合がないので比べない）
//   テスト2：課題「甘い球を上げた」38% → 20%（減った。いちばん多いのは「動きが遅れた」33%）
//   テスト3：課題「動きが遅れた」33% → 33%（同じくらい）/ テスト4：課題「動きが遅れた」33% → 63%（増えた）
//   テスト5：失点4点（少ないので比べない）
//   date：試合の日（一覧の並びと、棒の下の日付に使う）
//   records：1点ずつ。書いていない項目は空になる。位置はメートル（x：コートの幅 0〜5.18、y：ネットが 0、自分のコートがプラス）
const TestData = {
  bannerText: 'テスト用のデータを表示中（本物の記録とは別）',
  emptyDiaryLabel: '日記を空にして試す', // 日記のページだけ。初めての人の画面を確かめる

  matches: [
    {
      key: '1', name: 'テスト1（最初の試合）', date: '2026-11-22T10:00:00+09:00',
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
      key: '2', name: 'テスト2（減った）', date: '2026-11-29T10:00:00+09:00',
      records: [
        // 失点：甘い球を上げた（3点。テスト1より減った）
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
    // ここから下は、上の試合の記録を使い回す（sameAs：同じ記録 / take：最初の何点だけ）
    { key: '3', name: 'テスト3（同じくらい）', date: '2026-12-06T10:00:00+09:00', sameAs: '2' },
    { key: '4', name: 'テスト4（増えた）', date: '2026-12-09T10:00:00+09:00', sameAs: '2', take: 8 }, // 甘い球3点・動きが遅れた5点だけ
    { key: '5', name: 'テスト5（失点4点・比べない）', date: '2026-12-11T10:00:00+09:00', sameAs: '1', take: 4 },
  ],

  // 練習日記（diary.html）。daysAgo：今日から何日前か（開いた日に合わせて日付を決める）
  //   今日の日記は入れない（今日を書くと、1日前の目標が「前の練習の目標」に出る）
  //   PDCA は 13日前〜1日前の7日で7周（前の目標をふり返り、次の目標を決めた日）
  //   目標のふり返りで、全部の出方が見られるように：
  //     「前傾姿勢を意識する」3回・できた 0（少し 2）→「目標を小さく分けてみる」
  //     「シャトルの下に早く入る」2回・続けてできた →「できるようになった」
  //     「スマッシュのあと…」2回・2回とも忘れていた →「もっと短い言葉にしてみる」
  //     「ロブを打ったらすぐ真ん中に戻る」1回・まだふり返っていない
  diary: [
    { daysAgo: 1, menus: ['ステップワーク', '縄跳び', '基礎打ち', 'ノック', 'ゲーム練習'],
      reflections: { advice: '先生に「ラケットを早く上げる」と言われた', good: 'ノックで前の球に早く届いた',
        bad: 'ゲームでロブが浅くなって、打たれてしまう' },
      action: 'ロブを打ったあとに見送ってしまう。打ったらすぐ足を動かして真ん中に戻れば、次の球に間に合う',
      goal: 'ロブを打ったらすぐ真ん中に戻る',
      check: { goal: '前傾姿勢を意識する', remembered: true, done: '少しできた', why: 'ゲームになると、打つことに夢中で忘れる' } },
    { daysAgo: 3, menus: ['シャトルラン', 'インターバル', '素振り', 'パターン練習', '階段ダッシュ'],
      reflections: { good: 'インターバルを最後まで同じペースで走れた\nゲーム練習で先輩から1ゲーム取れた',
        bad: 'オールロングで、後ろの球を奥まで返せない' },
      goal: '前傾姿勢を意識する',
      check: { goal: '前傾姿勢を意識する', remembered: true, done: '少しできた' } },
    { daysAgo: 5, menus: ['ステップワーク', '基礎打ち', 'ゲーム練習'],
      reflections: { bad: '疲れると体が起きてしまう' },
      action: '疲れてくると構えが高くなる。ひざを曲げて、ラケットを前に出しておく',
      goal: '前傾姿勢を意識する',
      check: { goal: '前傾姿勢を意識する', remembered: false, done: null, why: '朝練のあと、すぐ授業で考えるひまがなかった' } },
    { daysAgo: 7, reflections: { advice: '構えたときに体が起きている' },
      goal: '前傾姿勢を意識する',
      check: { goal: 'シャトルの下に早く入る', remembered: true, done: 'できた', why: '1歩目を早く出すと、自然に下に入れた' } },
    { daysAgo: 9, goal: 'シャトルの下に早く入る',
      check: { goal: 'シャトルの下に早く入る', remembered: true, done: 'できた' } },
    { daysAgo: 11, goal: 'シャトルの下に早く入る',
      check: { goal: 'スマッシュのあとラケットを下げずに次の球にすぐ構える', remembered: false, done: null } },
    { daysAgo: 13, goal: 'スマッシュのあとラケットを下げずに次の球にすぐ構える',
      check: { goal: 'スマッシュのあとラケットを下げずに次の球にすぐ構える', remembered: false, done: null } },
    { daysAgo: 15, reflections: { bad: 'スマッシュのあと、次の球に間に合わない' },
      goal: 'スマッシュのあとラケットを下げずに次の球にすぐ構える' },
  ],
  diaryExtraMenus: ['階段ダッシュ'],
};
