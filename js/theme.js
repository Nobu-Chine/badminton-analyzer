// 練習テーマ（データ）：今のテーマと、前のテーマを持つ。保存の仕組みは Store（storage.js）に任せる。
// テーマは1つだけ。中学生が同時にいくつも意識するのは難しいため。
//
// テーマの形：{ choice: { section, key, label }, text, setAt }
//   choice は集計の棒と同じ形（どの失点を数えるか。Stats.filterFor にそのまま渡せる）
//   text は「「ドロップ」のミスを減らす」のような文（weakness.js の RULES の theme）
const Theme = (() => {
  const KEY = 'badminton-theme';
  let data = { current: null, past: [] };

  function save() {
    return Store.save(KEY, data);
  }

  // テーマの見分け（同じ失点を数えるテーマかどうか）
  const keyOf = (choice) => (choice ? choice.section + '|' + choice.key + '|' + choice.label : '');

  return {
    init() {
      data = Store.load(KEY, data);
      if (!Array.isArray(data.past)) data.past = [];
    },

    current: () => data.current,
    currentKey: () => keyOf(data.current && data.current.choice),
    keyOf,

    // テーマを決める。前のテーマは「前のテーマ」に移す（消さない）
    set(choice, text) {
      if (data.current && keyOf(data.current.choice) === keyOf(choice)) return true;
      if (data.current) data.past.unshift(Object.assign({}, data.current, { endedAt: Date.now() }));
      data.current = { choice: { section: choice.section, key: choice.key, label: choice.label }, text, setAt: Date.now() };
      return save();
    },
  };
})();
