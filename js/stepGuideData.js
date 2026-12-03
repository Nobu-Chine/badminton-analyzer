// 手順の案内（stepGuide.js）の文と並び。ステップを増やす・文を変えるときは、このファイルだけ直す。
// id は stepGuide.js が「済んだかどうか」を見分けるのに使う（video / ready / rally / orientation / side / method / record）。
// verticalOnly: true のステップは、コートの向きが「縦」のときだけ出す（横から撮った動画は記録の準備にまだ対応していないため）。
// number は並び順。同じ number は同じステップの続きとして出す（「ステップ 2／3」が2回）。
//   画面に出す番号と全体の数は、出すステップだけで数え直す（ラリーのステップを隠しても 1,2,3 になる）
// rallyTools: true のステップは、settings.js の showRallyTools が true のときだけ出す。
// buttons の action は main.js が受け取って、その操作をする。
const StepGuideData = {
  steps: [
    {
      id: 'video',
      number: 1,
      title: '動画を選ぶ',
      text: '試合の動画を選んでください',
      tip: '何本かに分けて撮った試合は、まとめて選べます',
      buttons: [
        { label: '動画を選ぶ', action: 'chooseVideo', main: true },
        // needs：その状態のときだけ出す（hasPast：前に記録した試合がある）
        { label: '前の試合の続きをする', action: 'pastMatches', needs: 'hasPast' },
        { label: 'サンプルで試す', action: 'sample' },
      ],
    },
    {
      // 前に使った動画を開いたとき（番号なし）。今の準備の中身は summary で出す
      id: 'ready',
      title: 'この動画は準備ができています',
      text: '前に設定した内容で記録を続けられます',
      buttons: [
        { label: 'このまま記録する', action: 'keep', main: true },
        { label: '準備をやり直す', action: 'redo' },
      ],
    },
    {
      id: 'rally',
      number: 2,
      rallyTools: true,
      title: '動画の中のラリーを見つける',
      // 何のためのステップか（質問の前に出す）
      lead: 'ラリー（1点ごとのやりとり）の始まりを見つけておくと、「次のラリー ▶」で1点ずつ飛ばして見られます',
      text: 'この動画は、ラリーの合間（シャトルを拾う時間など）をカットして、ラリーの場面だけをつないだものですか？',
      buttons: [
        { label: 'はい → 自動で見つける', action: 'autoRally', main: true },
        { label: 'いいえ → 見ながら自分で印を付ける', action: 'manualRally' },
        { label: 'あとにする', action: 'skipRally' },
      ],
    },
    {
      id: 'orientation',
      number: 3,
      title: 'コートの向き',
      text: '動画のコートは、縦と横のどちらに映っていますか？',
      buttons: [
        { label: '縦', action: 'orientation', orientation: 'vertical' },
        { label: '横', action: 'orientation', orientation: 'horizontal' },
      ],
    },
    {
      id: 'side',
      number: 3,
      title: '自分の場所',
      text: '自分はどちらのコートにいますか？',
      // 縦か横かで、出すボタンを変える
      buttonsBy: {
        vertical: [
          { label: '上', action: 'side', side: 'left' },
          { label: '下', action: 'side', side: 'right' },
        ],
        horizontal: [
          { label: '左', action: 'side', side: 'left' },
          { label: '右', action: 'side', side: 'right' },
        ],
      },
      tip: 'コートチェンジしたら「自分」を押し直します',
    },
    {
      id: 'method',
      number: 4,
      verticalOnly: true,
      title: '記録のしかた',
      text: 'シャトルが落ちた所を、どこでタップして記録しますか？',
      buttons: [
        { label: '動画の上でタップする（最初にコートの四隅を合わせる）', action: 'prepMethod', main: true },
        { label: 'コート図でタップする', action: 'courtMethod' },
      ],
      tip: '四隅は、いちばん外側（ダブルス）の線の角です。動画ごとに最初の1回だけ',
    },
    {
      id: 'record',
      number: 5,
      title: '記録する',
      // 記録のしかたで、案内の文を変える
      textBy: {
        video: '再生 → 落ちたら「ここで記録 ↓」→ 落ちた所をタップ',
        court: '再生して、落ちたらコート図をタップ',
      },
      buttons: [{ label: 'はじめる', action: 'finish', main: true }],
      tip: 'おわったら、動画の下の［記録をおわる］で試合名を付けて保存します',
    },
  ],
  // 「自分で印を付ける」を選んだとき、あとのステップに一緒に出す一言
  manualRallyTip: 'ラリーの始まりで「＋ ラリー開始」を押すと、ラリーごとに飛べます',
  closeLabel: '案内を閉じる',
  // 「サンプルで試す」を押してから、動画を読み込み終わるまでの知らせ
  sampleLoading: {
    title: 'サンプルを準備しています',
    text: (p) => 'サンプル動画を読み込んでいます…' + (p === null ? '' : ' ' + Math.round(p * 100) + '%'),
    error: '読み込めませんでした。通信を確かめて、もう一度［サンプルで試す］を押してください',
  },
  // 慣れた人向け：次から案内を出さない（画面の上の「使い方の案内を出す」でまた出せる）
  neverLabel: '次から案内を出さない',
  backLabel: '← 前に戻る',
  // 横から撮った動画のとき、「記録する」の案内に添える一言
  horizontalTip: '横から撮った動画は、コート図でタップして記録します',
  keepVideoLabel: '今の動画のまま進む →',
  // 前に使った動画の、今の準備の中身
  //   setup：{ rallyCount, orientation: '縦'|'横', side: '上'|'下'|'左'|'右' } / showRally：ラリーのことも書くか
  //   setup.calibrated：記録の準備（四隅）をしたか
  summary: (setup, showRally) => (showRally
    ? 'ラリー：' + (setup.rallyCount > 0 ? setup.rallyCount + '本見つけ済み' : 'まだ見つけていない') + '　／　' : '') +
    '向き：' + setup.orientation + '・自分が' + setup.side +
    '　／　記録のしかた：' + (setup.calibrated ? '動画の上でタップ（準備ずみ）' : 'コート図でタップ'),
};
