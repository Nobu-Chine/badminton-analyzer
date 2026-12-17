// 自分で回す PDCA のカードの表示だけを持つ（練習日記のページのいちばん上）。数えるのは Pdca（pdca.js）。
// P→D→C→A の輪を並べ、書いている日の C・A・P が済んだら ✓ を付ける（D は練習なので付けない）。回した数は大きな数字で。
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
    // laps：回した数 / steps：書いている日の { c, a, p }（Pdca.steps）/ now：いま書いている段階の文字（'C' 'A' 'P'。なければ null）
    //   いまの段階には「いまここ」を付ける（4つの箱がボタンに見えて迷わないよう、地図だと分かるように。12/17 使ってみた感想から）
    render(laps, steps, now) {
      const top = el('div', 'pdca-top');
      const count = el('span', 'pdca-laps');
      count.append(el('b', '', String(laps)), '周');
      top.append(el('h2', '', DiaryMenus.pdcaTitle), count);

      const ring = el('ol', 'pdca-ring');
      DiaryMenus.pdcaSteps.forEach((s) => {
        const done = !!steps[s.letter.toLowerCase()];
        const li = el('li', 'pdca-step' + (done ? ' done' : '') + (s.letter === now ? ' now' : ''));
        li.append(el('span', 'pdca-letter', s.word), el('span', 'pdca-label', s.label + (done ? ' ✓' : '')));
        if (s.letter === now) li.appendChild(el('span', 'pdca-now', DiaryMenus.pdcaNow));
        ring.appendChild(li);
      });

      box.replaceChildren(top, ring, el('p', 'pdca-practice', '🏸 ' + DiaryMenus.pdcaPractice));
    },
  };
})();
