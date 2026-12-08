// 試合の名前を変える画面（前の試合の一覧の［名前を変える］から開く）。
// 表示だけを持つ。名前の保存（Matches.rename）は呼び出し側（main.js）。
const RenameView = (() => {
  const $ = (id) => document.getElementById(id);
  const dlg = $('renameDialog');
  const input = $('renameInput');
  let target = null; // 名前を変える試合の id

  // onSave(id, name)：［この名前にする］を押したとき
  function init({ onSave }) {
    $('renameSaveBtn').onclick = () => {
      const name = input.value.trim();
      if (!name) { input.focus(); return; } // 空のままなら閉じない
      dlg.close();
      onSave(target, name);
    };
    $('renameCancelBtn').onclick = () => dlg.close();
    // 入力中に「改行（完了）」を押したときも保存する
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('renameSaveBtn').click(); } });
  }

  function open(id, name) {
    target = id;
    input.value = name;
    dlg.showModal();
    input.select();
  }

  return { init, open };
})();
