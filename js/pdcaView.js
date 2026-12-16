// 自分で回す PDCA のカードの表示だけを持つ（練習日記のページのいちばん上）。数えるのは Pdca（pdca.js）。
// P→D→C→A の輪を並べ、書いている日の C・A が済んだら ✓ を付ける。回した数は大きな数字で。
// 段階の名前と練習中にすることの一行は diaryMenus.js（pdcaSteps・pdcaPractice）。
const PdcaView = (() => {
  const box = document.getElementById('pdcaCard');

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  return {
    // laps：回した数 / steps：書いている日の { c, a }（Pdca.steps）
    render(laps, steps) {
      const top = el('div', 'pdca-top');
      const count = el('span', 'pdca-laps');
      count.append(el('b', '', String(laps)), '周');
      top.append(el('h2', '', DiaryMenus.pdcaTitle), count);

      const ring = el('ol', 'pdca-ring');
      DiaryMenus.pdcaSteps.forEach((s) => {
        const done = s.letter === 'C' ? steps.c : s.letter === 'A' ? steps.a : false;
        const li = el('li', 'pdca-step' + (done ? ' done' : '') + (s.letter === 'D' ? ' practice' : ''));
        li.append(el('span', 'pdca-letter', s.letter), el('span', 'pdca-label', s.label + (done ? ' ✓' : '')));
        ring.appendChild(li);
      });

      box.replaceChildren(top, ring, el('p', 'pdca-practice', '🏸 ' + DiaryMenus.pdcaPractice));
    },
  };
})();
