// 初めての人への案内の表示だけ（練習日記のページ）。別の画面は作らず、日記のページの中に出す（12/19 ユーザーが決めた）。
//   初めての日（ほかの日の日記が1つもない）：いちばん上の PDCA の図を隠し、代わりに「はじめての日記」のカード（何を3つ書くか・書いた目標がどうなるか）
//     PDCA の図・「いまここ」・前の目標は、まだ見たことがない人には意味が通らないため（使ってみた感想から）
//   前の目標がない日：Plan の目標の欄の下に一言。前に日記を書いたことがあれば、Check の下にもふり返りがない理由を一言
// 文は diaryMenus.js（first〜）。
const DiaryFirstView = (() => {
  const $ = (id) => document.getElementById(id);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function renderCard() {
    const c = DiaryMenus.firstCard;
    const list = el('ol', 'diary-first-steps');
    c.steps.forEach((s) => list.appendChild(el('li', '', s)));
    $('diaryFirstCard').replaceChildren(el('h2', '', c.title), el('p', 'diary-first-lead', c.lead), list, el('p', 'diary-first-after', c.after));
  }

  return {
    // hasPrevGoal：前の練習の目標があるか / first：ほかの日の日記が1つもないか
    render({ hasPrevGoal, first }) {
      if (first) renderCard();
      $('diaryFirstCard').hidden = !first;
      $('pdcaCard').hidden = first;
      $('diaryFirstCheck').hidden = hasPrevGoal || first; // 初めての日はカードで伝えるので出さない
      $('diaryFirstCheck').textContent = DiaryMenus.firstCheckNote;
      $('diaryFirstPlan').hidden = hasPrevGoal;
      $('diaryFirstPlan').textContent = DiaryMenus.firstPlanNote;
    },
  };
})();
