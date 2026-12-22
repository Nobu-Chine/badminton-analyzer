// 練習の後の通知の設定（データ）：選んだ曜日と時刻、予約した内容を覚える。保存の仕組みは Store（storage.js）に任せる（12/22）。
// 予約した内容（booked）を覚えるのは、あとで曜日や時刻を変えたときに「もう一度予約して、前の予定はカレンダーで消す」と伝えるため。
//   カレンダーに入った予定は、このアプリからは見えず消せない（予約したかどうかも、［追加］を押したかまでは分からない）
const Reminder = (() => {
  const KEY = 'badminton-diary-reminder';

  // { days：選んだ曜日（0＝日〜6＝土）, time：'19:00', booked：{ days, time, app：'ics'|'google' } か null }
  function load() {
    const s = Store.load(KEY, {});
    return {
      days: Array.isArray(s.days) ? s.days : [],
      time: typeof s.time === 'string' ? s.time : Settings.reminder.defaultTime,
      booked: s.booked || null,
    };
  }

  // 選んでいる曜日・時刻が、予約したときと同じか
  function sameAsBooked(s) {
    return !!s.booked && s.booked.time === s.time && s.booked.days.join() === [...s.days].sort().join();
  }

  return {
    load,
    sameAsBooked,
    // 曜日・時刻を変えた（選ぶたびに保存して、次に開いたときも同じ選び方で始める）
    update(changes) {
      return Store.save(KEY, { ...load(), ...changes });
    },
    // 次に通知が鳴る日時（予約していなければ null）。おわりの画面に出す
    next(now) {
      const b = load().booked;
      return b ? ReminderCal.firstAt(b.days, b.time, now) : null;
    },
    // ［通知を予約する］を押した
    book(app) {
      const s = load();
      return Store.save(KEY, { ...s, booked: { days: [...s.days].sort(), time: s.time, app } });
    },
  };
})();
