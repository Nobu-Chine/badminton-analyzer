// 書いたことを知らせる：ひとことのボタン、送る文（そのまま見せる）と［書いたことを知らせる］のボタン、送ったかどうかの一行の表示、スマホの共有の画面を開く処理だけを持つ。
// 送るのは「日記を書いた」ことと PDCA の周の数・印・今週書いた回数、選んだひとことだけ（印と回数は 12/20。diaryLevel.js）。日記の中身（3つ・考え・目標）は送らない（練習日記は保護者・コーチにも見せないため）。
// ひとこと（12/22）：［みんなも書こう📓］などを押して選ぶ。打たなくていいので、恥ずかしがったりためらったりしにくい。
//   チームの LINE グループに仲間の「書いた」が並ぶと、まだ書いていない子への合図になる（通知の代わり。サーバーはいらない）
// チームの練習の日（settings.js の teamPracticeDay）に書いた日記は、1行目を「月曜練習の日記を書いた」にする。
// 誰に送るか・送るかどうかは選手がその場で決める（LINE・メッセージ・メールなど。アプリは相手を覚えない。サーバーもいらない）。
// スマホの共有の画面が開けないとき（PC など）は、送る文をコピーして、自分で貼って送ってもらう。
// 文は diaryMenus.js（share〜）。選んだひとことを覚えるのは SharePrefs（sharePrefs.js）。
const DiaryShare = (() => {
  const $ = (id) => document.getElementById(id);
  let info = { laps: 0, mark: '', week: 0, teamDay: false }; // 送る周の数・印・今週書いた回数・チームの練習の日か
  let word = 'none';    // 選んでいるひとことの key（'none'＝なし）
  let onWord = null;    // ひとことを選んだとき（覚える）

  function text() {
    const lines = [
      info.teamDay ? DiaryMenus.shareTitleTeamDay : DiaryMenus.shareTitle,
      DiaryMenus.shareStats(info.laps, info.mark, info.week),
    ];
    const w = DiaryMenus.shareWords.find((x) => x.key === word);
    if (w) lines.push(w.text);
    return lines.join('\n');
  }

  function status(t) {
    $('diaryShareStatus').textContent = t;
  }

  // ひとことのボタン（選んでいる状態の見た目は .choices と同じ）と、送る文
  function render() {
    const row = $('diaryShareWords');
    row.textContent = '';
    DiaryMenus.shareWords.map((w) => ({ key: w.key, label: w.text }))
      .concat({ key: 'none', label: DiaryMenus.shareWordNone })
      .forEach(({ key, label }) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.classList.toggle('selected', key === word);
        b.setAttribute('aria-pressed', key === word ? 'true' : 'false');
        b.onclick = () => {
          word = key;
          onWord(key);
          status('');
          render();
        };
        row.appendChild(b);
      });
    $('diaryShareText').textContent = text();
  }

  async function share() {
    const t = text();
    if (navigator.share) {
      try {
        await navigator.share({ text: t });
        status(DiaryMenus.shareDone);
      } catch (e) {
        // 共有の画面で［キャンセル］したとき（AbortError）は、何も出さない
        if (e && e.name !== 'AbortError') status(DiaryMenus.shareFailed);
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(t);
      status(DiaryMenus.shareCopied);
    } catch (e) {
      status(DiaryMenus.shareFailed);
    }
  }

  return {
    // word：前に選んだひとことの key / onWord(key)：ひとことを選んだとき（覚える）
    init({ word: w, onWord: f }) {
      word = w;
      onWord = f;
      $('diaryShareBtn').textContent = DiaryMenus.shareLabel;
      $('diaryShareNote').textContent = DiaryMenus.shareNote;
      $('diaryShareWordLabel').textContent = DiaryMenus.shareWordLabel;
      $('diaryShareBtn').onclick = share;
    },
    // おえたときのポップアップを開くたびに：送る周の数・印・今週の回数・チームの練習の日かを覚え、前の一行を消す
    prepare(data) {
      info = data;
      status('');
      render();
    },
  };
})();
