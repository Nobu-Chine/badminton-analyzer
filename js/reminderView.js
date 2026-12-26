// 練習の後の通知の画面の表示だけ（日記のページ。12/22）。予定の中身は ReminderCal（reminderCal.js）、覚えるのは Reminder（reminder.js）。
// 選手が練習の曜日と鳴らす時刻を自分で選び、［通知を予約する］でスマホのカレンダーに毎週の予定を入れる。鳴らすのはカレンダー。
//   iPhone では予定のファイルを渡す（Safari が「カレンダーに追加」の画面を出す）。ほかは Google カレンダーの予定を作る画面を開く
//   日記をおえたポップアップの［⏰ 練習の後に知らせる］から、この画面に移る（ページの下までスクロールしなくていいように）。
//   ［前の画面にもどる］で、日記をおえたポップアップにもどる（その上に重ねて開いているため）
//   ［通知を予約する］を押したときも、通知の画面を閉じてもどる。カレンダーから帰ってきたとき、おえたポップアップに「予約した」が出ているように（使ってみた感想から）
// 文は diaryMenus.js（reminder〜）。
const ReminderView = (() => {
  const $ = (id) => document.getElementById(id);
  const ORDER = [1, 2, 3, 4, 5, 6, 0]; // 曜日のボタンは月から並べる
  // iPad は PC の Safari のふりをするので、さわれる画面かどうかでも見分ける
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const mainApp = ios ? 'ics' : 'google';
  const otherApp = ios ? 'google' : 'ics';

  let handlers = null;
  let state = null;
  let justBooked = null; // いま押したアプリ（押した直後だけ、おえたポップアップに「［追加］を押せば完了」を出す）

  const name = (d) => DiaryMenus.reminderDayNames[d];
  const when = (days, time) => ORDER.filter((d) => days.includes(d)).map(name).join('・') + ' ' + time;

  function render() {
    const row = $('reminderDays');
    row.textContent = '';
    ORDER.forEach((d) => {
      const on = state.days.includes(d);
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name(d);
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.onclick = () => {
        const days = on ? state.days.filter((x) => x !== d) : [...state.days, d];
        $('reminderError').hidden = true;
        change({ days });
      };
      row.appendChild(b);
    });
    $('reminderTime').value = state.time;
    // 日記をおえたポップアップのボタン：予約したあとは、何曜の何時に鳴るかを出す（変えたあとは予約し直すまで出さない）
    $('reminderOpenBtn').textContent = Reminder.sameAsBooked(state)
      ? DiaryMenus.reminderOpenBooked(when(state.booked.days, state.booked.time)) : DiaryMenus.reminderOpen;
    // 押した直後だけ、おえたポップアップのボタンの下に、予約したことと完了のしかた
    const done = $('reminderDone');
    done.hidden = !(justBooked && Reminder.sameAsBooked(state));
    if (!done.hidden) {
      done.textContent = DiaryMenus.reminderBooked(when(state.booked.days, state.booked.time)) + '\n' +
        (justBooked === 'ics' ? DiaryMenus.reminderAfterIos : DiaryMenus.reminderAfterGoogle);
    }

    // 通知の画面の予約の状態：予約したまま → 何曜の何時か / 予約のあと変えた → もう一度予約して、前の予定を消す
    const status = $('reminderStatus');
    const booked = state.booked;
    status.hidden = !booked;
    if (!booked) return;
    if (Reminder.sameAsBooked(state)) {
      status.className = 'reminder-status';
      status.textContent = DiaryMenus.reminderBooked(when(booked.days, booked.time));
    } else {
      status.className = 'reminder-status changed';
      status.textContent = DiaryMenus.reminderChanged;
    }
  }

  function change(changes) {
    justBooked = null;
    state = handlers.onChange(changes);
    render();
  }

  // 予定のファイルを渡す（iPhone の Safari は、これで「カレンダーに追加」の画面を出す）
  function openIcs(text) {
    const a = document.createElement('a');
    a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text);
    a.download = '日記の時間.ics';
    a.click();
  }

  // Google カレンダーの予定を作る画面を、別のタブで開く（日記のページは残す）
  function openGoogle(url) {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }

  function book(app) {
    if (!state.days.length) {
      $('reminderError').textContent = DiaryMenus.reminderNeedDay;
      $('reminderError').hidden = false;
      return;
    }
    const opts = {
      days: state.days,
      time: state.time,
      minutes: Settings.reminder.minutes,
      title: DiaryMenus.reminderEvent,
      note: DiaryMenus.reminderEventNote,
      url: location.origin + location.pathname, // 日記のページ（予定の中のリンク）
    };
    if (app === 'ics') openIcs(ReminderCal.ics(opts));
    else openGoogle(ReminderCal.googleUrl(opts));
    state = handlers.onBook(app);
    justBooked = app;
    render();
    $('reminderDialog').close(); // 日記をおえたポップアップにもどる
  }

  return {
    // 日記をおえたポップアップを開き直すとき：前に押した「予約した」の一行は消す
    reset() {
      justBooked = null;
      render();
    },

    // state：Reminder.load() の形 / onChange(changes)・onBook(app)：保存して、新しい state を返す
    init({ state: s, onChange, onBook }) {
      handlers = { onChange, onBook };
      state = s;
      // settings.js の reminder.show が false のあいだは、日記をおえたポップアップに入り口を出さない（12/22 に隠した）
      $('reminderOpenBtn').hidden = !Settings.reminder.show;
      $('reminderTitle').textContent = DiaryMenus.reminderTitle;
      $('reminderNote').textContent = DiaryMenus.reminderNote;
      $('reminderDaysLabel').textContent = DiaryMenus.reminderDaysLabel;
      $('reminderTimeLabel').textContent = DiaryMenus.reminderTimeLabel;
      $('reminderBtn').textContent = DiaryMenus.reminderBook;
      $('reminderHint').textContent = ios ? DiaryMenus.reminderBookIos : DiaryMenus.reminderBookGoogle;
      $('reminderOtherBtn').textContent = ios ? DiaryMenus.reminderOtherGoogle : DiaryMenus.reminderOtherIos;
      $('reminderBackBtn').textContent = DiaryMenus.reminderBack;
      $('reminderOpenBtn').onclick = () => {
        justBooked = null;
        $('reminderError').hidden = true;
        render();
        $('reminderDialog').showModal();
      };
      $('reminderBackBtn').onclick = () => $('reminderDialog').close();
      $('reminderBtn').onclick = () => book(mainApp);
      $('reminderOtherBtn').onclick = () => book(otherApp);
      $('reminderTime').addEventListener('change', () => {
        if ($('reminderTime').value) change({ time: $('reminderTime').value });
      });
      render();
    },
  };
})();
