// 記録のルール。ルールを変えるときは、このファイルだけ直せばいい。
//
// 基本ルール：「誰が」と「ショット」は、いつも最後にシャトルを打った人とその球。
//   決まった：打った球を相手が返せなかった（取れなかった／触ったが返せなかった）
//   ミス　　：打った人の失敗（ネットにかける／アウト など）
const Rules = (() => {
  // 誰が・どうなったか で得点／失点が決まる
  //   自分が決めた → 得点   自分がミス → 失点
  //   相手が決めた → 失点   相手がミス → 得点
  function score(record) {
    const mine = record.player === '自分';
    const won = record.outcome === '決まった';
    return mine === won ? '得点' : '失点';
  }

  // 前の球を打ったのは、決めた人の相手
  function setupBy(record) {
    return record.player === '自分' ? '相手' : '自分';
  }

  // 「甘かった球」を打った人。失点のときは、いつも自分が上げた球（自分のミスでも、相手に決められたときでも）
  //   得点の古い記録（前の形の「きっかけ」）は、決めた人の相手
  function sweetBallBy(record) {
    return score(record) === '失点' ? '自分' : setupBy(record);
  }

  // 落ちた場所（タップした位置）から、ネット前／中盤／コート奥を判定する。コートの外なら null
  // 座標はネットが y=0。相手コートでも自分コートでも、ネットからの距離で考える
  function zone(record) {
    const c = Settings.court;
    const depth = Math.abs(record.y);
    if (record.x < 0 || record.x > c.width || depth > c.half) return null;
    if (depth <= c.shortLine) return 'ネット前';
    if (depth >= c.half * (1 - Settings.backZoneRatio)) return 'コート奥';
    return '中盤';
  }

  // 失点の記録か（誰が・どうなった が両方選ばれていて、失点になるとき）
  function isLoss(record) {
    return !!record.player && !!record.outcome && score(record) === '失点';
  }

  // 場面（options.js で、場面ごとに選択肢を分けるときの名前）。誰が・どうなった がそろうまでは null
  function scene(record) {
    if (!record.player || !record.outcome) return null;
    return (record.player === '自分' ? 'my' : 'their') + (record.outcome === 'ミス' ? 'Miss' : 'Win');
  }

  // 今の場面で出す選択肢（'名前' か { label, note } の並び）
  function choicesFor(key, draft) {
    const o = Options[key];
    if (Array.isArray(o)) return o;
    return o[scene(draft)] || [];
  }
  const labelOf = (choice) => (typeof choice === 'string' ? choice : choice.label);

  // 選んである値が、今の場面の選択肢にない項目（場面を変えたときや、名前を変える前の値）
  //   場面で選択肢が変わる項目だけを見る（「動きが遅れた」のように両方にあるものは残る）
  const bySceneKeys = Object.keys(Options).filter((key) =>
    !Array.isArray(Options[key]) && Object.values(Options[key]).every(Array.isArray));
  function invalidKeys(draft) {
    return bySceneKeys.filter((key) =>
      draft[key] && !choicesFor(key, draft).some((c) => c && labelOf(c) === draft[key]));
  }

  // 今の入力内容では使わない項目（入力画面では隠して、値も消す）
  //   決まり方：「決まった」のときだけ
  //   ミスの種類：「ミス」のときだけ
  //   原因：失点のときだけ
  //   甘かった球：原因で「甘い球を上げた」を選んだときだけ
  function inactiveKeys(draft) {
    const keys = [];
    if (draft.outcome !== '決まった') keys.push('winType');
    if (draft.outcome !== 'ミス') keys.push('missType');
    if (!isLoss(draft)) keys.push('cause');
    if (!isLoss(draft) || draft.cause !== '甘い球を上げた') keys.push('setupShot');
    return keys;
  }

  // まだ選ばれていない必須項目の名前を返す（コース・決まり方は選ばなくてもいい）
  function missingItems(draft) {
    const inactive = inactiveKeys(draft);
    const list = [];
    if (!draft.player) list.push('誰が');
    if (!draft.shot) list.push('ショットの種類');
    if (!draft.outcome) list.push('どうなった');
    if (!inactive.includes('missType') && !draft.missType) list.push('ミスの種類');
    if (!inactive.includes('cause') && !draft.cause) list.push('失点の原因');
    if (!inactive.includes('setupShot') && !draft.setupShot) list.push('甘かった球');
    return list;
  }

  // 古い形で保存した記録を、今の形に変換する
  function upgrade(record) {
    let r = record;

    // 1. いちばん最初の形（result: 得点／ミス）→ すべて「自分のショット」として扱う
    if (!r.player) {
      const old = { ネット: 'ネットにかける' };
      r = {
        id: r.id, time: r.time, x: r.x, y: r.y,
        player: '自分',
        shot: r.shot,
        course: null,
        outcome: r.result === '得点' ? '決まった' : 'ミス',
        missType: r.missType ? (old[r.missType] || r.missType) : null,
      };
    }

    // 2. 「拾えなかった」を自分のミスとして付けていた形
    //    → 最後に打ったのは相手で、その球が決まった、に直す（ショットはもともと飛んできた球）
    const notReturned = {
      'ネット前に落ちる': '取れなかった',
      'コート奥に落ちる': '取れなかった',
      'レシーブミス': '触ったが返せなかった',
    };
    if (r.outcome === 'ミス' && notReturned[r.missType]) {
      r = Object.assign({}, r, {
        player: setupBy(r), // 自分 ↔ 相手 を入れ替える
        outcome: '決まった',
        winType: notReturned[r.missType],
        missType: null,
      });
    }

    // 3. 「きっかけ：前の球が甘かった」の形 → 失点なら原因「甘い球を上げた」に変える
    //    （得点の記録は原因を付けないので、きっかけだけ消す。甘かった球は一覧の文に残す）
    if ('setup' in r) {
      r = Object.assign({}, r);
      if (score(r) === '失点' && (r.setup || r.setupShot)) r.cause = '甘い球を上げた';
      delete r.setup;
    }

    // 4. 失点の原因を場面ごとの選択肢に変えた（12/04）→ 古い名前を新しい名前に読み替える
    const renamed = OLD_CAUSE[scene(r)];
    if (r.cause && renamed && renamed[r.cause]) r = Object.assign({}, r, { cause: renamed[r.cause] });
    return r;
  }

  // 失点の原因の古い名前 → 新しい名前（場面ごと）。記録は消さずに、名前だけ読み替える
  //   相手に決められた＋ショット自体 は、今の選択肢のどれとも合わないので「（旧）」を付けて残す
  const OLD_CAUSE = {
    myMiss: {
      'ショット自体': '余裕があったのにミスした',
      '甘い球を上げた': '前の球が甘くて攻められた',
      '相手が上手い': '相手の球が良かった',
    },
    theirWin: {
      'ショット自体': '（旧）ショット自体',
      '相手が上手い': '相手の球が良かった',
    },
  };

  return { score, setupBy, sweetBallBy, zone, isLoss, scene, choicesFor, labelOf, inactiveKeys, invalidKeys, missingItems, upgrade };
})();
