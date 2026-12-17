// 前の練習日記の一覧の表示だけを持つ（新しい日から）。押すと、その日の日記を入力欄で直せる。
const DiaryList = (() => {
  const box = document.getElementById('diaryList');
  const WEEK = '日月火水木金土';

  // '2026-12-15' → '12/15（火）'
  function label(date) {
    const [y, m, d] = date.split('-').map(Number);
    return m + '/' + d + '（' + WEEK[new Date(y, m - 1, d).getDay()] + '）';
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function line(name, text) {
    const p = el('p', 'diary-line');
    p.append(el('span', 'diary-line-name', name), document.createTextNode(text));
    return p;
  }

  function checkText(c) {
    if (c.remembered === false) return '忘れていた';
    return '覚えていた' + (c.done ? '・' + c.done : '');
  }

  return {
    // entries：Diary.list / current：入力欄で書いている日 / onPick(date)：［この日を直す］
    render(entries, current, onPick) {
      // 出す中身がない日（12/15 ごろの「やった練習」「気づいたこと」だけの日など。今は画面に出さない項目）は、一覧に出さない
      //   日付だけが並ぶと、練習しなかった日まで出ているように見えるため（使ってみた感想から）。保存したものは消さない
      const items = entries.map((e) => {
        const lines = [];
        if (e.check) lines.push(line('前の目標', e.check.goal + ' → ' + checkText(e.check)));
        if (Settings.diaryMenus && e.menus.length) lines.push(line('練習', e.menus.join('・')));
        DiaryMenus.reflections.forEach((o) => {
          const t = String(e.reflections[o.key] || '');
          if (t.trim()) lines.push(line(o.short, t));
        });
        if (e.action.trim()) lines.push(line('次にどうする', e.action));
        if (e.goal.trim()) lines.push(line('次の目標', e.goal));
        if (!lines.length && e.date !== current) return null;

        const item = el('div', 'diary-item' + (e.date === current ? ' current' : ''));
        const head = el('div', 'diary-item-head');
        head.appendChild(el('span', 'diary-item-date', label(e.date)));
        if (e.date === current) head.appendChild(el('span', 'diary-item-now', '書いているところ'));
        else {
          const b = el('button', 'link-btn', 'この日を直す');
          b.type = 'button';
          b.onclick = () => onPick(e.date);
          head.appendChild(b);
        }
        item.append(head, ...lines);
        return item;
      }).filter(Boolean);
      if (!items.length) {
        box.replaceChildren(el('p', 'diary-empty', 'まだ日記はありません。上に書くと、ここに残ります'));
        return;
      }
      box.replaceChildren(...items);
    },
  };
})();
