// 練習日記（データ）：1日に1つの日記を持つ。保存の仕組みは Store（storage.js）に任せる。
// 日記はこのスマホの中だけに置き、どこにも送らない（保護者・コーチにも見せない。選手が自分で考えて振り返るためのもの）。
//
// 日記の形：{ date: '2026-12-15', menus: ['基礎打ち', ...],
//            reflections: { advice: 'アドバイスされたこと', good: 'うまくいったこと', bad: 'うまくいかなかったこと' }（diaryMenus.js）,
//            action: '次の練習でどうするか（A）', goal: '次の練習の目標（P）', check: { goal: '前の目標', remembered: true / false / null, done: 'できた' など / null, why: 'なぜそうなったか' } / null,
//            updatedAt }
//   check は「前の練習の目標」を、この日に覚えていたか・できたか。why はその結果の「なぜ？」への答え（12/20。前の日記にはない）
// 自分で足したメニュー（たまにやる練習）は extraMenus に覚えておき、次から選べるようにする
const Diary = (() => {
  const KEY = 'badminton-diary';
  let data = { entries: [], extraMenus: [] };

  function save() {
    data.entries.sort((a, b) => (a.date < b.date ? 1 : -1)); // 新しい日から
    return Store.save(KEY, data);
  }

  // その日の日付の文字（'2026-12-15'）。toISOString は世界時間なので、日本の朝に前の日になってしまうため使わない
  function dateStr(d = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function blank(date) {
    return { date, menus: [], reflections: {}, action: '', goal: '', check: null, updatedAt: 0 };
  }

  // 12/16 に、ふり返りを3つに絞った。前の観点と「困っていること」に書いた文は、近い項目へ移す（同じ項目に2つあれば改行でつなぐ）
  //   「初めて気づいたこと」「真似したいプレー」は移す先がないので、保存したまま残す（画面には出さない）
  const MOVE = { taught: 'advice', pointed: 'advice', improved: 'good', happy: 'good' };
  function upgrade(e) {
    const r = Object.assign({}, e.reflections);
    const add = (to, text) => {
      const t = String(text || '').trim();
      if (t) r[to] = r[to] ? r[to] + '\n' + t : t;
    };
    Object.keys(MOVE).forEach((from) => {
      if (from in r) { add(MOVE[from], r[from]); delete r[from]; }
    });
    if (typeof e.trouble === 'string') add('bad', e.trouble);
    delete e.trouble;
    e.reflections = r;
    return e;
  }

  // 何も書いていない日記（選んだメニューを全部外した など）は、残さない
  function isEmpty(e) {
    const checked = e.check && (e.check.remembered !== null || e.check.done || String(e.check.why || '').trim());
    const reflected = Object.values(e.reflections).some((t) => String(t).trim());
    return !e.menus.length && !reflected && !e.action.trim() && !e.goal.trim() && !checked;
  }

  function find(date) {
    return data.entries.find((e) => e.date === date) || null;
  }

  return {
    init() {
      data = Store.load(KEY, data);
      if (!Array.isArray(data.entries)) data.entries = [];
      if (!Array.isArray(data.extraMenus)) data.extraMenus = [];
      // 古い形の日記を、今の形にそろえる
      //   「気づいたこと」（note）に書いた文は「初めて気づいたこと」に移す（12/15 に観点に置き換えた）
      //   観点・困っていることは3つの項目へ（upgrade。12/16）
      data.entries = data.entries.map((e) => {
        const u = Object.assign(blank(e.date), e);
        u.reflections = Object.assign({}, u.reflections);
        if (typeof u.note === 'string' && u.note.trim() && !u.reflections.noticed) u.reflections.noticed = u.note;
        delete u.note;
        return upgrade(u);
      });
    },

    today: () => dateStr(),
    dateStr,

    // '2026-12-15' → '12/15（火）'（一覧・消したときの名前に使う）
    dateLabel(date) {
      const [y, m, d] = date.split('-').map(Number);
      return m + '/' + d + '（' + '日月火水木金土'[new Date(y, m - 1, d).getDay()] + '）';
    },

    // '2026-12-21' → 1（曜日。0＝日〜6＝土）
    weekday(date) {
      const [y, m, d] = date.split('-').map(Number);
      return new Date(y, m - 1, d).getDay();
    },

    // その日の日記が保存されているか（［この日の日記を消す］を出すか）
    has: (date) => !!find(date),

    // その日の日記（なければ空の日記。まだ保存はしない）
    get(date) {
      const e = find(date);
      return e ? JSON.parse(JSON.stringify(e)) : blank(date);
    },

    // 日記の一覧（新しい日から）
    list: () => data.entries.map((e) => JSON.parse(JSON.stringify(e))),

    // その日より前で、目標を書いたいちばん新しい日記（「前の練習の目標」に出す）。なければ null
    previousGoal(date) {
      return data.entries.find((e) => e.date < date && e.goal.trim()) || null;
    },

    // その日の日記を書き換えて保存する（changes：{ menus, reflections, action, goal, check } のうち変えたものだけ）
    // 戻り値：保存できたか
    update(date, changes) {
      let e = find(date);
      if (!e) {
        e = blank(date);
        data.entries.push(e);
      }
      Object.assign(e, changes, { updatedAt: Date.now() });
      if (isEmpty(e)) data.entries = data.entries.filter((x) => x !== e);
      return save();
    },

    // その日の日記を消す（書かなかったことにする）。戻り値：{ ok: 保存できたか, payload: 元に戻すための控え } / 日記がなければ null
    //   控えは最近削除した項目（trash.js）に入れて、30日のあいだ戻せるようにする
    remove(date) {
      const e = find(date);
      if (!e) return null;
      data.entries = data.entries.filter((x) => x !== e);
      return { ok: save(), payload: JSON.parse(JSON.stringify(e)) };
    },

    // 消した日記を戻す（payload：remove の控え）。戻り値：{ ok, restored, reason }
    //   消したあとに同じ日の日記をまた書いていたら、上書きしないで戻さない（reason: 'diaryExists'）
    restore(payload) {
      if (find(payload.date)) return { ok: true, restored: false, reason: 'diaryExists' };
      data.entries.push(upgrade(Object.assign(blank(payload.date), payload)));
      return { ok: save(), restored: true };
    },

    extraMenus: () => data.extraMenus.slice(),

    // たまにやる練習を足す（同じ名前は足さない）。戻り値：足した名前（空なら null）
    addExtraMenu(name) {
      const label = String(name || '').trim();
      if (!label) return null;
      const known = DiaryMenus.groups.some((g) => g.items.includes(label));
      if (!known && !data.extraMenus.includes(label)) {
        data.extraMenus.push(label);
        save();
      }
      return label;
    },

    // バックアップのファイル用（backupData.js）：日記を全部
    exportData: () => JSON.parse(JSON.stringify(data)),

    // バックアップのファイルの日記を、今の日記に足し合わせる（今ある日記は消さない）
    //   ない日の日記は足す。同じ日の日記があれば、あとで書き直したほう（updatedAt が新しいほう）を残す
    //   たまにやる練習は、まだないものだけ足す
    // 戻り値：{ ok: 保存できたか, added: 増えた日の数 }。形が違えば null
    importData(imported) {
      if (!imported || !Array.isArray(imported.entries)) return null;
      let added = 0;
      imported.entries.forEach((raw) => {
        if (!raw || typeof raw.date !== 'string') return;
        const e = upgrade(Object.assign(blank(raw.date), JSON.parse(JSON.stringify(raw))));
        if (isEmpty(e)) return;
        const same = find(e.date);
        if (!same) { data.entries.push(e); added++; }
        else if ((e.updatedAt || 0) > (same.updatedAt || 0)) data.entries[data.entries.indexOf(same)] = e;
      });
      (Array.isArray(imported.extraMenus) ? imported.extraMenus : []).forEach((m) => {
        if (typeof m === 'string' && m.trim() && !data.extraMenus.includes(m)) data.extraMenus.push(m);
      });
      return { ok: save(), added };
    },

    // テスト用の入口（testMode.js）で、日記を最初から入れる。何か書いてあれば入れない
    seed(entries, extraMenus) {
      if (data.entries.length) return;
      data.entries = entries.map((e) => upgrade(Object.assign(blank(e.date), e)));
      data.extraMenus = extraMenus.slice();
      save();
    },
  };
})();
