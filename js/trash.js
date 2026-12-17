// 最近削除した項目：消した試合・動画・記録・練習日記を、すぐには消さずに取っておく（データだけ。画面は trashView.js、戻す処理は main.js・diaryMain.js）。
// 練習日記（kind: 'diary'）は日記のページだけに出す（保護者・コーチにも見せないため、試合の分析のページには出さない）。
// この端末に保存し、Settings.trashDays 日たったら自動で消す（iPhone の写真の「最近削除した項目」と同じ考え方）。
// 中身（payload）は Matches の remove〜 が返す「元に戻すための控え」をそのまま持つ。
// 動画ファイルは保存できないので、戻したときに選び直さなくていいよう、ページを開いている間だけ覚えておく（memo）。
const Trash = (() => {
  const KEY = 'badminton-trash';
  const DAY = 24 * 60 * 60 * 1000;
  let items = [];          // [{ id, kind: 'match' | 'video' | 'record' | 'diary', label, matchName, removedAt, payload }]（新しい順）
  const memos = new Map(); // id → { key, file, wasShown }（このページを開いている間だけ）

  const save = () => Store.save(KEY, items);

  // 読み込んで、期限が過ぎたものを消す。戻り値：保存できたか
  function init() {
    items = Store.load(KEY, []);
    const limit = Date.now() - Settings.trashDays * DAY;
    const kept = items.filter((i) => i.removedAt >= limit);
    if (kept.length === items.length) return true;
    items = kept;
    return save();
  }

  // kind：何を消したか / label：一覧に出す名前（例：動画「IMG_1234.MOV」と記録3件）/ matchName：どの試合のものか
  // 戻り値：{ ok: 保存できたか, id }
  function add({ kind, label, matchName = null, payload, memo = null }) {
    const id = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    items.unshift({ id, kind, label, matchName, removedAt: Date.now(), payload });
    if (memo) memos.set(id, memo);
    return { ok: save(), id };
  }

  // 一覧から外す（元に戻したとき・完全に削除したとき）
  function remove(id) {
    items = items.filter((i) => i.id !== id);
    memos.delete(id);
    return save();
  }

  return {
    init,
    add,
    remove,
    get: (id) => items.find((i) => i.id === id) || null,
    list: () => items,
    memoOf: (id) => memos.get(id) || null,
    // あと何日で自動で消えるか（1日未満でも 1）
    daysLeft: (item) => Math.max(1, Math.ceil((item.removedAt + Settings.trashDays * DAY - Date.now()) / DAY)),
  };
})();
