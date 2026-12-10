// 試合ごとの記録を管理する。どの試合を見ているかもここで持つ。
// 1つの試合には動画を何本でも入れられる（1本で1試合／ラリーごとの短い動画、どちらでもいい）。
// 保存の仕組みは Store（storage.js）に任せる。
//
// 試合の形：{ id, name, videos: [{ key, name, lastModified, youtubeId? }], records: [{ ..., videoKey }] }
//   youtubeId は YouTube に上げた動画の ID（上げていなければない）
//   key は動画の見分け用（ファイル名＋大きさ）。記録は videoKey で「どの動画の何秒目か」を持つ。
const Matches = (() => {
  const KEY = 'badminton-matches';
  const OLD_KEY = 'badminton-records'; // 試合ごとに分ける前の保存場所
  let data = { currentId: null, matches: [] };

  function save() {
    return Store.save(KEY, data);
  }

  function current() {
    return data.matches.find((m) => m.id === data.currentId) || null;
  }

  // 動画は撮影した順（ファイルの日時）、同じならファイル名順に並べる
  function sortVideos(m) {
    m.videos.sort((a, b) => (a.lastModified - b.lastModified) || a.name.localeCompare(b.name));
  }

  // 記録は 動画の順 → 動画の中の時間 の順に並べる
  function sortRecords(m) {
    const order = new Map(m.videos.map((v, i) => [v.key, i]));
    const pos = (r) => (order.has(r.videoKey) ? order.get(r.videoKey) : -1);
    m.records.sort((a, b) => (pos(a) - pos(b)) || (a.time - b.time));
  }

  // 古い形（試合に動画が1本だけ：videoKey）の試合を、今の形（videos）に直す
  function normalize(m, upgrade) {
    // 記録の形を先に今の形にする（古い記録の変換で、動画の情報が消えないように）
    m.records = m.records.map(upgrade);
    if (!Array.isArray(m.videos)) {
      m.videos = m.videoKey ? [{ key: m.videoKey, name: m.name, lastModified: 0 }] : [];
      m.records.forEach((r) => { if (r.videoKey === undefined) r.videoKey = m.videoKey || null; });
      delete m.videoKey;
    }
    // 自動で付けた名前かどうか（古い試合は名前の形から判断する）
    if (m.autoName === undefined) {
      m.autoName = m.videos.some((v) => m.name === v.name ||
        (m.name.startsWith(v.name + ' ほか') && m.name.endsWith('本')));
    }
    sortVideos(m);
    sortRecords(m);
    renameIfAuto(m);
    return m;
  }

  // 試合を作った日時（試合の id は作った時刻）。分からなければ null
  function createdOf(m) {
    const t = Number(m.id);
    return Number.isFinite(t) && t > 0 ? t : null;
  }
  const dayOf = (t) => new Date(t).toDateString();

  // 自分で名前を付けていない試合は、作った日で名前を付ける（例：「12/3 の試合」、同じ日の2つ目は「12/3 の試合（2）」）
  //   動画のファイル名（IMG_1234.MOV など）は使う人が覚えていないので使わない。自分で付けた名前は変えない
  function renameIfAuto(m) {
    const t = createdOf(m);
    if (!m.autoName || !t) return;
    const d = new Date(t);
    const sameDayBefore = data.matches.filter((x) => x !== m && x.autoName && createdOf(x) &&
      createdOf(x) < t && dayOf(createdOf(x)) === dayOf(t)).length;
    m.name = (d.getMonth() + 1) + '/' + d.getDate() + ' の試合' + (sameDayBefore > 0 ? '（' + (sameDayBefore + 1) + '）' : '');
  }

  // 今の試合の、その動画の情報（なければ null）
  function videoOf(key) {
    const m = current();
    return m ? m.videos.find((v) => v.key === key) || null : null;
  }

  // コートチェンジの点を時間順に並べ、前と同じ向きの点（意味のない点）を除く
  function withoutRepeats(points) {
    const sorted = points.slice().sort((a, b) => a.time - b.time);
    const result = [];
    sorted.forEach((p) => {
      if (result.length === 0 || result[result.length - 1].side !== p.side) result.push(p);
    });
    return result;
  }

  // その動画が入っている試合（どこにも入っていなければ null）
  function matchOfVideo(key) {
    return data.matches.find((m) => m.videos.some((v) => v.key === key)) || null;
  }

  // まだどの試合にも入っていない動画だけを、試合 m に足す
  function addNewVideos(m, videos) {
    // すでに入っている動画でも、YouTube に上げた ID を知らなければ受け取る（ほかの端末で上げた記録を読み込んだとき）
    videos.forEach((v) => {
      const have = m.videos.find((x) => x.key === v.key);
      if (have && !have.youtubeId && v.youtubeId) have.youtubeId = v.youtubeId;
    });
    videos.filter((v) => !matchOfVideo(v.key)).forEach((v) => m.videos.push(v));
    sortVideos(m);
    sortRecords(m);
    renameIfAuto(m);
  }

  return {
    // 読み込み。保存できる環境かどうかを返す
    // upgrade：古い形の記録を今の形に変える関数（記録の形のルールはここでは持たない）
    init(upgrade) {
      data = Store.load(KEY, data);
      // 分ける前の記録は「以前の記録」という試合にまとめる
      const old = Store.load(OLD_KEY, null);
      if (old && old.length > 0) {
        data.matches.push({ id: 'legacy', name: '以前の記録', videos: [], records: old });
        if (!data.currentId) data.currentId = 'legacy';
      }
      data.matches.forEach((m) => normalize(m, upgrade));
      // 動画も記録もない試合は片付ける（前の版で動画を全部消したときの残り）
      data.matches = data.matches.filter((m) => m.videos.length > 0 || m.records.length > 0);
      // 同じ日の何番目かは、全部の試合の「自動の名前か」がそろってから数え直す
      data.matches.forEach(renameIfAuto);
      // 起動したときは、どの試合も選んでいない状態から始める
      //   結果だけ振り返りたいときに、前に見ていた試合が開いていると迷うため。前の試合の一覧から選んでもらう
      data.currentId = null;
      const ok = save();
      if (ok) Store.remove(OLD_KEY);
      return ok;
    },

    // 書き出し用：全試合の記録（今見ている試合の情報は含めない）
    exportData() {
      return { app: 'badminton-analyzer', version: 2, matches: data.matches };
    },

    // 読み込んだ記録を、今の記録に足し合わせる（今ある記録は消さない）
    //   同じ試合（同じ id か、同じ動画が入っている）なら記録をまとめ、同じ記録は2つにしない
    //   新しい試合は追加する
    // 戻り値：{ ok: 保存できたか, added: 増えた記録の数 }。ファイルの形が違えば null
    importData(imported, upgrade) {
      if (!imported || !Array.isArray(imported.matches)) return null;
      let added = 0;
      imported.matches.forEach((raw) => {
        if (!raw || !Array.isArray(raw.records)) return;
        const im = normalize(Object.assign({}, raw), upgrade);
        const same = data.matches.find((m) => m.id === im.id) ||
                     im.videos.map((v) => matchOfVideo(v.key)).find(Boolean);
        if (same) {
          addNewVideos(same, im.videos);
          const ids = new Set(same.records.map((r) => r.id));
          im.records.filter((r) => !ids.has(r.id)).forEach((r) => { same.records.push(r); added++; });
          sortRecords(same);
        } else {
          data.matches.push({ id: im.id || String(Date.now()), name: im.name || '読み込んだ試合',
                              autoName: im.autoName, videos: im.videos, records: im.records });
          added += im.records.length;
        }
      });
      if (!data.currentId && data.matches.length > 0) data.currentId = data.matches[0].id;
      return { ok: save(), added };
    },

    // 選んだ動画の試合に切り替える
    //   選んだ動画が入っている試合があれば、そこに切り替えて、まだどこにも入っていない動画を足す
    //   どれも初めての動画なら、新しい試合を作る
    // videos：[{ key, name, lastModified }]
    openForVideos(videos) {
      const counts = new Map();
      videos.forEach((v) => {
        const m = matchOfVideo(v.key);
        if (m) counts.set(m, (counts.get(m) || 0) + 1);
      });
      let match = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m)[0];
      if (!match) {
        match = { id: String(Date.now()), name: '', autoName: true, videos: [], records: [] };
        data.matches.push(match);
      }
      addNewVideos(match, videos);
      data.currentId = match.id;
      return save();
    },

    // 今の試合に動画を足す（試合がなければ新しく作る）
    // 戻り値：{ ok: 保存できたか, added: 足した動画, skipped: 別の試合に入っていて足さなかった動画 }
    //   skipped は [{ name: 動画の名前, matchName: 入っている試合の名前 }]
    addVideos(videos) {
      const m = current();
      if (!m) return { ok: this.openForVideos(videos), added: videos, skipped: [] };
      const added = videos.filter((v) => !matchOfVideo(v.key));
      const skipped = videos
        .map((v) => ({ v, owner: matchOfVideo(v.key) }))
        .filter(({ owner }) => owner && owner !== m)
        .map(({ v, owner }) => ({ name: v.name, matchName: owner.name }));
      addNewVideos(m, added);
      return { ok: save(), added, skipped };
    },

    select(id) {
      data.currentId = id;
      return save();
    },

    list() {
      return data.matches.map((m) => ({ id: m.id, name: m.name, count: m.records.length }));
    },

    currentId() {
      return data.currentId;
    },

    // 今の試合の名前など：{ name, autoName: 自動で付けた名前か, created: 作った日時（ミリ秒。分からなければ null） }
    //   試合の id は作った時刻（Date.now）なので、そこから作った日を出す
    currentInfo() {
      const m = current();
      if (!m) return null;
      return { name: m.name, autoName: !!m.autoName, created: createdOf(m), cover: m.cover || null };
    },

    // 動画の見た目（小さな画像と長さ）を覚える。前の試合の一覧で、どの動画かを見て分かるように
    //   look：{ thumb: 画像の文字列, duration: 秒 }。その動画が入っている試合に保存する
    setVideoLook(key, look) {
      const m = matchOfVideo(key);
      const v = m && m.videos.find((x) => x.key === key);
      if (!v) return true;
      v.thumb = look.thumb;
      v.duration = look.duration;
      return save();
    },
    hasVideoLook(key) {
      const m = matchOfVideo(key);
      const v = m && m.videos.find((x) => x.key === key);
      return !!(v && v.thumb);
    },

    // 前の試合の一覧用：[{ id, name, count, created, cover, videos: [{ key, thumb, duration }] }]（新しい試合から）
    //   cover：自分で選んだ一覧の画像（なければ null）
    history() {
      return data.matches
        .map((m) => ({
          id: m.id, name: m.name, count: m.records.length,
          created: createdOf(m), cover: m.cover || null,
          videos: m.videos.map((v) => ({ key: v.key, thumb: v.thumb || null, duration: v.duration || null })),
        }))
        .sort((a, b) => (b.created || 0) - (a.created || 0));
    },

    // 試合に名前を付ける（自分で付けた名前は、動画を足しても付け直さない）。id がなければ今の試合
    rename(name, id = data.currentId) {
      const m = data.matches.find((x) => x.id === id);
      if (m && name) { m.name = name; m.autoName = false; }
      return save();
    },

    // 試合を消す（前の試合の一覧の［削除］）。今開いている試合なら、どの試合も選んでいない状態にする
    // 戻り値：{ ok: 保存できたか, removed: restoreMatch に渡すと元に戻せるもの（なければ null） }
    removeMatch(id) {
      const index = data.matches.findIndex((m) => m.id === id);
      if (index < 0) return { ok: true, removed: null };
      const [match] = data.matches.splice(index, 1);
      const wasCurrent = data.currentId === id;
      if (wasCurrent) data.currentId = null;
      return { ok: save(), removed: { match, index, wasCurrent } };
    },

    // ===== 元に戻す（8秒の［元に戻す］と、最近削除した項目から。trash.js） =====
    // どれも戻り値は { ok: 保存できたか, restored: 戻せたか, reason: 戻せなかった理由（'noMatch' / 'noVideo'） }
    // select：戻した試合を開くか（消した直後の［元に戻す］は、消す前と同じ状態にするので開く。ホームの一覧から戻すときは開かない）

    // 消した試合を元の場所に戻す。開いていた試合なら、また開く（もう戻っていれば何もしない）
    restoreMatch(removed, select = true) {
      if (!removed) return { ok: true, restored: false };
      if (!data.matches.some((m) => m.id === removed.match.id)) {
        data.matches.splice(Math.min(removed.index, data.matches.length), 0, removed.match);
      }
      if (select && removed.wasCurrent) data.currentId = removed.match.id;
      return { ok: save(), restored: true };
    },

    // 今の試合の、前の試合の一覧に出す画像を自分で決める（thumb：画像の文字列）
    setCover(thumb) {
      const m = current();
      if (m && thumb) m.cover = thumb;
      return save();
    },

    // 今の試合の動画（撮影順）：[{ key, name, youtubeId }]
    videos() {
      const m = current();
      return m ? m.videos.map((v) => ({ key: v.key, name: v.name, youtubeId: v.youtubeId || null })) : [];
    },

    // YouTube に上げた動画の ID を覚える。上げている間に試合を切り替えても、その動画が入っている試合に入れる
    setYoutubeId(key, id) {
      const m = matchOfVideo(key);
      const v = m && m.videos.find((x) => x.key === key);
      if (!v) return true; // 上げている間に試合から外された
      v.youtubeId = id;
      return save();
    },

    // 今の試合で、その動画に付いている記録の数
    recordCountOfVideo(key) {
      const m = current();
      return m ? m.records.filter((r) => r.videoKey === key).length : 0;
    },

    // その動画の記録・ラリーの印・コートチェンジだけを消して、最初からにする（動画は試合に残す）
    clearVideoData(key) {
      const m = current();
      if (!m) return save();
      m.records = m.records.filter((r) => r.videoKey !== key);
      const v = m.videos.find((x) => x.key === key);
      if (v) { v.rallies = []; v.sides = []; v.calib = null; }
      return save();
    },

    // 今の試合から動画を外す。その動画に付けた記録も一緒に消す（動画ファイル自体には触らない）
    // 確認は出さず、［元に戻す］で戻せるようにする
    // 戻り値：{ ok: 保存できたか, removed: restoreVideo に渡すと元に戻せるもの（なければ null） }
    removeVideo(key) {
      const m = current();
      if (!m) return { ok: save(), removed: null };
      const videoIndex = m.videos.findIndex((v) => v.key === key);
      if (videoIndex < 0) return { ok: save(), removed: null };
      const removed = {
        matchId: m.id, name: m.name, video: m.videos[videoIndex], videoIndex,
        records: m.records.filter((r) => r.videoKey === key), match: null, matchIndex: -1,
      };
      m.videos = m.videos.filter((v) => v.key !== key);
      m.records = m.records.filter((r) => r.videoKey !== key);
      if (m.videos.length === 0 && m.records.length === 0) {
        // 動画も記録もなくなった試合は、試合ごと消して、残っている試合に切り替える
        removed.match = m;
        removed.matchIndex = data.matches.indexOf(m);
        data.matches = data.matches.filter((x) => x !== m);
        data.currentId = data.matches.length > 0 ? data.matches[0].id : null;
      } else {
        renameIfAuto(m);
      }
      return { ok: save(), removed };
    },

    // 外した動画と、その記録を元に戻す。最後の1本で試合ごと消えていたら、試合も戻す
    //   試合をあとから別に消していたら戻せない（先に試合を戻してもらう）
    restoreVideo(removed, select = true) {
      if (!removed) return { ok: true, restored: false };
      let m = data.matches.find((x) => x.id === removed.matchId);
      if (!m) {
        if (!removed.match) return { ok: true, restored: false, reason: 'noMatch' };
        m = removed.match;
        data.matches.splice(Math.min(removed.matchIndex, data.matches.length), 0, m);
      }
      if (!m.videos.some((v) => v.key === removed.video.key)) {
        m.videos.splice(Math.min(removed.videoIndex, m.videos.length), 0, removed.video);
      }
      const ids = new Set(m.records.map((r) => r.id));
      removed.records.filter((r) => !ids.has(r.id)).forEach((r) => m.records.push(r));
      sortRecords(m);
      if (m.autoName) m.name = removed.name;
      if (select) data.currentId = m.id;
      return { ok: save(), restored: true };
    },

    // 1件の記録を元に戻す。試合や、その記録の動画をあとから消していたら戻せない（先にそちらを戻してもらう）
    restoreRecord(removed, select = true) {
      if (!removed) return { ok: true, restored: false };
      const m = data.matches.find((x) => x.id === removed.matchId);
      if (!m) return { ok: true, restored: false, reason: 'noMatch' };
      const r = removed.record;
      if (r.videoKey && !m.videos.some((v) => v.key === r.videoKey)) return { ok: true, restored: false, reason: 'noVideo' };
      if (!m.records.some((x) => x.id === r.id)) {
        m.records.push(r);
        sortRecords(m);
      }
      if (select) data.currentId = m.id;
      return { ok: save(), restored: true };
    },

    // ===== コートチェンジ：自分が画面の左右どちらにいるかを、動画の時間ごとに持つ =====
    // 動画ごとに sides: [{ time, side }]（時間順、side は 'left' か 'right'）。
    // 「その時間から、自分はこちら側」という意味。向きが変わらない点は持たない。

    // その動画のその時間に、自分が左右どちらにいるか
    //   この動画に設定がなければ、前の動画の最後の向きを引き継ぐ（ラリーごとの動画のため）
    //   どこにも設定がなければ fallback
    sideAt(key, time, fallback) {
      const m = current();
      const i = m ? m.videos.findIndex((v) => v.key === key) : -1;
      if (i < 0) return fallback;
      const points = m.videos[i].sides || [];
      if (points.length > 0) {
        const hit = points.filter((p) => p.time <= time + 0.05).pop();
        return (hit || points[0]).side;
      }
      for (let j = i - 1; j >= 0; j--) {
        const prev = m.videos[j].sides || [];
        if (prev.length > 0) return prev[prev.length - 1].side;
      }
      return fallback;
    },

    // その時間から、自分は side 側（コートチェンジ）
    //   1秒以内にある設定は置き換える
    //   初めて押したのが動画の途中なら、それより前は反対側だったとみなす（コートチェンジで押したと考える）
    setSide(key, time, side) {
      const v = videoOf(key);
      if (!v) return save();
      let points = (v.sides || []).filter((p) => Math.abs(p.time - time) > 1);
      if (points.length === 0) {
        if (time <= 2) time = 0;
        else points.push({ time: 0, side: side === 'left' ? 'right' : 'left' });
      }
      points.push({ time, side });
      v.sides = withoutRepeats(points);
      return save();
    },

    // 記録の準備（動画の上でコートの四隅をタップした結果）：{ img: 映像の4点, court: コートの4点, w, h }。なければ null
    calibOf(key) {
      const v = videoOf(key);
      return v && v.calib ? v.calib : null;
    },
    setCalib(key, calib) {
      const v = videoOf(key);
      if (v) v.calib = calib;
      return save();
    },

    // その動画のコートチェンジの一覧（時間順）
    sideChanges(key) {
      const v = videoOf(key);
      return v && v.sides ? v.sides.map((p) => ({ time: p.time, side: p.side })) : [];
    },

    // ラリーの印：動画ごとに rallies: [時間, ...]（ラリーの始まり、時間順）

    rallyStarts(key) {
      const v = videoOf(key);
      return v && v.rallies ? v.rallies.slice() : [];
    },

    // ラリーの始まりを足す（すぐ近くに印があれば足さない）
    addRallyStart(key, time) {
      const v = videoOf(key);
      if (!v) return save();
      const list = v.rallies || [];
      if (!list.some((t) => Math.abs(t - time) < Settings.rallyMinGap)) {
        v.rallies = list.concat([time]).sort((a, b) => a - b);
      }
      return save();
    },

    // ラリーの印を1つ消す（index は rallyStarts の並びの番号）
    // その動画のラリーの印を全部消す（つなぎ目で区切り直すとき）
    clearRallyStarts(key) {
      const v = videoOf(key);
      if (v) v.rallies = [];
      return save();
    },

    removeRallyStart(key, index) {
      const v = videoOf(key);
      if (v && v.rallies) v.rallies.splice(index, 1);
      return save();
    },

    // コートチェンジを1つ消す（index は sideChanges の並びの番号）
    removeSideChange(key, index) {
      const v = videoOf(key);
      if (!v || !v.sides) return save();
      const points = v.sides.slice();
      points.splice(index, 1);
      v.sides = withoutRepeats(points);
      return save();
    },

    // 今の試合の動画の見分け用 key（撮影順）
    videoKeys() {
      const m = current();
      return m ? m.videos.map((v) => v.key) : [];
    },

    // 記録の動画が、今の試合の何本目か（1から）。動画が1本以下の試合や不明なら null
    videoNumber(record) {
      const m = current();
      if (!m || m.videos.length < 2) return null;
      const i = m.videos.findIndex((v) => v.key === record.videoKey);
      return i < 0 ? null : i + 1;
    },

    // 今見ている試合の記録（試合がなければ空）
    records() {
      const m = current();
      return m ? m.records : [];
    },

    // 全試合の記録をまとめたもの（集計用）
    allRecords() {
      return data.matches.flatMap((m) => m.records);
    },

    addRecord(record) {
      const m = current();
      if (!m) return save();
      record.id = Date.now();
      m.records.push(record);
      sortRecords(m);
      return save();
    },

    // 保存済みの記録を、同じ id のまま上書きする
    updateRecord(record) {
      const m = current();
      if (m) m.records = m.records.map((r) => (r.id === record.id ? record : r));
      return save();
    },

    // 今の試合の記録を1件消す。確認は出さず、元に戻せるようにする
    // 戻り値：{ ok: 保存できたか, removed: restoreRecord に渡すと元に戻せるもの（なければ null） }
    removeRecord(id) {
      const m = current();
      const record = m ? m.records.find((r) => r.id === id) : null;
      if (!record) return { ok: save(), removed: null };
      m.records = m.records.filter((r) => r.id !== id);
      return { ok: save(), removed: { matchId: m.id, record } };
    },
  };
})();
