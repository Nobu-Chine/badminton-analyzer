// 記録の準備の画面で出す説明（prepHelp.js）の文と設定。文を変えるときは、このファイルだけ直す。
//   start：準備の画面を開いたとき / hidden：「〇〇の角が見えない」を押したとき
//   map：説明に添える小さなコート図の描き方（numbers：四隅に番号、intersections：交わる点を黄色で、cross：見えない角に赤い×）
const PrepHelpData = {
  start: {
    title: 'コートの四隅を合わせる',
    lines: [
      'この順に、いちばん外側（ダブルス）の線の角をタップします',
      'シングルスの試合でも、外側の線の角を使います',
      '角が映っていないときは、下の［〇〇の角が見えない］を押すと、ほかの線の交わる点で代わりにできます',
    ],
    button: '角を置きはじめる',
    map: { numbers: true },
  },
  hidden: {
    title: '角が見えないとき',
    lines: ['① 動画で見えている黄色の点（線が交わる所）を1つタップ', '② そのあと、図でどの点かを選ぶ'],
    button: '交わる点を置く',
    map: { intersections: true, cross: true },
  },
  neverLabel: '次から出さない',
  offKey: 'badminton-prep-help-off', // 「次から出さない」を選んだか（この端末に保存）
};
