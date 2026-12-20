// YouTube のリンクの読み取りと、動画の見分け方の計算だけを持つ（画面には触らない。試作 12/20）。
// 限定公開の動画も、リンクを知っていれば再生できるので、Google へのログインは使わない（一覧から選ぶ形は Google の審査が要るのでやめた）。
// 試合の記録の中では、YouTube の動画を「yt:動画のID」という見分け方（key）で覚える。ファイルの動画は「名前|大きさ」（clips.js）。
//   key に ID が入っているので、前の試合を開くと選び直さなくてもすぐ再生できる
const YouTubeLink = (() => {
  const PREFIX = 'yt:';
  const ID = /^[\w-]{11}$/; // YouTube の動画の ID は 11文字

  // 貼られた文から動画の ID を取り出す（読めなければ null）
  //   https://youtu.be/ID?si=… ／ https://www.youtube.com/watch?v=ID ／ https://m.youtube.com/… ／ /shorts/ID ／ /live/ID ／ ID だけ
  function idOf(text) {
    const s = String(text || '').trim();
    if (ID.test(s)) return s;
    let u;
    try { u = new URL(s); } catch (e) { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.split('/')[1];
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/) || [])[1];
    }
    return id && ID.test(id) ? id : null;
  }

  return {
    idOf,
    keyOf: (id) => PREFIX + id,
    // key が YouTube の動画なら ID、ファイルの動画なら null
    idOfKey: (key) => (typeof key === 'string' && key.startsWith(PREFIX) ? key.slice(PREFIX.length) : null),
    // 前の試合の一覧に出す小さな画像（YouTube が用意している画像。動画の絵は読み取れないため）
    thumbOf: (id) => 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg',
    // 縦長かを見分けるための画像（480×360。youtubeShape.js）
    imageOf: (id) => 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
    // Clips がファイルの代わりに持つもの（player.js は youtube があれば YouTube で再生する）
    source: (id) => ({ youtube: id, name: 'YouTube の動画' }),
  };
})();
