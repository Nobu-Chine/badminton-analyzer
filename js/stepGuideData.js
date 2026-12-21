// 手順の案内（stepGuide.js）の文と並び。ステップを増やす・文を変えるときは、このファイルだけ直す。
// id は stepGuide.js が「済んだかどうか」を見分けるのに使う（video / ready / orientation / side / method / record）。
// verticalOnly: true のステップは、コートの向きが「縦」のときだけ出す（横から撮った動画は記録の準備にまだ対応していないため）。
// number は並び順。同じ number は同じステップの続きとして出す（「ステップ 2／3」が2回）。
//   画面に出す番号と全体の数は、出すステップだけで数え直す（横のときは「記録のしかた」を数えない）
// buttons の action は main.js が受け取って、その操作をする。
const StepGuideData = {
  steps: [
    {
      id: 'video',
      number: 1,
      title: '動画を選ぶ',
      // 12/21：「試合の動画を選んでください」は題と同じなので消した（使ってみた感想から）
      // 12/20：4つのボタンは同じ白にそろえ、「何本かに分けて撮った試合は、まとめて選べます」の一言は消した（ごちゃごちゃするため。使ってみた感想から）
      buttons: [
        { label: '動画を選ぶ', action: 'chooseVideo' },
        // needs：その状態のときだけ出す（hasPast：前に記録した試合がある / youtube：YouTube のリンクから開ける。試作 12/20）
        //   最初の画面はこの案内でほかが隠れるので、YouTube に動画を置いている人が気づけるようにここにも出す
        { label: 'YouTube のリンクから開く', action: 'youtube', needs: 'youtube' },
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
      id: 'orientation',
      number: 2,
      title: 'コートの向き',
      text: '動画のコートは、縦と横のどちらに映っていますか？',
      buttons: [
        { label: '縦', action: 'orientation', orientation: 'vertical' },
        { label: '横', action: 'orientation', orientation: 'horizontal' },
      ],
    },
    {
      id: 'side',
      number: 2,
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
      number: 3,
      verticalOnly: true,
      title: '記録のしかた',
      text: 'シャトルが落ちた所を、どこでタップして記録しますか？',
      buttons: [
        // canPrep：記録の準備ができる動画のときだけ（YouTube の動画は絵を読み取れないので、まだできない。試作 12/20）
        { label: '動画の上でタップする（最初にコートの四隅を合わせる）', action: 'prepMethod', main: true, needs: 'canPrep' },
        { label: 'コート図でタップする', action: 'courtMethod' },
      ],
      tip: '四隅は、いちばん外側（ダブルス）の線の角です。動画ごとに最初の1回だけ',
      tipNeeds: 'canPrep', // 四隅の話なので、記録の準備ができる動画のときだけ
    },
    {
      id: 'record',
      number: 4,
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
  //   setup：{ orientation: '縦'|'横', side: '上'|'下'|'左'|'右' }
  //   setup.calibrated：記録の準備（四隅）をしたか
  summary: (setup) =>
    '向き：' + setup.orientation + '・自分が' + setup.side +
    '　／　記録のしかた：' + (setup.calibrated ? '動画の上でタップ（準備ずみ）' : 'コート図でタップ'),
};
