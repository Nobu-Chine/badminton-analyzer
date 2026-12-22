// 書いたことを知らせる：選んだひとことを覚える（データ。12/22）。保存の仕組みは Store（storage.js）に任せる。
// 次に知らせるときも、前に選んだひとことで始める（毎回選び直さなくていいように）。
const SharePrefs = (() => {
  const KEY = 'badminton-share-word';

  return {
    // 選んだひとことの key（'none'＝ひとことなし）。まだ選んだことがなければ、DiaryMenus.shareWords の1つ目
    word() {
      const key = Store.load(KEY, null);
      const keys = DiaryMenus.shareWords.map((w) => w.key).concat('none');
      return keys.includes(key) ? key : DiaryMenus.shareWords[0].key;
    },
    setWord(key) {
      return Store.save(KEY, key);
    },
  };
})();
