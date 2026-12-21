// 入口（index.html）の表示だけを持つ：練習日記と試合の分析のカードに、今の状態を1行ずつ添える。
// 文で説明しすぎず、押す前に「何をするか」「今どうなっているか」が分かるだけにする。
const EntryView = (() => {
  const $ = (id) => document.getElementById(id);
  const pct = (rate) => Math.round(rate * 100) + '%';
  const MARK = { down: '↓ 減った', same: '→ 同じくらい', up: '↑ 増えた' }; // themeView.js と同じ言葉

  // 前の試合の課題の結果を短い1行に（Progress.latestFocus の result）
  const resultLine = (r) => pct(r.prev.rate) + ' → ' + pct(r.now.rate) + '　' + MARK[r.verdict];

  return {
    // s：{ diary: { written（今日もう書いたか）, goal（前の練習の目標。なければ ''） },
    //      analysis: { focus（Progress.latestFocus の結果。比べられなければ null）, matchCount } }
    render(s) {
      const d = s.diary;
      $('entryDiaryStatus').textContent = d.written ? '今日は書きました ✓'
        : d.goal ? '前の練習の目標：' + d.goal : '今日の練習をふり返る';
      $('entryDiaryGo').textContent = d.written ? '今日の日記を直す ▶' : '日記を書く ▶';

      const a = s.analysis;
      const status = $('entryAnalysisStatus');
      status.replaceChildren();
      if (a.focus) {
        status.append('前の試合の課題：' + a.focus.name);
        const b = document.createElement('b');
        b.className = 'entry-result ' + a.focus.result.verdict;
        b.textContent = resultLine(a.focus.result);
        status.append(document.createElement('br'), b);
      } else {
        status.textContent = a.matchCount ? '記録した試合：' + a.matchCount + '試合' : '負けた試合の動画で、失点の原因を記録する';
      }
    },
  };
})();
