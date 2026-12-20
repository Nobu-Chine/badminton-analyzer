// 「YouTube のリンクを貼って開く」欄の表示だけを持つ（試作 12/20）。開いたあとのつなぎは main.js。
// settings.js の youtubeLink が false のあいだは出さない。
const YouTubeOpen = (() => {
  const $ = (id) => document.getElementById(id);

  function showError(text) {
    $('ytError').textContent = text || '';
    $('ytError').hidden = !text;
  }

  // onOpen(id)：読み取れた動画の ID を渡す
  function init(onOpen) {
    $('ytOpen').hidden = !Settings.youtubeLink;
    const open = () => {
      const id = YouTubeLink.idOf($('ytInput').value);
      if (!id) {
        showError('YouTube の動画のリンクではないようです。YouTube の［共有］→［コピー］で取ったリンクを貼ってください');
        $('ytInput').focus();
        return;
      }
      showError('');
      $('ytInput').value = '';
      $('ytInput').blur();
      onOpen(id);
    };
    $('ytOpenBtn').onclick = open;
    $('ytInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); open(); } });
    $('ytInput').addEventListener('input', () => showError(''));
  }

  // 欄まで動かして、貼れるようにする（手順の案内の［YouTube のリンクから開く］）
  function focus() {
    $('ytOpen').scrollIntoView({ block: 'center' });
    $('ytInput').focus();
  }

  return { init, showError, focus };
})();
