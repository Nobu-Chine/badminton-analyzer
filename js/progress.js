// 練習テーマの進み具合の計算だけを持つ（画面には触らない）。
// 試合ごとに「テーマに当てはまる失点が、失点の何%か」を出し、前の試合と比べる。
// 試合ごとに記録した点の数が違うので、回数ではなく割合で比べる。何点あれば比べるかなどは settings.js の theme。
const Progress = (() => {
  // matches：[{ id, name, created, records }]（古い試合から）/ choice：テーマ（集計の棒と同じ形）
  // scoreOf・zoneOf：集計と同じ判定
  // 戻り値：[{ id, name, created, losses, hits, rate }]（古い試合から）
  //   rate は 0〜1。失点が少なすぎて比べられない試合は null
  function perMatch(matches, choice, { scoreOf, zoneOf }, opt = Settings.theme) {
    const hit = Stats.filterFor(choice, { zoneOf });
    return matches.map((m) => {
      const lost = m.records.filter((r) => scoreOf(r) === '失点');
      const hits = lost.filter(hit).length;
      return {
        id: m.id, name: m.name, created: m.created,
        losses: lost.length, hits,
        rate: lost.length >= opt.minLosses ? hits / lost.length : null,
      };
    });
  }

  // その試合を、それより前でいちばん新しい「比べられる試合」と比べる
  // 戻り値：{ now, prev, verdict, diff, need }
  //   verdict：'down'（減った）/ 'same'（同じくらい）/ 'up'（増えた）/ 'first'（比べる試合がまだない）
  //            / 'few'（この試合の失点が少なくて比べられない。need があと何点か）
  //   diff：割合の差（% の差。減ったらマイナス。画面には出さず、判定にだけ使う）
  function compare(rows, matchId, opt = Settings.theme) {
    const i = rows.findIndex((r) => r.id === matchId);
    if (i < 0) return null;
    const now = rows[i];
    if (now.rate === null) return { now, prev: null, verdict: 'few', diff: 0, need: opt.minLosses - now.losses };
    const prev = rows.slice(0, i).reverse().find((r) => r.rate !== null) || null;
    if (!prev) return { now, prev: null, verdict: 'first', diff: 0, need: 0 };
    const diff = Math.round((now.rate - prev.rate) * 100);
    const verdict = Math.abs(diff) < opt.samePoints ? 'same' : diff < 0 ? 'down' : 'up';
    return { now, prev, verdict, diff, need: 0 };
  }

  // いちばん新しい「比べられる試合」の結果（ホームで出す用）。なければ null
  function latest(rows, opt = Settings.theme) {
    const last = rows.slice().reverse().find((r) => r.rate !== null);
    return last ? compare(rows, last.id, opt) : null;
  }

  // 棒に出す試合：その試合までの「比べられる試合」を、新しいほうから最大 n 個（古い順に並べて返す）
  function history(rows, matchId, n = (Settings.theme.barCount)) {
    const i = rows.findIndex((r) => r.id === matchId);
    if (i < 0) return [];
    return rows.slice(0, i + 1).filter((r) => r.rate !== null).slice(-n);
  }

  return { perMatch, compare, latest, history };
})();
