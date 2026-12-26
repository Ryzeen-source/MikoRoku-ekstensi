// ID: ext_mikoroku7
// NAME: MikoRoku DEBUG7
// TYPE: comic
// VERSION: 1.7.0-debug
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
  const re = new RegExp(key + '["\']?\\s*[:=]\\s*["\']([^"\']{3,90})', 'i');
  const m = str.match(re);
  return m ? m[1] : '-';
}

var KonmikExtension = {
  async getList(page, query, filters) {
    if (page > 1) return { manga_list: [] };
    const home = await probe(BASE + '/');
    let chunks = [...new Set(home.match(/\/_next\/static\/chunks\/[^"'\s]+\.js/g) || [])];
    chunks = chunks.filter(c => c.indexOf('polyfill') === -1 && c.indexOf('turbopack') === -1);

    for (let i = 0; i < chunks.length; i++) {
      let text = '';
      try { text = await probe(BASE + chunks[i]); } catch(e) { continue; }
      if (text.indexOf('apiKey') !== -1 || text.indexOf('projectId') !== -1) {
        const key = grab(text, 'apiKey');
        return { manga_list: [
          card('1 FOUND chunk=' + (i+1), chunks[i].split('/').pop()),
          card('2 PROJ ' + grab(text, 'projectId'), 'projectId'),
          card('3 KEY ' + key.slice(0, 20), 'len=' + key.length),
          card('4 AUTH ' + grab(text, 'authDomain'), 'authDomain'),
          card('5 BUCKET ' + grab(text, 'storageBucket'), 'bucket'),
          card('6 COLL ' + (text.match(/collection\([^)]{0,40}\)/) || ['-'])[0].slice(0,30), 'collection')
        ]};
      }
      text = null;
    }
    return { manga_list: [card('NOT FOUND', 'scanned=' + chunks.length)] };
  },
  async getDetail(slug) {
    return { title: 'DEBUG', cover_url: '', description: slug, author: '-', artist: '-', rating: '-', views: '-', genres: [], chapters: [] };
  },
  async getChapterImages(endpoint) { return []; }
};
