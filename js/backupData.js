// バックアップのファイルの中身を作る・読み込む（画面に触らない）。試合の記録は Matches、練習日記は Diary に任せる。
// 日記は日記のページから書き出したときだけ入れる（保護者・コーチにも見せないため、分析のページから書き出したファイルには入れない）
// 読み込みは、どちらのページでも、ファイルに入っている分を全部戻す（端末を替えたとき、どちらから読み込んでもそろうように）
const BackupData = {
  // withDiary：日記も入れるか（日記のページだけ true）
  build(withDiary) {
    const data = Matches.exportData();
    if (withDiary) data.diary = Diary.exportData();
    return data;
  },

  // 戻り値：{ ok: 保存できたか, records: 増えた記録の数, days: 増えた日記の日数 }。読めないファイルなら null
  // upgrade：古い形の記録を今の形に変える関数（Rules.upgrade）
  load(data, upgrade) {
    const m = data && Array.isArray(data.matches) ? Matches.importData(data, upgrade) : null;
    const d = data && data.diary ? Diary.importData(data.diary) : null;
    if (!m && !d) return null;
    return { ok: (!m || m.ok) && (!d || d.ok), records: m ? m.added : 0, days: d ? d.added : 0 };
  },
};
