// 見本の試合（動画なし・記録だけ）を、保存する試合の形に整えるだけ（画面には触らない）。
// 中身（どんな記録か）は sampleData.js の matches。入れるのは Matches.importData に任せる（同じ試合は2つにならない）。
const SampleMatches = (() => {
  // 記録の項目で、書いていなければ空にするもの
  const EMPTY = { course: null, winType: null, missType: null, cause: null, setupShot: null, memo: null };

  // 戻り値：Matches.importData に渡せる形 { matches: [...] }
  //   試合の id は試合の日の時刻（一覧の並びと日付に使われる）。記録の id もいつも同じにして、何回押しても増えないようにする
  //   sample: true は「見本の試合」の印（自分の試合とは比べないため。progress.js）
  function build(list = SampleData.matches) {
    return {
      matches: list.map((m) => ({
        id: String(Date.parse(m.date)),
        name: m.name,
        autoName: false,
        sample: true,
        videos: [],
        records: m.records.map((r, i) => Object.assign({}, EMPTY, r, {
          id: 'sample-' + m.key + '-' + (i + 1),
          time: i * 30, // 動画はないが、並び順のために入れる
          videoKey: null,
        })),
      })),
    };
  }

  return { build };
})();
