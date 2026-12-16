// 練習日記の PDCA を数える計算だけを持つ（画面には触らない）。
// 日記を書くのは練習の後の1回だけ。その日に C（前の目標を、覚えていたか答えた）と P（次の目標を決めた）がそろったら、1周回したと数える。
// A（直し方を考える）は書かなくても1周にする（毎日書かせると重いので）。
// 「できた」の数ではなく、回した数を数える（できなかったと正直に書いても1周。うそをつく理由をなくす）。
const Pdca = (() => {
  const reflected = (e) => !!(e.check && e.check.remembered !== null && e.check.remembered !== undefined);
  const decided = (e) => !!String(e.goal || '').trim();
  const thought = (e) => !!String(e.action || '').trim();

  return {
    // その日の日記で、C・A・P が済んだか
    steps: (e) => ({ c: reflected(e), a: thought(e), p: decided(e) }),
    // 回した数（entries：Diary.list()）
    laps: (entries) => entries.filter((e) => reflected(e) && decided(e)).length,
  };
})();
