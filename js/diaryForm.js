// 練習日記の入力欄の表示だけを持つ。並びは PDCA の順：Check ふり返る（前の練習の目標・今日の3つ）→ Action 考えを出す（いくつでも）→ Plan 1つにしぼる（次の練習の目標）。
// やった練習は settings.js の diaryMenus が false のあいだは出さない。
// 保存は Diary（diary.js）に任せる。変えたらすぐ onChange で知らせる（保存ボタンはなく、1つ変えるごとに自動で保存）。
// 選択肢は DiaryMenus（diaryMenus.js）。選んでいる状態の見た目は、試合の記録の選択肢（.choices）と同じ。
const DiaryForm = (() => {
  const $ = (id) => document.getElementById(id);
  let entry = null;     // 今書いている日の日記（Diary.get の形）
  let prevGoal = null;  // 前の練習の目標を書いた日記（なければ null）
  let prevHistory = null; // 前の目標を何回立てたか・前回の結果（GoalStats.history。なければ null）
  let extras = [];      // 自分で足したメニュー
  let pastGoals = [];   // 前に立てた目標（新しい順。GoalStats.recentGoals）
  let opened = new Set(); // 今日の3つで、書く欄を開いているもの（key）。書いてあるものはいつも開く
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

  // 今日の3つ（Check）：今日あったものだけボタンを押すと、その書く欄が開く（並びは diaryMenus.js の順）
  //   なかったものは押さなくていい（12/17 に「ない」と書く形からボタンに戻した。使ってみた感想から）
  //   書いてあるもののボタンは ✓。もう一度押すと、空なら欄を閉じる。書いてあれば欄に移るだけ（書いた文は消さない）
  function renderReflections(focusKey) {
    const text = (key) => String(entry.reflections[key] || ''); // 入力のたびに entry.reflections が入れ替わるので、いつも今のものを読む
    const isOpen = (o) => opened.has(o.key) || text(o.key).trim() !== '';
    $('diaryReflectButtons').replaceChildren(...DiaryMenus.reflections.map((o) =>
      button(o.label, isOpen(o), () => {
        if (isOpen(o) && !text(o.key).trim()) { opened.delete(o.key); renderReflections(); return; }
        opened.add(o.key);
        renderReflections(o.key);
      })));
    $('diaryReflectFields').replaceChildren(...DiaryMenus.reflections.filter(isOpen).map((o) => {
      const wrap = document.createElement('div');
      wrap.className = 'diary-reflect';
      const label = document.createElement('label');
      label.className = 'group-label';
      label.htmlFor = 'diaryReflect-' + o.key;
      label.textContent = o.label;
      const area = document.createElement('textarea');
      area.id = 'diaryReflect-' + o.key;
      area.rows = 2;
      area.value = text(o.key);
      area.addEventListener('input', () => {
        entry.reflections = Object.assign({}, entry.reflections, { [o.key]: area.value });
        on.onChange({ reflections: entry.reflections });
        // ✓ の付き方だけ直す（欄は描き直さない。打っている途中で欄が消えないように）
        const b = [...$('diaryReflectButtons').children][DiaryMenus.reflections.indexOf(o)];
        const shown = area.value.trim() !== '' || opened.has(o.key);
        b.classList.toggle('selected', shown);
        b.setAttribute('aria-pressed', shown ? 'true' : 'false');
      });
      // 書いて消した欄は、開いたまま残す（打ち直せるように）
      area.addEventListener('focus', () => opened.add(o.key));
      wrap.append(label, area);
      return wrap;
    }));
    if (focusKey) {
      const a = $('diaryReflect-' + focusKey);
      if (a) a.focus();
    }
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
    const repeated = !!prevHistory && prevHistory.count >= Settings.goalStats.repeatFrom;
    $('diaryGoalCount').hidden = !repeated;
    if (repeated) $('diaryGoalCount').textContent = DiaryMenus.goalCount(prevHistory.count, prevHistory.last);
    $('diaryRemembered').replaceChildren(...DiaryMenus.remembered.map((o) =>
      button(o.label, c.remembered === o.value, () => setCheck(c.remembered === o.value ? null : o.value, o.value ? c.done : null))));
    $('diaryDoneRow').hidden = c.remembered !== true;
    $('diaryDone').replaceChildren(...DiaryMenus.done.map((label) =>
      button(label, c.done === label, () => setCheck(true, c.done === label ? null : label))));
    renderWhy(c);
  }

  // 「なぜ？」の一問：結果を答えたら、その結果に合わせた問いを出す（diaryMenus.js の whyQuestions）
  //   欄は diary.html に1つだけ置き、問いの文だけ入れ替える（打っている途中で欄が消えないように）。結果を選び直しても、書いた文は消さない
  function renderWhy(c) {
    const q = c.remembered === false ? DiaryMenus.whyQuestions.forgot : DiaryMenus.whyQuestions[c.done];
    $('diaryWhyRow').hidden = !q;
    if (!q) return;
    $('diaryWhyLabel').textContent = q.label;
    $('diaryWhy').placeholder = q.hint;
    if (document.activeElement !== $('diaryWhy')) $('diaryWhy').value = c.why || '';
  }

  function setCheck(remembered, done) {
    const why = (entry.check && entry.check.why) || '';
    entry.check = remembered === null && !done && !why.trim() ? null
      : { goal: prevGoal.goal, remembered, done: remembered ? done : null, why };
    renderCheck();
    on.onChange({ check: entry.check });
  }

  function setWhy(why) {
    if (!entry.check) return; // 結果を答えるまで欄は出ないので、ここには来ない
    entry.check = Object.assign({}, entry.check, { why });
    on.onChange({ check: entry.check });
  }

  return {
    init(handlers) {
      on = handlers;
      $('diaryReflectQuestion').textContent = DiaryMenus.reflectionQuestion;
      $('diaryMenuBlock').hidden = !Settings.diaryMenus;
      $('diaryActionTitle').textContent = DiaryMenus.actionTitle;
      $('diaryActionLabel').textContent = DiaryMenus.actionLabel;
      $('diaryActionToPlan').textContent = DiaryMenus.actionToPlan;
      $('diaryPlanTitle').textContent = DiaryMenus.planTitle;
      $('diaryPlanLabel').textContent = DiaryMenus.planLabel;
      $('diaryAction').placeholder = DiaryMenus.actionHint;
      $('diaryWhyTitle').textContent = DiaryMenus.whyTitle;
      $('diaryWhyNote').textContent = DiaryMenus.whyNote;
      $('diaryWhy').addEventListener('input', (e) => setWhy(e.target.value));
      $('diaryAction').addEventListener('input', (e) => { entry.action = e.target.value; on.onChange({ action: entry.action }); });
      $('diaryGoal').addEventListener('input', (e) => { entry.goal = e.target.value; renderGoalPicks(); on.onChange({ goal: entry.goal }); });
      $('diaryGoal').placeholder = DiaryMenus.goalExample;
      $('diaryAddBtn').onclick = addMenu;
      $('diaryAddInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addMenu(); } });
      $('diaryDate').addEventListener('change', (e) => { if (e.target.value) on.onDate(e.target.value); });
    },

    // 日記を出す（entry：Diary.get / prevGoal：Diary.previousGoal / extras：Diary.extraMenus / today：今日の日付
    //            pastGoals：前に立てた目標。GoalStats.recentGoals / prevHistory：前の目標の回数と前回の結果。GoalStats.history）
    show(data) {
      entry = data.entry;
      prevGoal = data.prevGoal;
      prevHistory = data.prevHistory || null;
      extras = data.extras;
      pastGoals = data.pastGoals || [];
      $('diaryDate').value = entry.date;
      $('diaryDate').max = data.today;
      $('diaryAction').value = entry.action;
      $('diaryGoal').value = entry.goal;
      $('diaryStatus').classList.remove('error');
      $('diaryStatus').textContent = '書くと自動で保存';
      opened = new Set();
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
