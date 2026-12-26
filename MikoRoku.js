// ID: ext_mikoroku
// NAME: MikoRoku DEBUG2
// TYPE: comic
// VERSION: 1.2.0-debug
// COLOR: #FF0000
// ICON: https://mikoroku.top/favicon.ico
// REFERER: https://mikoroku.top/

const BASE = 'https://mikoroku.top';
const headers = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36',
  'Referer': 'https://mikoroku.top/'
};
async function probe(url) {
  const r = await fetch(url, { headers });
  return await r.text();
}
function card(title, sub) {
  return {
    id: BASE + '/series/the-hero-wants-a-milf-as-a-reward',
    title: title,
    cover_url: 'https://mikoroku.top/favicon.ico',
    latest_chapter: sub,
    rating: '-', views: '-'
  };
}
function uniq(arr) { return [...new Set(arr)]; }

var KonmikExtension = {
  async getList(page, query, filters) {
    if (page > 1) return { manga_list: [] };
    const home = await probe(BASE + '/');
    const series = await probe(BASE + '/series/the-hero-wants-a-milf-as-a-reward');
    const chapter = await probe(BASE + '/manga/the-hero-wants-a-milf-as-a-reward/1');

    const homeSeries = uniq(home.match(/\/series\/[a-z0-9-]+/gi) || []);
    const homeImgs = uniq(home.match(/https?:\/\/[^"'\s]+\.(?:jpe?g|png|webp)/gi) || []);
    const chLinks = uniq(series.match(/\/manga\/[a-z0-9-]+\/[\d.]+/gi) || []);
    const chImgs = uniq(chapter.match(/https?:\/\/[^"'\s]+\.(?:jpe?g|png|webp)/gi) || []);
    const hasNext = home.includes('__NEXT_DATA__') ? 'NEXT' : home.includes('self.__next_f') ? 'NEXT-RSC' : 'NO-NEXT';
    const firstImg = homeImgs[0] || '-';
    const imgHost = firstImg.replace(/^https?:\/\//, '').split('/')[0];

    return { manga_list: [
      card('1 HOME series=' + homeSeries.length, homeSeries.slice(0,2).join(' ')),
      card('2 HOME img=' + homeImgs.length, imgHost),
      card('3 ' + hasNext, 'len=' + home.length),
      card('4 DETAIL ch=' + chLinks.length, chLinks.slice(0,2).join(' ')),
      card('5 CHAPTER img=' + chImgs.length, (chImgs[0] || '-').slice(0,60)),
      card('6 DETAIL len=' + series.length, 'chapterLen=' + chapter.length)
    ]};
  },
  async getDetail(slug) {
    return { title: 'DEBUG', cover_url: '', description: slug, author: '-', artist: '-', rating: '-', views: '-', genres: [], chapters: [] };
  },
  async getChapterImages(endpoint) { return []; }
};
