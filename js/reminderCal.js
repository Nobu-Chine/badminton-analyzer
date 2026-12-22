// 練習の後の通知：カレンダーに入れる予定を作る計算だけ（画面には触らない。12/22）。表示は reminderView.js。
// このアプリ（ふつうのページ）は、閉じているあいだに時刻どおり鳴らすことができない。
// そこで、選手が選んだ曜日・時刻に毎週くり返す予定を作り、スマホのカレンダーに鳴らしてもらう（サーバーなし・どこにも送らない）。
//   iPhone：予定のファイル（.ics＝カレンダーに予定を入れるファイル）の中身を作る。鳴る時刻も中に書ける
//   Android など：Google カレンダーの「予定を作る画面」のアドレスを作る。何分前に鳴るかは、その人のカレンダーの初期設定になる
// 曜日は 0＝日 〜 6＝土（Date.getDay() と同じ）。時刻は '19:00' の形。
const ReminderCal = (() => {
  const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']; // カレンダーの曜日の書き方（0＝日）
  const pad = (n) => String(n).padStart(2, '0');

  // 20261223T190000（その端末の時刻のまま。どの国でも「その土地の19時」に鳴る）
  function local(d) {
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  }

  // 最初に鳴る日時：今から先で、選んだ曜日のいちばん近い日（今日の時刻をもう過ぎていたら次の週）
  function firstAt(days, time, now) {
    const [h, m] = time.split(':').map(Number);
    for (let i = 0; i <= 7; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
      if (days.includes(d.getDay()) && d > now) return d;
    }
    return null;
  }

  function parts({ days, time, minutes, now }) {
    const start = firstAt(days, time, now || new Date());
    const end = new Date(start.getTime() + minutes * 60 * 1000);
    const rule = 'FREQ=WEEKLY;BYDAY=' + days.map((d) => CODES[d]).join(',');
    return { start, end, rule };
  }

  // 予定のファイルの文字で、意味のある記号を文字として書く
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  // 予定のファイル（.ics）の中身。予定の始まりちょうどに鳴らす（VALARM）
  //   { days, time, minutes：予定の長さ, title, note, url：日記のページ, now }
  function ics(opts) {
    const { start, end, rule } = parts(opts);
    const now = opts.now || new Date();
    const utc = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//badminton-analyzer//diary-reminder//JA',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:diary-reminder-' + now.getTime() + '@badminton-analyzer',
      'DTSTAMP:' + utc,
      'DTSTART:' + local(start),
      'DTEND:' + local(end),
      'RRULE:' + rule,
      'SUMMARY:' + esc(opts.title),
      'DESCRIPTION:' + esc(opts.note + '\n' + opts.url),
      'URL:' + opts.url,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + esc(opts.title),
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n');
  }

  // Google カレンダーの「予定を作る画面」のアドレス（開いて［保存］を押してもらう）
  function googleUrl(opts) {
    const { start, end, rule } = parts(opts);
    const q = new URLSearchParams({
      action: 'TEMPLATE',
      text: opts.title,
      details: opts.note + '\n' + opts.url,
      dates: local(start) + '/' + local(end),
      recur: 'RRULE:' + rule,
    });
    try { q.set('ctz', Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) { /* 分からなければカレンダーの設定のまま */ }
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }

  return { ics, googleUrl, firstAt };
})();
