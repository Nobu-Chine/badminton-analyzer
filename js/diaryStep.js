// 練習日記で「いまどの欄を書くか」を決める計算だけ（画面には触らない）。表示は diaryStepView.js。
// 並び：① 前の練習の目標（前の日記に目標があるときだけ）→ ② 今日あったこと → ③ 考えを出す → ④ 1つにしぼる → さいごに［今日の日記をおえる］
// いまの欄＝まだ済んでいない、いちばん上の欄。ただし、それより下の欄を書いていたら、飛ばしたものとして先へ進める
//   （順番は強制しない。②は何もない日もあり、③は書かなくても1周になるため。pdca.js）
const DiaryStep = (() => {
  const text = (s) => String(s || '').trim() !== '';

  // 欄ごとに、済んだか
  const DONE = {
    // 結果を答えて、「なぜ？」も書いたら済み（なぜ？が考えるところなので、答えただけでは次へ進めない。12/20）
    remember: (e) => !!e.check && (e.check.remembered === false || (e.check.remembered === true && !!e.check.done)) && text(e.check.why),
    reflect: (e) => Object.values(e.reflections || {}).some(text),
    action: (e) => text(e.action),
    plan: (e) => text(e.goal),
  };

  return {
    // entry：Diary.get の日記 / hasPrevGoal：前の練習の目標があるか
    // 戻り値：{ steps: [{ key, done }]（出す欄だけ、上から）, now: いまの欄の key（全部済んだら 'finish'）, started: 何か書いたか }
    of(entry, hasPrevGoal) {
      const keys = (hasPrevGoal ? ['remember'] : []).concat(['reflect', 'action', 'plan']);
      const steps = keys.map((key) => ({ key, done: DONE[key](entry) }));
      const lastDone = steps.map((s) => s.done).lastIndexOf(true);
      const next = steps.findIndex((s, i) => !s.done && i > lastDone);
      return { steps, now: next === -1 ? 'finish' : steps[next].key, started: lastDone !== -1 };
    },

    // その欄が PDCA のどこか（上の PDCA のカードで「いまここ」を出すため）
    letter: (key) => ({ remember: 'C', reflect: 'C', action: 'A', plan: 'P' }[key] || null),
  };
})();
