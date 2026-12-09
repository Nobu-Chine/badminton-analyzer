// 聞き取った文から、記録画面のどのボタンを選ぶかを決める（計算だけ。画面には触らない）
// 言葉と選択肢の対応は Options（options.js）の名前と、VoiceWords（voiceWords.js）の別の言い方から作る。
//   1. 文の中から、知っている言葉を探す（重なったら長い言葉を優先）
//   2. 「誰が」「どうなった」を先に決める（場面が決まらないと、原因などの選択肢が決まらないため）
//   3. 残りを話した順に、空いている項目へ入れる（「ロブ」は先にショット、2回目は甘かった球）
const VoiceParse = (() => {
  // ひらがな → カタカナ、空白と句読点を消す（聞き取りの書き方の違いを吸収する）
  function norm(s) {
    return String(s || '')
      .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
      .replace(/[\s、。，．,.!?！？「」『』・]/g, '');
  }

  // 知っている言葉の一覧：{ word, cands: [{ key, label }] }。初めて使うときに1回だけ作る
  let words = null;
  function dictionary() {
    if (words) return words;
    const map = new Map();
    const add = (key, label, word) => {
      const w = norm(word);
      if (!w) return;
      if (!map.has(w)) map.set(w, []);
      const cands = map.get(w);
      if (!cands.some((c) => c.key === key && c.label === label)) cands.push({ key, label });
    };
    VoiceWords.order.forEach((key) => {
      const o = Options[key];
      const choices = Array.isArray(o) ? o : [].concat(...Object.values(o));
      choices.forEach((c) => { if (c) add(key, Rules.labelOf(c), Rules.labelOf(c)); });
      const extra = VoiceWords.aliases[key] || {};
      Object.keys(extra).forEach((label) => extra[label].forEach((w) => add(key, label, w)));
    });
    words = Array.from(map, ([word, cands]) => ({ word, cands }));
    return words;
  }

  // 文の中の知っている言葉を、話した順に返す。重なる所は長い言葉だけ残す
  function findHits(text) {
    const all = [];
    dictionary().forEach(({ word, cands }) => {
      for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
        all.push({ start: i, end: i + word.length, cands });
      }
    });
    all.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
    const taken = [];
    all.forEach((h) => {
      if (!taken.some((t) => h.start < t.end && t.start < h.end)) taken.push(h);
    });
    return taken.sort((a, b) => a.start - b.start);
  }

  // text：聞き取った文 / draft：今の入力内容 / rules：Rules（choicesFor・labelOf・inactiveKeys）
  // 返す値：values（選ぶ項目と値）、picked（選んだ名前を話した順に）
  function parse(text, draft, rules) {
    const hits = findHits(norm(text));
    const values = {};
    const implied = []; // 言わなかったが決めた値（表示のため）
    const merged = () => Object.assign({}, draft, values);
    const fits = (c) => !(c.key in values)
      && !rules.inactiveKeys(merged()).includes(c.key)
      && rules.choicesFor(c.key, merged()).some((ch) => ch && rules.labelOf(ch) === c.label);
    const rank = (c) => VoiceWords.order.indexOf(c.key);

    hits.forEach((h) => {
      const c = h.cands.find((x) => VoiceWords.sceneKeys.includes(x.key) && fits(x));
      if (c) { values[c.key] = c.label; h.used = c; }
    });
    // 「どうなった」を言わなかったときは、ミスの種類・決まり方の言葉から決める（「ネット」→ ミス）
    Object.keys(VoiceWords.implies).forEach((key) => {
      if (!hits.some((h) => !h.used && h.cands.some((c) => c.key === key))) return;
      const set = VoiceWords.implies[key];
      Object.keys(set).forEach((k) => { if (!merged()[k]) { values[k] = set[k]; implied.push(set[k]); } });
    });
    hits.forEach((h) => {
      if (h.used) return;
      const c = h.cands.slice().sort((a, b) => rank(a) - rank(b)).find(fits);
      if (c) { values[c.key] = c.label; h.used = c; }
    });
    const picked = hits.filter((h) => h.used).map((h) => h.used.label).concat(implied);
    return { values, picked };
  }

  // 聞き取りの候補がいくつかあるときは、いちばん多く選べたものを使う
  function best(texts, draft, rules) {
    let result = { values: {}, picked: [], text: texts[0] || '' };
    texts.forEach((text) => {
      const r = parse(text, draft, rules);
      if (r.picked.length > result.picked.length) result = Object.assign(r, { text });
    });
    return result;
  }

  return { parse, best };
})();
