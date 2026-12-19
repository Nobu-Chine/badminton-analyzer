// 初めての人への一言の表示だけ（練習日記のページ）。前の目標がない日だけ、迷う所のそばに一行出す。
//   Check の下：前の目標の欄が出ない理由（ふり返りは次の日記から）
//   Plan の下：書いた目標が、次の練習でためして次の日記でふり返るものだと伝える
// 初めての人用の説明の画面は作らない（書く前に読むものを増やさない。12/19 ユーザーが決めた）。文は diaryMenus.js（first〜）。
const DiaryFirstView = (() => {
  const $ = (id) => document.getElementById(id);

  return {
    // hasPrevGoal：前の練習の目標があるか / first：これまでに日記を書いたことがないか
    render({ hasPrevGoal, first }) {
      $('diaryFirstCheck').hidden = hasPrevGoal;
      $('diaryFirstPlan').hidden = hasPrevGoal;
      $('diaryFirstCheck').textContent = DiaryMenus.firstCheckNote(first);
      $('diaryFirstPlan').textContent = DiaryMenus.firstPlanNote;
    },
  };
})();
