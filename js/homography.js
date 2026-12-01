// 映像の中の位置（ピクセル）を、コート上の位置（メートル）に変換する計算だけを持つ。
// 床の上の4点の対応（映像の4点 ↔ コートの4点）から、変換の式（ホモグラフィ）を求める。
const Homography = (() => {
  // src：映像の4点 [[x, y], ...]、dst：コートの4点 [[x, y], ...] → 変換の式（9個の数）。求められなければ null
  function compute(src, dst) {
    const A = [];
    const b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i];
      const [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = solve(A, b);
    return h ? [...h, 1] : null;
  }

  // 変換の式 H で、点 [x, y] を変換する
  function apply(H, [x, y]) {
    const w = H[6] * x + H[7] * y + H[8];
    return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
  }

  // 連立方程式 A・h = b を解く（8行8列）。解けなければ null（4点が一直線に並んだときなど）
  function solve(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
      if (Math.abs(M[pivot][col]) < 1e-12) return null;
      [M[col], M[pivot]] = [M[pivot], M[col]];
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = M[r][col] / M[col][col];
        for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
      }
    }
    return M.map((row, i) => row[n] / row[i]);
  }

  return { compute, apply };
})();
