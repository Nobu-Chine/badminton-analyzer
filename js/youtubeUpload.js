// YouTube へ動画を送ることだけを持つ（画面には触らない）。
// 「続きから送れる」送り方（resumable upload）で、少しずつ送る。途中で止まっても、送れた所から続けられる。
// 送り先は localStorage に覚えておくので、ページを開き直しても、同じ動画を選べば続きから送れる（1週間ほど有効）。
const YouTubeUpload = (() => {
  const KEY = 'badminton-yt-uploads'; // 動画 key → { url, size, savedAt }
  const START = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status';
  const KEEP_MS = 6 * 24 * 60 * 60 * 1000; // 送り先は1週間で使えなくなるので、少し早めに捨てる

  // 失敗の種類（どう伝えるかは表示の側で決める）
  //   'auth'：ログインの期限切れ / 'no-channel'：YouTube のチャンネルがない / 'quota'：今日上げられる数を超えた
  //   'network'：ネットが切れた / 'server'：YouTube 側の一時的な不具合 / 'failed'：そのほか
  function fail(code, detail) {
    const e = new Error(code + (detail ? '：' + detail : ''));
    e.code = code;
    return e;
  }

  function sessions() {
    return Store.load(KEY, {});
  }
  function remember(key, session) {
    const all = sessions();
    if (session) all[key] = session; else delete all[key];
    Store.save(KEY, all);
  }

  // 送って、返事を待つ。onSent(送れたバイト数) で途中の進み具合を受け取れる
  function request(method, url, headers, body, onSent) {
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open(method, url);
      Object.keys(headers).forEach((k) => x.setRequestHeader(k, headers[k]));
      if (onSent) x.upload.onprogress = (e) => onSent(e.loaded);
      x.onload = () => resolve(x);
      x.onerror = () => reject(fail('network'));
      x.ontimeout = () => reject(fail('network'));
      x.send(body === undefined ? null : body);
    });
  }

  // YouTube のエラーの返事を、失敗の種類に直す
  function errorOf(x) {
    let reason = '';
    try { reason = JSON.parse(x.responseText).error.errors[0].reason || ''; } catch (e) { /* 中身がないこともある */ }
    if (reason === 'youtubeSignupRequired') return fail('no-channel');
    if (/quota|uploadLimit|rateLimit/i.test(reason)) return fail('quota', reason);
    if (x.status === 401) return fail('auth');
    if (x.status === 404 || x.status === 410) return fail('gone');
    if (x.status >= 500) return fail('server', String(x.status));
    return fail('failed', x.status + ' ' + reason);
  }

  // 送り終わりか、続きをどこから送るかを読む
  //   308：まだ途中（Range: bytes=0-N なら N+1 から） / 200・201：送り終わり（動画の情報が返る）
  function progressOf(x) {
    if (x.status === 200 || x.status === 201) {
      let id = null;
      try { id = JSON.parse(x.responseText).id; } catch (e) { /* 下で失敗にする */ }
      if (!id) throw fail('failed', '動画の ID が返ってこなかった');
      return { done: true, id };
    }
    if (x.status === 308) {
      const m = /bytes=0-(\d+)/.exec(x.getResponseHeader('Range') || '');
      return { done: false, next: m ? Number(m[1]) + 1 : 0 };
    }
    throw errorOf(x);
  }

  function auth(token) {
    if (!token) throw fail('auth');
    return { Authorization: 'Bearer ' + token };
  }

  // 新しく送り先を作る（タイトル・限定公開などはここで伝える）
  async function createSession(file, meta, token) {
    const headers = Object.assign(auth(token), {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(file.size),
      'X-Upload-Content-Type': file.type || 'video/*',
    });
    const body = JSON.stringify({
      snippet: { title: meta.title, description: meta.description, categoryId: Settings.youtube.categoryId },
      status: { privacyStatus: Settings.youtube.privacy, selfDeclaredMadeForKids: false },
    });
    const x = await request('POST', START, headers, body);
    if (x.status !== 200) throw errorOf(x);
    const url = x.getResponseHeader('Location');
    if (!url) throw fail('failed', '送り先が返ってこなかった');
    return url;
  }

  // 前に途中まで送った送り先が、どこまで受け取っているかを聞く
  async function askProgress(url, size, token) {
    const headers = Object.assign(auth(token), { 'Content-Range': 'bytes */' + size });
    return progressOf(await request('PUT', url, headers));
  }

  // 動画を送る。送り終わったら YouTube の動画の ID を返す
  //   meta：{ key, title, description } / getToken()：今使えるログインの許可（なければ null）
  //   onProgress(0〜1)：進み具合
  async function upload(file, meta, getToken, onProgress) {
    let session = sessions()[meta.key];
    if (session && (session.size !== file.size || Date.now() - session.savedAt > KEEP_MS)) session = null;
    let offset = 0;
    if (session) {
      try {
        const p = await askProgress(session.url, file.size, getToken());
        if (p.done) { remember(meta.key, null); onProgress(1); return p.id; }
        offset = p.next;
      } catch (e) {
        if (e.code !== 'gone') throw e;
        session = null; // 送り先が使えなくなっていたら、最初から送り直す
      }
    }
    if (!session) {
      session = { url: await createSession(file, meta, getToken()), size: file.size, savedAt: Date.now() };
      remember(meta.key, session);
      offset = 0;
    }
    onProgress(offset / file.size);
    const chunk = Settings.youtube.chunkMB * 1024 * 1024; // 256KB の倍数にする（YouTube の決まり）
    for (;;) {
      const end = Math.min(offset + chunk, file.size);
      const headers = Object.assign(auth(getToken()), { 'Content-Range': 'bytes ' + offset + '-' + (end - 1) + '/' + file.size });
      const from = offset;
      let p;
      try {
        p = progressOf(await request('PUT', session.url, headers, file.slice(from, end), (sent) => onProgress((from + sent) / file.size)));
      } catch (e) {
        if (e.code === 'gone') remember(meta.key, null);
        throw e;
      }
      if (p.done) { remember(meta.key, null); onProgress(1); return p.id; }
      offset = p.next;
      onProgress(offset / file.size);
    }
  }

  return { upload };
})();
