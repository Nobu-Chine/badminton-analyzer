// 記録一覧の表示
const RecordList = (() => {
  const list = document.getElementById('records');
  let handlers = null;

  // onSelect(record)：記録を押したとき / onDelete(record)：「削除」を押したとき
  // scoreOf(record)：'得点' か '失点' を返す関数
  // setupByOf(record)：甘かった前の球を打った人（'自分' か '相手'）を返す関数
  // zoneOf(record)：落ちた場所（'ネット前' / '中盤' / 'コート奥'、コート外は null）を返す関数
  // videoNumberOf(record)：試合の何本目の動画か（動画が1本の試合では null）
  // isPlayable(record)：その記録の動画が今読み込まれているか
  function init({ onSelect, onEdit, onDelete, scoreOf, setupByOf, zoneOf, videoNumberOf, isPlayable }) {
    handlers = { onSelect, onEdit, onDelete, scoreOf, setupByOf, zoneOf, videoNumberOf, isPlayable };
  }

  // 例：「自分 クリア（ストレート） バックアウト」
  //     「相手 ドロップ 決まった（ネット前・取れなかった）」
  //     「相手 プッシュ 決まった（ネット前） ← 自分のピンが甘い」
  //     「自分 クリア バックアウト［原因：動きが遅れた］」
  function describe(r) {
    let text = r.player + ' ' + r.shot;
    if (r.course) text += '（' + r.course + '）';
    if (r.outcome === 'ミス') {
      text += ' ' + r.missType;
    } else {
      const detail = [handlers.zoneOf(r), r.winType].filter(Boolean);
      text += ' 決まった' + (detail.length ? '（' + detail.join('・') + '）' : '');
    }
    if (r.setupShot) text += ' ← ' + handlers.setupByOf(r) + 'の' + r.setupShot + 'が甘い';
    // 失点の原因（「甘い球を上げた」は上の文で分かるので出さない）
    if (r.cause && r.cause !== '甘い球を上げた') text += '［原因：' + r.cause + '］';
    return text;
  }

  // activeId：「順に再生」で今流している記録の id（目立たせる）。なければ null
  // emptyText：記録がないときに出す文（次にできることを書く）
  function render(records, activeId = null, emptyText = 'まだ記録はありません') {
    list.innerHTML = '';
    if (records.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = emptyText;
      list.appendChild(li);
      return;
    }
    records.forEach((r) => {
      const li = document.createElement('li');
      const score = handlers.scoreOf(r);
      const no = handlers.videoNumberOf(r);
      // 動画が選ばれていない記録は薄く表示する
      li.classList.toggle('no-video', !handlers.isPlayable(r));
      li.classList.toggle('active', r.id === activeId);
      // どの動画にも付いていない記録（見本の試合など）は、時間を出さない（見る動画がなく、意味がないため）
      li.innerHTML =
        '<span class="time">' + (no ? '<span class="clip-no">動画' + no + '</span>' : '') +
          (r.videoKey ? Player.formatTime(r.time) : '') + '</span>' +
        '<span class="tag ' + (score === '得点' ? 'point' : 'miss') + '">' + score + '</span>' +
        '<span class="rec-text"></span>' +
        '<span class="rec-actions"><button class="edit-btn">直す</button><button class="del-btn">削除</button></span>';
      const text = li.querySelector('.rec-text');
      text.textContent = describe(r);
      // メモがあれば、その記録の下に小さく出す
      if (r.memo) {
        const memo = document.createElement('span');
        memo.className = 'rec-memo';
        memo.textContent = 'メモ：' + r.memo;
        text.appendChild(memo);
      }

      li.onclick = () => handlers.onSelect(r);
      // 直す・削除（一覧の再生処理が動かないように止める）
      li.querySelector('.edit-btn').onclick = (e) => {
        e.stopPropagation();
        handlers.onEdit(r);
      };
      li.querySelector('.del-btn').onclick = (e) => {
        e.stopPropagation();
        handlers.onDelete(r);
      };
      list.appendChild(li);
    });
  }

  return { init, render };
})();
