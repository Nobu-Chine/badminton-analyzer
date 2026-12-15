// ページの行き来（入口 index.html・試合の分析 analysis.html・練習日記 diary.html）で、アドレスの ?test などを引き継ぐだけ。
// テスト用の入口（testMode.js）のまま、もう一方のページに移れるように。data-keep-query を付けたリンクが対象
document.querySelectorAll('a[data-keep-query]').forEach((a) => {
  a.href = a.getAttribute('href') + location.search;
});
