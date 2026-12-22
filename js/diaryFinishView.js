// 今日の日記をおえる：いちばん下の［今日の日記をおえる］と、おえたときに次の練習の目標を大きく出すポップアップの表示だけを持つ。
// 日記は1つ変えるごとに自動で保存しているので、ここで保存はしない。「どこで終わりか」を分かるようにし、目標を頭に入れてもらうためのもの。
// 次の練習の目標（Plan）が空なら、ポップアップは出さず、目標の欄のそばに直し方を出して、その欄へ移る。
// 文は diaryMenus.js（finish〜）。
const DiaryFinishView = (() => {
  const $ = (id) => document.getElementById(id);

  return {
    // getGoal()：今書いている日の次の練習の目標 / getLaps()：PDCA を回した数 / getWeek()：今週書いた回数
    // isTeamDay()：今書いている日がチームの練習の日か（知らせる文の1行目を変える）/ onOpen()：ポップアップを出す前に呼ぶ（なくてもいい）
    init({ getGoal, getLaps, getWeek, isTeamDay, onOpen }) {
      $('diaryFinishBtn').textContent = DiaryMenus.finishLabel;
      $('diaryFinishTitle').textContent = DiaryMenus.finishTitle;
      $('diaryFinishGoalLabel').textContent = DiaryMenus.finishGoalLabel;
      $('diaryFinishNote').textContent = DiaryMenus.finishNote;
      $('diaryFinishError').textContent = DiaryMenus.finishNeedGoal;

      $('diaryFinishBtn').onclick = () => {
        const goal = getGoal().trim();
        if (!goal) {
          $('diaryFinishError').hidden = false;
          $('diaryGoal').focus();
          $('diaryGoal').scrollIntoView({ block: 'center', behavior: 'smooth' });
          return;
        }
        $('diaryFinishGoal').textContent = goal;
        const laps = getLaps();
        const level = DiaryLevel.of(laps);
        // まだ0周（初めての日など）なら、何をすると1周になるかを出す
        if (laps === 0) $('diaryFinishLaps').textContent = DiaryMenus.finishFirstLap;
        else $('diaryFinishLaps').replaceChildren(document.createTextNode('PDCA '), Object.assign(document.createElement('b'), { textContent: String(laps) }), '周 ' + level.mark);
        // 次の印まであと何周か（いちばん上の印なら出さない）
        $('diaryFinishNext').hidden = !level.next;
        if (level.next) $('diaryFinishNext').textContent = DiaryMenus.levelNext(level.left, level.next);
        DiaryShare.prepare({ laps, mark: level.mark, week: getWeek(), teamDay: isTeamDay() });
        if (onOpen) onOpen();
        $('diaryFinish').showModal();
      };
      // 目標を打ちはじめたら、直し方の一行は消す
      $('diaryGoal').addEventListener('input', () => { if ($('diaryGoal').value.trim()) $('diaryFinishError').hidden = true; });
      // ［入口にもどる］は、おわりの画面（diaryEndView.js）に移した。ここの主ボタンは［🏁 今日はおわる］
      $('diaryFinishBackBtn').textContent = DiaryMenus.finishBack;
      $('diaryFinishBackBtn').onclick = () => $('diaryFinish').close();
    },

    // 別の日の日記に変えたとき：直し方の一行は消す
    reset() {
      $('diaryFinishError').hidden = true;
    },

    // 前に立てた目標のボタンなど、打たずに目標が入ったとき
    goalChanged(goal) {
      if (goal.trim()) $('diaryFinishError').hidden = true;
    },
  };
})();
