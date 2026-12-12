// ブラウザ内への保存と読み込みの仕組みだけを持つ（localStorage＝ブラウザ内の保存場所。閉じても残る）
// 何を保存するかは知らない。保存できたかどうかを true / false で返すだけ。
// prefix：保存する名前の頭に付ける文字。テスト用の入口（testMode.js）のときだけ 'test:' にして、本物の記録と別の場所に保存する
const Store = {
  prefix: '',

  load(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(this.prefix + key));
      return value === null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  },

  // 保存できない開き方（data: など）でも、画面上の記録は続けられるように例外を握りつぶす
  save(key, value) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  },

  remove(key) {
    try { localStorage.removeItem(this.prefix + key); } catch (e) { /* 保存できない環境では何もしない */ }
  },

  // 名前の頭が prefix の保存を、全部消す（テスト用のデータを入れ直すとき。本物の記録は消さない）
  clearPrefixed() {
    if (!this.prefix) return; // 本物の記録を全部消さないように、prefix がないときは何もしない
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(this.prefix)).forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* 保存できない環境では何もしない */ }
  },

  // ブラウザに「容量が足りなくなっても、この保存は消さないで」と頼む（効くかどうかはブラウザしだい）
  //   起動したときに頼むと、ブラウザによっては確認が出るので、記録をおわったとき（使う人が押したあと）に呼ぶ
  askToKeep() {
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) { /* 対応していないブラウザでは何もしない */ }
  },
};
