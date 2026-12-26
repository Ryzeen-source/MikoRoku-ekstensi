// ID: ext_mikoroku5
// NAME: MikoRoku DEBUG5
// TYPE: comic
// VERSION: 1.5.0-debug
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
function grab(str, key) {
  const re = new RegExp(key + '\\\\?["\']?\\s*[:=]\\s*\\\\?["\']([^"\'\\\\]{3,80})', 'i');
  const m = str.match(re);
  return m ? m[1] : '-';
}

var KonmikExtension = {
  async getList(page, query, filters) {
    if (page > 1) return { manga_list: [] };
    const home = await probe(BASE + '/');
    const detail = await probe(BASE + '/series/the-hero-wants-a-milf-as-a-reward');
    const all = home + detail;
    const apiKey = grab(all, 'apiKey');
    return { manga_list: [
      card('1 PROJ ' + grab(all, 'projectId'), 'projectId'),
      card('2 KEY ' + apiKey.slice(0, 18), 'len=' + apiKey.length),
      card('3 AUTH ' + grab(all, 'authDomain'), 'authDomain'),
      card('4 BUCKET ' + grab(all, 'storageBucket'), 'storageBucket'),
      card('5 APPID ' + grab(all, 'appId').slice(0, 22), 'appId'),
      card('6 SENDER ' + grab(all, 'messagingSenderId'), 'senderId')
    ]};
  },
  async getDetail(slug) {
    return { title: 'DEBUG', cover_url: '', description: slug, author: '-', artist: '-', rating: '-', views: '-', genres: [], chapters: [] };
  },
  async getChapterImages(endpoint) { return []; }
};
