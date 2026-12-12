// 集計の表示だけを持つ。数字の計算は Stats（stats.js）に任せる。
const StatsView = (() => {
  const box = document.getElementById('stats');
  const scope = document.getElementById('statsScope');

  let onPick = null;
  let onTheme = null; // ［これを練習する］が押されたとき
  let lastPicked = ''; // 最後に押した棒・文の見分け（描き直したあとも同じ場所を探せるように）

  // 押したものを覚えてから、受け取った関数に渡す
  function pick(id, choice) {
    lastPicked = id;
    onPick(choice);
  }

  // onScopeChange('match' | 'all')：「この試合／全試合」が切り替わったとき
  // onSelect(choice)：棒が押されたとき。choice は { section, key, label, description }
  // onPickTheme(line)：いちばん多い失点の［これを練習する］が押されたとき（line は Weakness.find の lines の1つ）
  function init({ onScopeChange, onSelect, onPickTheme }) {
    onPick = onSelect;
    onTheme = onPickTheme;
    scope.addEventListener('change', () => onScopeChange(scope.value));
  }

  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // 1つの内訳（例：ショット別）を、横棒と数で表示する。棒を押すと、その場面に絞り込む
  function renderGroup(section, group, max) {
    const kind = section.kind;
    const wrap = el('div', 'stats-group');
    wrap.appendChild(el('div', 'stats-group-label', group.label));
    group.items.forEach((item) => {
      const row = el('button', 'stats-row');
      row.type = 'button';
      row.title = item.label + '：' + item.count + '回（押すと、この場面だけを一覧に出します）';
      row.dataset.pickId = 'bar:' + section.index + '|' + group.key + '|' + item.label;
      row.onclick = () => pick(row.dataset.pickId, {
        section: section.index,
        key: group.key,
        label: item.label,
        description: section.title + '／' + group.label + '：' + item.label,
      });
      row.appendChild(el('span', 'stats-name', item.label));
      const track = el('span', 'stats-track');
      const bar = el('span', 'stats-bar ' + (kind === '得点' ? 'point' : 'miss'));
      bar.style.width = (item.count / max * 100) + '%';
      track.appendChild(bar);
      row.appendChild(track);
      row.appendChild(el('span', 'stats-count', item.count));
      wrap.appendChild(row);
    });
    return wrap;
  }

  // いちばん多い失点（weakness：Weakness.find の結果）。文にせず「見出し・名前・回数」だけで見せる
  //   名前を押すと、棒と同じくその場面を順に再生する。右に［これを練習する］。今のテーマなら「✓ 練習中」（isTheme(choice)：今のテーマか）
  function renderWeakness(weakness, isTheme) {
    const wrap = el('div', 'weakness');
    wrap.appendChild(el('div', 'weakness-title', 'いちばん多い失点'));
    if (!weakness.ready) {
      wrap.appendChild(el('p', 'weakness-wait', 'あと' + weakness.need + '点、失点を記録すると出ます'));
      return wrap;
    }
    if (weakness.lines.length === 0) {
      wrap.appendChild(el('p', 'weakness-wait', 'まだ目立つものはありません'));
      return wrap;
    }
    weakness.lines.forEach((line, i) => {
      const row = el('div', 'weakness-row');
      const b = el('button', 'weakness-line');
      b.type = 'button';
      b.title = line.text + '（押すと、この場面だけを順に再生します）';
      b.dataset.pickId = 'weakness:' + i;
      b.onclick = () => pick(b.dataset.pickId, line.choice);
      b.appendChild(el('span', 'weakness-label', line.label));
      const name = el('span', 'weakness-name', line.name);
      name.appendChild(el('span', 'weakness-count', line.count + line.unit));
      b.appendChild(name);
      row.appendChild(b);
      const now = isTheme(line.choice);
      const t = el('button', 'weakness-theme', now ? '✓ 練習中' : 'これを練習する');
      t.type = 'button';
      t.disabled = now;
      t.onclick = () => onTheme(line);
      row.appendChild(t);
      wrap.appendChild(row);
    });
    return wrap;
  }

  // summary：Stats.summarize の結果 / weakness：Weakness.find の結果 / emptyText：記録がないときに出す文
  // isTheme(choice)：その失点が今の練習テーマか
  function render(summary, weakness, emptyText = 'まだ記録はありません', isTheme = () => false) {
    box.innerHTML = '';
    if (summary.total === 0) {
      box.appendChild(el('p', 'empty', emptyText));
      return;
    }
    box.appendChild(renderWeakness(weakness, isTheme));

    // 合計（得点・失点）
    const tiles = el('div', 'stats-tiles');
    [['得点', summary.points, 'point'], ['失点', summary.losses, 'miss']].forEach(([label, n, cls]) => {
      const tile = el('div', 'stats-tile');
      tile.appendChild(el('div', 'stats-tile-label ' + cls, label));
      tile.appendChild(el('div', 'stats-tile-value', n));
      tiles.appendChild(tile);
    });
    box.appendChild(tiles);
    // ネットイン（運の要素が大きい点）が何点あったか。1点もなければ出さない
    if (summary.netIn.points + summary.netIn.losses > 0) {
      box.appendChild(el('p', 'stats-netin',
        'うちネットイン：得点 ' + summary.netIn.points + '・失点 ' + summary.netIn.losses));
    }

    // 区切りごとの内訳（記録がない区切りは出さない）
    summary.sections.filter((s) => s.count > 0).forEach((s) => {
      const sec = el('section', 'stats-section');
      sec.appendChild(el('h3', '', s.title + '（' + s.count + '回）'));
      // 同じ区切りの中は、同じものさしで棒の長さを比べる
      const max = Math.max(...s.groups.flatMap((g) => g.items.map((i) => i.count)));
      s.groups.forEach((g) => sec.appendChild(renderGroup(s, g, max)));
      box.appendChild(sec);
    });
  }

  // 最後に押した棒・文が見える所までスクロールする（なければ集計の先頭）
  function revealPicked() {
    const hit = [...box.querySelectorAll('[data-pick-id]')].find((e) => e.dataset.pickId === lastPicked);
    (hit || box).scrollIntoView({ block: hit ? 'center' : 'start' });
  }

  return { init, render, revealPicked, scope: () => scope.value };
})();
