// 練習日記の「いまはここ」の印の表示だけ。どの欄がいまかは DiaryStep（diaryStep.js）が決める。
// 欄ごとに小さな札（何番目か）をいつも出しておき、いまの欄だけ「👉 ここから」「👉 次はここ」にして枠を付ける。済んだ欄は ✓。
//   札をいつも出しておくのは、書いている途中で札が消えたり出たりして、下の欄がずれないようにするため
// 印は見せるだけ。どの欄もいつでも書ける（順番は強制しない）。文は diaryMenus.js（step〜）。
const DiaryStepView = (() => {
  const $ = (id) => document.getElementById(id);
  // 欄の key → 枠を付ける要素の id（diary.html）
  const BLOCK = { remember: 'diaryCheck', reflect: 'diaryReflectBlock', action: 'diaryActionBlock', plan: 'diaryPlanBlock' };

  // その欄の札（なければ作って、欄のいちばん上に入れる）
  function badge(block) {
    let b = block.querySelector(':scope > .diary-step-badge');
    if (!b) {
      b = document.createElement('div');
      b.className = 'diary-step-badge';
      block.prepend(b);
    }
    return b;
  }

  return {
    // state：DiaryStep.of の戻り値
    render(state) {
      const total = state.steps.length;
      state.steps.forEach((s, i) => {
        const block = $(BLOCK[s.key]);
        const now = state.now === s.key;
        const b = badge(block);
        const no = (i + 1) + '／' + total;
        b.textContent = now ? (state.started ? DiaryMenus.stepNext : DiaryMenus.stepStart) + '　' + no : (s.done ? '✓ ' : '') + no;
        b.classList.toggle('now', now);
        b.classList.toggle('done', s.done && !now);
        block.classList.toggle('step-now', now);
      });
      // 前の目標がない日は、①の欄は出さないので印も外す
      if (!state.steps.some((s) => s.key === 'remember')) $(BLOCK.remember).classList.remove('step-now');
      // 全部済んだら、さいごに［今日の日記をおえる］
      const finish = state.now === 'finish';
      $('diaryFinishStep').hidden = !finish;
      $('diaryFinishStep').textContent = DiaryMenus.stepFinish;
      $('diaryFinishBtn').classList.toggle('step-now', finish);
    },
  };
})();
