// 「前の試合の課題」が良くなったかの計算だけを持つ（画面には触らない）。
// 課題は自動で決める：前の試合でいちばん多かった失点の原因（weakness.js の「原因」）。
//   12/21 に、自分で［これを練習する］で決める練習テーマをやめた。試合の分析は年に数回なので、決めたテーマを外す・変える管理はいらない。
//   毎日の目標は練習日記（PDCA）が受け持つ
// 試合ごとに「課題に当てはまる失点が、失点の何%か」を出し、前の試合と比べる。
// 試合ごとに記録した点の数が違うので、回数ではなく割合で比べる。何点あれば比べるかなどは settings.js の theme。
const Progress = (() => {
  // matches：[{ id, name, created, records }]（古い試合から）/ choice：課題（集計の棒と同じ形）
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

  // 棒に出す試合：その試合までの「比べられる試合」を、新しいほうから最大 n 個（古い順に並べて返す）
  function history(rows, matchId, n = (Settings.theme.barCount)) {
    const i = rows.findIndex((r) => r.id === matchId);
    if (i < 0) return [];
    return rows.slice(0, i + 1).filter((r) => r.rate !== null).slice(-n);
  }

  // その試合の「前の試合の課題」と、その結果
  //   前の試合＝それより前でいちばん新しい「比べられる試合」（失点が settings.js の theme.minLosses 点以上）
  //   fns：{ scoreOf, zoneOf }（集計と同じ判定）
  // 戻り値：{ name: 課題（原因の名前）, result: compare の結果, bars: 棒に出す試合 }。比べられなければ null
  function focus(matches, matchId, fns, opt = Settings.theme) {
    const i = matches.findIndex((m) => m.id === matchId);
    const enough = (m) => m.records.filter((r) => fns.scoreOf(r) === '失点').length >= opt.minLosses;
    if (i < 0 || !enough(matches[i])) return null;
    const prev = matches.slice(0, i).reverse().find(enough);
    if (!prev) return null;
    const line = Weakness.find(Stats.summarize(prev.records, fns)).lines.find((l) => l.choice.key === 'cause');
    if (!line) return null;
    const rows = perMatch(matches, line.choice, fns, opt);
    return { name: line.choice.label, result: compare(rows, matchId, opt), bars: history(rows, matchId) };
  }

  // いちばん新しい「比べられる試合」の課題と結果（ホーム・入口で出す用）。なければ null
  function latestFocus(matches, fns, opt = Settings.theme) {
    const enough = (m) => m.records.filter((r) => fns.scoreOf(r) === '失点').length >= opt.minLosses;
    const last = matches.slice().reverse().find(enough);
    return last ? focus(matches, last.id, fns, opt) : null;
  }

  return { perMatch, compare, history, focus, latestFocus };
})();
