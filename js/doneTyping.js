// 文字を打っている間だけ、その欄のすぐ下に［書きおわる］を出す（表示だけ）。押すとキーボードが閉じる。
// iPhone ではキーボードの閉じ方が分かりにくく、書いたあとにどう戻ればいいか迷うため（使ってみた感想から）。
// 書いた文は打つたびに自動で保存しているので、このボタンは「保存」ではなく、打ち終わってキーボードを閉じるだけ。
// 使い方：DoneTyping.attach(親の要素)。中の textarea と文字の input すべてが対象（あとから増えた欄も）
const DoneTyping = (() => {
  const bar = document.createElement('div');
  bar.className = 'done-typing';
  bar.hidden = true;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '✓ 書きおわる';
  bar.appendChild(btn);

  const isField = (el) => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text'));

  // 押したら、打っている欄からはずす（キーボードが閉じる）
  btn.addEventListener('click', () => {
    if (isField(document.activeElement)) document.activeElement.blur();
    bar.hidden = true;
  });

  function attach(root) {
    root.addEventListener('focusin', (e) => {
      if (!isField(e.target)) return;
      e.target.after(bar);
      bar.hidden = false;
    });
    // 欄からはずれたら消す。ボタンを押したときに先に消えて押せなくならないよう、少し待ってから
    root.addEventListener('focusout', () => {
      setTimeout(() => { if (!isField(document.activeElement)) bar.hidden = true; }, 250);
    });
    // 1行の欄（次の練習の目標など）は、改行キーでも書きおわる
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text' && !e.isComposing && !e.defaultPrevented) e.target.blur();
    });
  }

  return { attach };
})();
