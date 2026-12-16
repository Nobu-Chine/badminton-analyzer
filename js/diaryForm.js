// 練習日記の入力欄の表示だけを持つ。並びは PDCA の順：C ふり返る（前の練習の目標・今日の3つ）→ A 直し方を考える → P 次の目標にする（次の練習の目標）。
// やった練習は settings.js の diaryMenus が false のあいだは出さない。
// 保存は Diary（diary.js）に任せる。変えたらすぐ onChange で知らせる（保存ボタンはなく、1つ変えるごとに自動で保存）。
// 選択肢は DiaryMenus（diaryMenus.js）。選んでいる状態の見た目は、試合の記録の選択肢（.choices）と同じ。
const DiaryForm = (() => {
  const $ = (id) => document.getElementById(id);
  let entry = null;     // 今書いている日の日記（Diary.get の形）
  let prevGoal = null;  // 前の練習の目標を書いた日記（なければ null）
  let extras = [];      // 自分で足したメニュー
  let pastGoals = [];   // 前に立てた目標（新しい順。GoalStats.recentGoals）
  let on = {};          // onChange(changes) / onAddMenu(name) → 足した名前 / onDate(date)

  function button(label, selected, onclick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.classList.toggle('selected', selected);
    b.setAttribute('aria-pressed', selected ? 'true' : 'false');
    b.onclick = onclick;
    return b;
  }

  function group(label, items) {
    const g = document.createElement('div');
    g.className = 'group';
    const head = document.createElement('div');
    head.className = 'group-label';
    head.textContent = label;
    const row = document.createElement('div');
    row.className = 'choices';
    items.forEach((name) => row.appendChild(button(name, entry.menus.includes(name), () => toggleMenu(name))));
    g.append(head, row);
    return g;
  }

  // やった練習：グループごとのボタン。押すと選ぶ・もう一度押すと外す
  function renderMenus() {
    const box = $('diaryMenus');
    box.replaceChildren(...DiaryMenus.groups.map((g) => group(g.label, g.items)));
    if (extras.length) box.appendChild(group(DiaryMenus.otherLabel, extras));
  }

  function toggleMenu(name) {
    entry.menus = entry.menus.includes(name) ? entry.menus.filter((m) => m !== name) : entry.menus.concat(name);
    renderMenus();
    on.onChange({ menus: entry.menus });
  }

  function addMenu() {
    const input = $('diaryAddInput');
    const label = on.onAddMenu(input.value);
    if (!label) { input.focus(); return; }
    input.value = '';
    const known = DiaryMenus.groups.some((g) => g.items.includes(label));
    if (!known && !extras.includes(label)) extras.push(label);
    if (!entry.menus.includes(label)) toggleMenu(label); else renderMenus();
  }

  // 今日の3つ（C）：いつも同じ3つの欄を並べる（diaryMenus.js の順）。全部書かなくていい
  function renderReflections() {
    $('diaryReflectFields').replaceChildren(...DiaryMenus.reflections.map((o) => {
      const wrap = document.createElement('div');
      wrap.className = 'diary-block diary-reflect';
      const label = document.createElement('label');
      label.className = 'group-label';
      label.htmlFor = 'diaryReflect-' + o.key;
      label.textContent = o.label;
      const area = document.createElement('textarea');
      area.id = 'diaryReflect-' + o.key;
      area.rows = 2;
      area.placeholder = DiaryMenus.reflectionEmpty;
      area.value = String(entry.reflections[o.key] || '');
      area.addEventListener('input', () => {
        entry.reflections = Object.assign({}, entry.reflections, { [o.key]: area.value });
        on.onChange({ reflections: entry.reflections });
      });
      wrap.append(label, area);
      return wrap;
    }));
  }

  // 前に立てた目標のボタン：押すとその文が目標の欄に入る（もう一度押すと空にする）。同じ文にそろえて、ふり返りで数えられるように
  function renderGoalPicks() {
    $('diaryGoalPicks').hidden = !pastGoals.length;
    $('diaryGoalPickButtons').replaceChildren(...pastGoals.map((g) =>
      button(g, entry.goal.trim() === g, () => {
        entry.goal = entry.goal.trim() === g ? '' : g;
        $('diaryGoal').value = entry.goal;
        renderGoalPicks();
        on.onChange({ goal: entry.goal });
      })));
  }

  // 前の練習の目標：覚えていたか → 覚えていたなら、できたか。もう一度押すと選んでいないに戻る
  function renderCheck() {
    $('diaryCheck').hidden = !prevGoal;
    if (!prevGoal) return;
    const c = entry.check || { remembered: null, done: null };
    $('diaryPrevGoal').textContent = prevGoal.goal;
    $('diaryRemembered').replaceChildren(...DiaryMenus.remembered.map((o) =>
      button(o.label, c.remembered === o.value, () => setCheck(c.remembered === o.value ? null : o.value, o.value ? c.done : null))));
    $('diaryDoneRow').hidden = c.remembered !== true;
    $('diaryDone').replaceChildren(...DiaryMenus.done.map((label) =>
      button(label, c.done === label, () => setCheck(true, c.done === label ? null : label))));
  }

  function setCheck(remembered, done) {
    entry.check = remembered === null && !done ? null : { goal: prevGoal.goal, remembered, done: remembered ? done : null };
    renderCheck();
    on.onChange({ check: entry.check });
  }

  return {
    init(handlers) {
      on = handlers;
      $('diaryMenuBlock').hidden = !Settings.diaryMenus;
      $('diaryActionLabel').textContent = DiaryMenus.actionLabel;
      $('diaryAction').placeholder = DiaryMenus.actionHint;
      $('diaryAction').addEventListener('input', (e) => { entry.action = e.target.value; on.onChange({ action: entry.action }); });
      $('diaryGoal').addEventListener('input', (e) => { entry.goal = e.target.value; renderGoalPicks(); on.onChange({ goal: entry.goal }); });
      $('diaryGoal').placeholder = DiaryMenus.goalExample;
      $('diaryGoalHint').textContent = DiaryMenus.goalHint;
      $('diaryAddBtn').onclick = addMenu;
      $('diaryAddInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addMenu(); } });
      $('diaryDate').addEventListener('change', (e) => { if (e.target.value) on.onDate(e.target.value); });
    },

    // 日記を出す（entry：Diary.get / prevGoal：Diary.previousGoal / extras：Diary.extraMenus / today：今日の日付
    //            pastGoals：前に立てた目標。GoalStats.recentGoals）
    show(data) {
      entry = data.entry;
      prevGoal = data.prevGoal;
      extras = data.extras;
      pastGoals = data.pastGoals || [];
      $('diaryDate').value = entry.date;
      $('diaryDate').max = data.today;
      $('diaryAction').value = entry.action;
      $('diaryGoal').value = entry.goal;
      $('diaryStatus').classList.remove('error');
      $('diaryStatus').textContent = '書くと自動で保存';
      renderCheck();
      renderMenus();
      renderReflections();
      renderGoalPicks();
    },

    // 保存できたかを、いちばん上の帯の右に出す
    saved(ok) {
      const s = $('diaryStatus');
      s.classList.toggle('error', !ok);
      s.textContent = ok ? '✓ 保存しました' : '⚠ 保存できません（容量がいっぱい）';
    },
  };
})();
