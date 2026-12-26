// ID: ext_mikoroku6
// NAME: MikoRoku DEBUG6
// TYPE: comic
// VERSION: 1.6.0-debug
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
  return { id: BASE + '/series/the-hero-wants-a-milf-as-a-reward', title: title,
    cover_url: 'https://mikoroku.top/favicon.ico', latest_chapter: sub, rating: '-', views: '-' };
}

var KonmikExtension = {
  async getList(page, query, filters) {
    if (page > 1) return { manga_list: [] };
    const home = await probe(BASE + '/');
    let chunks = [...new Set(home.match(/\/_next\/static\/chunks\/[^"'\s]+\.js/g) || [])];
    // Yang paling mungkin berisi firebase/config: bukan polyfill/webpack/main framework
    chunks = chunks.filter(c =>
      c.indexOf('polyfill') === -1 &&
      c.indexOf('webpack') === -1 &&
      c.indexOf('main-app') === -1
    );
    const out = [card('0 TOTAL ' + chunks.length, 'chunks')];
    chunks.slice(0, 11).forEach((c, i) => {
      const name = c.split('/').pop();
      out.push(card((i+1) + ' ' + name.slice(0, 24), c.slice(0, 50)));
    });
    return { manga_list: out };
  },
  async getDetail(slug) {
    return { title: 'DEBUG', cover_url: '', description: slug, author: '-', artist: '-', rating: '-', views: '-', genres: [], chapters: [] };
  },
  async getChapterImages(endpoint) { return []; }
};
