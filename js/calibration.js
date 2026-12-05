// 記録の準備：動画の上でコートの四隅を順に置いてもらい、映像 → コートの変換の式を作る。
// 指を置いたまま動かして合わせ、離した所に点を置く。置いた点はあとから指でつかんで動かせる。
// 角が見えないときは、先に見えている線の交わる点を置き、動画の上で置いた所を確かめてもらってから、
// 「コートのどの点か」を選んでもらう（この順番なら iPhone でも動く。試作 spike/landing で確かめた）。
const Calibration = (() => {
  const MIN_AREA = 8; // 4点が作る四角形がこれより小さい（m²）と、正確に変換できない
  const GRAB = 28;    // 置いた点から画面上で何px以内を押したら「つかんだ」とみなすか

  // canvas：動画の上に重ねた透明の板 / video：動画
  // onChange()：点が増えた・動いたとき / isBlocked()：true の間は点を置かない（2本指で拡大中・図が開いているとき）
  // onNeedLabel(番号)：見えない角の代わりに置いた点が、コートのどの交わる点かを聞くとき
  function create(canvas, video, { onChange, isBlocked, onNeedLabel }) {
    const { CORNERS, CORNER_LABELS, quadArea } = CourtPoints;
    let points = [];   // 動画のピクセル [[x, y], ...]（最大4つ）
    let courtPts = []; // それぞれの点がコートのどこか（ふつうは四隅。見えない角は代わりに選んだ交わる点）
    let wantSub = false; // 次に置く点は「代わりの点」（コートのどこかは、置いたあとで選ぶ）
    let checking = false; // 代わりの点を置いて、動画の上で置いた所を確かめている途中（まだ図では選んでいない）
    let drag = null;   // 指を置いている間：{ index: つかんだ点の番号（新しい点なら -1）, pos, from }

    // 画面上の位置を、動画の元のピクセルに直す（拡大していても、板の見た目の大きさから計算するのでずれない）
    function toImage(e) {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * video.videoWidth, (e.clientY - r.top) / r.height * video.videoHeight];
    }

    function grabbed(e) {
      const r = canvas.getBoundingClientRect();
      const s = r.width / video.videoWidth;
      return points.findIndex(([x, y]) => Math.hypot(x * s - (e.clientX - r.left), y * s - (e.clientY - r.top)) < GRAB);
    }

    // 指の操作を取り消す（2本指で拡大し始めたとき）
    function cancel() {
      if (!drag) return;
      if (drag.index >= 0) points[drag.index] = drag.from;
      drag = null;
      onChange();
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!video.videoWidth) return;
      if (isBlocked()) { cancel(); return; }
      let index = grabbed(e);
      // 確かめている途中は、ほかの所を押すと、確かめている点をそこへ動かす（置き直し）
      if (index < 0 && checking) index = points.length - 1;
      if (index < 0 && points.length >= 4) return; // 四隅がそろったあとは、置いた点を動かすだけ
      const pos = toImage(e);
      drag = { index, pos, from: index >= 0 ? points[index] : null };
      if (index >= 0 && checking) points[index] = pos;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* なくても動く */ }
      onChange();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (isBlocked()) { cancel(); return; }
      drag.pos = toImage(e);
      if (drag.index >= 0) points[drag.index] = drag.pos;
      onChange();
    });
    canvas.addEventListener('pointerup', () => {
      if (!drag) return;
      const { index, pos } = drag;
      drag = null;
      if (isBlocked()) { onChange(); return; }
      if (index < 0 && points.length < 4) {
        points.push(pos);
        if (wantSub) {
          courtPts.push(null); // コートのどこかは、置いた所を確かめたあと、図で選んでもらう
          wantSub = false;
          checking = true;
          onChange();
          return;
        }
        courtPts.push(CORNERS[courtPts.length]);
      }
      onChange();
    });
    canvas.addEventListener('pointercancel', cancel);

    const ready = () => points.length === 4 && courtPts.every(Boolean) && quadArea(courtPts) >= MIN_AREA;

    return {
      points: () => points,
      count: () => points.length,
      // 次に置いてもらう点の名前（そろっている・代わりの点がまだコートのどこか決まっていなければ null）
      nextLabel: () => {
        if (points.length >= 4 || courtPts.includes(null)) return null;
        return wantSub ? '見えている線の交わる点' : CORNER_LABELS[points.length] + 'の角';
      },
      // これから点を置く所・確かめている点を動かしている所（指を置いている間）。なければ null
      preview: () => (drag && (drag.index < 0 || checking) ? drag.pos : null),
      // 1つ戻す（置き直しは元に戻せるので、確認は出さない）
      undo() {
        if (wantSub) wantSub = false; // 「見えない」を押しただけなら、それを取り消す
        else if (checking) { points.pop(); courtPts.pop(); checking = false; wantSub = true; } // 交わる点を置く所からやり直す
        else { points.pop(); courtPts.pop(); }
        onChange();
      },
      reset() { points = []; courtPts = []; wantSub = false; checking = false; drag = null; onChange(); },
      // 今の番の角が見えない → 次は、動画で見えている交わる点を置いてもらう
      markHidden() { wantSub = true; onChange(); },
      wantSub: () => wantSub,
      // 代わりの点を置いて、置いた所を確かめている途中か
      checking: () => checking,
      // 置いた所でいい → 図で「コートのどの点か」を選んでもらう
      confirmSub() {
        if (!checking) return;
        checking = false;
        onChange();
        onNeedLabel(points.length - 1);
      },
      // 図を閉じて、動画の上で置いた所を直す
      backToCheck() { checking = true; onChange(); },
      setLastCourt(courtPoint) { courtPts[courtPts.length - 1] = courtPoint; onChange(); },
      // もう使った点と、まだ使っていない残りの角（代わりの点に選ばないように）
      usedCourt: (i) => [...courtPts.filter(Boolean), ...CORNERS.slice(i + 1)],
      // 4点そろったのに変換できない理由（なければ null）
      problem() {
        if (points.length < 4 || courtPts.some((p) => !p)) return null;
        return quadArea(courtPts) < MIN_AREA ? '選んだ点が近すぎるか、一直線に並んでいます。なるべく離れた点を選び直してください' : null;
      },
      ready,
      // 映像 → コート と コート → 映像 の変換の式（そろっていなければ null）
      homography() {
        if (!ready()) return null;
        const H = Homography.compute(points, courtPts);
        const Hinv = Homography.compute(courtPts, points);
        return H && Hinv ? { H, Hinv } : null;
      },
      // 保存する形：{ img: 映像の4点, court: コートの4点 }
      result: () => ({ img: points.map((p) => p.slice()), court: courtPts.map((p) => p.slice()) }),
    };
  }

  return { create };
})();
