// 記録の準備の画面で、動画の枠の中を2本指で広げて拡大する（試作 spike/landing の zoom.js と同じ）。
// 2本指で広げて拡大する（2本指のまま動かすと、見る場所も動く）。
// 拡大は中身（動画と透明の板）を CSS で大きくするだけ。タップの位置は板の見た目の大きさから計算し直すので、拡大してもずれない。
// stage：枠（はみ出しを隠す） / inner：中身（動画と板） / onChange()：拡大が変わったとき（描き直し用）
const CalibZoom = (() => {
function create(stage, inner, { onChange }) {
  const MAX = 6;
  const pointers = new Map(); // 指の番号 → { pos: 枠の中の位置, at: 最後に動いた時刻 }
  const STALE_MS = 2000;      // これより長く動きのない指は、離したのに知らせが来なかったとみなす
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let start = null;      // 2本指を置いたときの様子
  let pinching = false;  // 2本指を使い始めてから、全部の指を離すまで true（その間は点を置かない）

  const posOf = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const two = () => [...pointers.values()].slice(0, 2).map((v) => v.pos);
  const dist = ([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  function apply() {
    // 中身が枠からはみ出さない範囲に、動かす量をおさめる
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    tx = Math.min(0, Math.max(w - w * scale, tx));
    ty = Math.min(0, Math.max(h - h * scale, ty));
    inner.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
    onChange();
  }

  // 板より先に指の数を数えたいので、枠で先に受け取る（capture）
  stage.addEventListener('pointerdown', (e) => {
    // iPhone では「指を離した」が届かず、指が残ったままになることがある。そのままだと、ずっと拡大中とみなされて
    // 点が置けなくなるので、しばらく動きのない指は捨てる。触れている指が0本なら、拡大中も解除する
    const now = Date.now();
    pointers.forEach((v, id) => { if (now - v.at > STALE_MS) pointers.delete(id); });
    if (pointers.size === 0) { pinching = false; start = null; }
    pointers.set(e.pointerId, { pos: posOf(e), at: now });
    if (pointers.size === 2) {
      pinching = true;
      const pts = two();
      start = { dist: dist(pts) || 1, mid: mid(pts), scale, tx, ty };
    }
  }, true);

  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { pos: posOf(e), at: Date.now() });
    if (pointers.size < 2 || !start) return;
    const pts = two();
    const m = mid(pts);
    const next = Math.min(MAX, Math.max(1, start.scale * dist(pts) / start.dist));
    // 指の間にあった所が、指の間に来たままになるように動かす
    const cx = (start.mid[0] - start.tx) / start.scale;
    const cy = (start.mid[1] - start.ty) / start.scale;
    scale = next;
    tx = m[0] - cx * scale;
    ty = m[1] - cy * scale;
    apply();
  }, true);

  const release = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) start = null;
    // 全部の指を離したら終わり。板の「離した」より後にするため、少し遅らせる
    if (pointers.size === 0) setTimeout(() => { pinching = false; }, 0);
  };
  stage.addEventListener('pointerup', release, true);
  stage.addEventListener('pointercancel', release, true);

  return {
    isPinching: () => pinching,
    scale: () => scale,
    reset() { scale = 1; tx = 0; ty = 0; apply(); },
  };
}

return { create };
})();
