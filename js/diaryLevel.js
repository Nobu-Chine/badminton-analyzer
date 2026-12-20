// 練習日記の「印（レベル）」と「今週書いた回数」を数える計算だけを持つ（画面には触らない。12/20）。
// 書いたことを知らせる文に足して、選手同士の励みにする（中身は送らない。diaryShare.js）。
// 数えるのは「回した数」と「書いた日」だけ。「できた」の数は数えない（うそをつく理由をなくすため。pdca.js と同じ考え）。
// 練習は毎日ではないので、連続日数ではなく「今週○回」にする（途切れても次の週からやり直せる）。
// 印の段階は settings.js の diaryLevels。
const DiaryLevel = (() => {
  // laps：PDCA を回した数（Pdca.laps）
  // 戻り値：{ mark: 今の印, next: 次の印（いちばん上なら null）, left: 次の印まであと何周 }
  function of(laps, levels = Settings.diaryLevels) {
    let i = 0;
    levels.forEach((l, k) => { if (laps >= l.from) i = k; });
    const next = levels[i + 1] || null;
    return { mark: levels[i].mark, next: next ? next.mark : null, left: next ? next.from - laps : 0 };
  }

  // 今週（月曜から）書いた日の数。entries：Diary.list() / today：'2026-12-20'
  function weekCount(entries, today) {
    const [y, m, d] = today.split('-').map(Number);
    const t = new Date(y, m - 1, d);
    const monday = new Date(y, m - 1, d - ((t.getDay() + 6) % 7)); // 日曜は前の月曜から
    const from = Diary.dateStr(monday);
    return entries.filter((e) => e.date >= from && e.date <= today).length;
  }

  return { of, weekCount };
})();
