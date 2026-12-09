// 記録の入力画面。選択肢は Options（options.js）から作る。
// どの項目を使うか・どれが必須かのルールは、init で受け取る関数に任せる。
const RecordDialog = (() => {
  const dialog = document.getElementById('dialog');
  const saveBtn = document.getElementById('saveBtn');
  const dlgError = document.getElementById('dlgError');
  // 見直し中に画面の下に出す「記録の続きに戻る」バー
  const resumeBar = document.getElementById('resumeBar');
  const resumeBtn = document.getElementById('resumeBtn');
  const memoInput = document.getElementById('memoInput');
  let draft = null; // 入力中の記録（見直し中も残す）
  let rules = null;

  // 今の入力内容で使わない項目と、今の場面の選択肢にない値は消す
  //   （場面を変えたときや、名前を変える前の原因「（旧）ショット自体」など → 選び直してもらう）
  function clearInactive() {
    rules.inactiveKeys(draft).concat(rules.invalidKeys(draft)).forEach((key) => { draft[key] = null; });
  }

  // 選択肢ボタンを描画
  function renderChoices() {
    const inactive = rules.inactiveKeys(draft);
    document.querySelectorAll('.choices').forEach((box) => {
      const key = box.dataset.key;
      // 使わない項目はまとめて隠す
      box.closest('.group').style.display = inactive.includes(key) ? 'none' : 'block';
      box.innerHTML = '';
      rules.choicesFor(key, draft).forEach((choice) => {
        if (choice === null) { box.appendChild(Object.assign(document.createElement('div'), { className: 'break' })); return; }
        const label = typeof choice === 'string' ? choice : choice.label;
        const btn = document.createElement('button');
        btn.textContent = label;
        // 説明があれば、ボタンの下に小さく出す（説明つきのボタンは1行に1つ）
        if (choice.note) {
          btn.classList.add('with-note');
          btn.appendChild(Object.assign(document.createElement('small'), { textContent: choice.note }));
        }
        if (draft[key] === label) btn.classList.add('selected');
        btn.onclick = () => {
          // 選択中のものをもう一度押すと解除（コースのように選ばなくていい項目のため）
          draft[key] = draft[key] === label ? null : label;
          clearInactive();
          renderChoices();
          // 新しく出てきた項目（「甘い球を上げた」→「甘かった球」など）を、画面の真ん中まで動かす
          //   端にぎりぎり見えるだけだと結局スクロールが要るので、真ん中に出す。
          //   なめらかに動かす指定は iPhone で動かないことがあったので、すぐ移動する
          const appeared = inactive.find((k) => !rules.inactiveKeys(draft).includes(k));
          if (appeared) {
            document.querySelector('.choices[data-key=' + appeared + ']').closest('.group')
              .scrollIntoView({ block: 'center' });
          }
        };
        box.appendChild(btn);
      });
    });
    // 項目がそろうまで保存ボタンを灰色に（押すと足りない項目を案内する）
    const missing = rules.missingItems(draft);
    saveBtn.classList.toggle('incomplete', missing.length > 0);
    if (missing.length === 0) dlgError.textContent = '';
  }

  // 入力途中の記録を捨てる（やめる・保存のあと、別の動画に切り替えたときなど）
  function discard() {
    draft = null;
    resumeBar.hidden = true;
  }

  // 入力途中の内容で、記録画面を開き直す
  function show() {
    resumeBar.hidden = true;
    document.getElementById('dlgTime').textContent = '動画の時間：' + Player.formatTime(draft.time);
    memoInput.value = draft.memo || '';
    renderChoices();
    dialog.showModal();
    // 開いた瞬間に最初のボタンへ枠が付き、選択済みに見えるのを防ぐ
    document.activeElement.blur();
  }

  // onSave(record)：保存ボタンで、入力済みの記録を受け取る
  // onSave(record) には、直した記録なら id が付いたまま渡す
  // onReview(draft)：「動画を見直す」で記録画面を閉じたとき（動画を見える所に出すため）
  // missingItems(draft)：足りない項目名の配列を返す / inactiveKeys(draft)：今は使わない項目の配列を返す
  // choicesFor(key, draft)：今の場面で出す選択肢 / invalidKeys(draft)：選んだ値が今の選択肢にない項目
  // onCancel()：「やめる」で記録をやめたとき
  // onResume(draft)：見直しのあと「記録の続きに戻る」を押したとき（記録画面を開く前に呼ぶ。記録した時点へ戻す・全画面を抜けるため）
  function init({ onSave, onReview, onCancel, onResume, missingItems, inactiveKeys, choicesFor, invalidKeys }) {
    rules = { missingItems, inactiveKeys, choicesFor, invalidKeys };
    document.getElementById('cancelBtn').onclick = () => { dialog.close(); discard(); if (onCancel) onCancel(); };
    // 入力を残したまま閉じて、動画を見直せるようにする
    document.getElementById('reviewBtn').onclick = () => {
      dialog.close();
      resumeBtn.textContent = '記録の続きに戻る（' + Player.formatTime(draft.time) + '）';
      resumeBar.hidden = false;
      onReview(draft);
    };
    resumeBtn.onclick = () => { if (onResume) onResume(draft); show(); };
    // メモは書くたびに入力中の記録へ入れる（見直しで閉じても残る）
    memoInput.addEventListener('input', () => { if (draft) draft.memo = memoInput.value; });
    document.getElementById('resumeDiscardBtn').onclick = () => {
      if (confirm('入力中の記録をやめますか？')) discard();
    };
    saveBtn.onclick = () => {
      const missing = rules.missingItems(draft);
      if (missing.length > 0) {
        dlgError.textContent = missing.join('・') + ' を選んでください';
        return;
      }
      const record = draft;
      // メモは前後の空白を消し、空なら持たない
      record.memo = (record.memo || '').trim() || null;
      dialog.close();
      discard();
      onSave(record);
    };
  }

  // 記録の項目の初期値（新しく記録するときも、古い記録を直すときも、全部の項目をそろえる）
  const EMPTY = { player: null, shot: null, course: null, outcome: null,
                  winType: null, missType: null, cause: null, setupShot: null, memo: null };

  // 保存済みの記録を直す。今の内容を入れた状態で開く（時間と位置はそのまま）
  function edit(record) {
    draft = Object.assign({}, EMPTY, record);
    clearInactive(); // 今の選択肢にない古い値（「（旧）ショット自体」など）は選び直してもらう
    document.getElementById('dlgTitle').textContent = '記録を直す';
    dlgError.textContent = '';
    show();
    dialog.scrollTop = 0;
  }

  // extra：記録に一緒に入れておく値（どの動画の記録か など）
  function open(time, x, y, extra) {
    // 見直し中にコートをタップしたら、入力はそのままで位置だけ置き直す
    if (draft) {
      Object.assign(draft, { x, y });
      show();
      return;
    }
    draft = Object.assign({ time, x, y }, EMPTY, extra);
    document.getElementById('dlgTitle').textContent = '記録する';
    dlgError.textContent = '';
    show();
    dialog.scrollTop = 0;
  }

  // 外から選択を入れる（声で選ぶ など）。押したときと同じく、使わない項目は消して描き直す
  function apply(values) {
    if (!draft) return;
    Object.assign(draft, values);
    clearInactive();
    renderChoices();
  }

  return {
    init, open, edit, discard, apply,
    current: () => (draft ? Object.assign({}, draft) : null), // 入力中の内容の写し（なければ null）
    isOpen: () => dialog.open,
    hasDraft: () => !!draft, // 入力途中の記録があるか（見直し中も含む）
    draftVideoKey: () => (draft ? draft.videoKey : null), // 見直し中の記録の動画（なければ null）
  };
})();
