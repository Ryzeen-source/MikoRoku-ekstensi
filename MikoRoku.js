// ID: ext_mikoroku4
// NAME: MikoRoku DEBUG4
// TYPE: comic
// VERSION: 1.4.0-debug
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
function hosts(str) {
  const m = str.match(/https?:\/\/[a-z0-9.-]+/gi) || [];
  return [...new Set(m)].map(h => h.replace(/^https?:\/\//,''))
    .filter(h => h.indexOf('mikoroku') === -1 && h.indexOf('w3.org') === -1);
}
function kw(str) {
  const words = ['firestore','firebase','supabase','/api/','graphql','pocketbase','appwrite'];
  const low = str.toLowerCase();
  return words.filter(w => low.indexOf(w) !== -1).join(',') || 'NONE';
}

var KonmikExtension = {
  async getList(page, query, filters) {
    if (page > 1) return { manga_list: [] };
    const home = await probe(BASE + '/');
    const detail = await probe(BASE + '/series/the-hero-wants-a-milf-as-a-reward');
    const chapter = await probe(BASE + '/manga/the-hero-wants-a-milf-as-a-reward/1');
    const hh = hosts(home), dh = hosts(detail), ch = hosts(chapter);
    return { manga_list: [
      card('1 KW ' + kw(home+detail+chapter), 'all'),
      card('2 HOMEHOST ' + (hh[0]||'-'), hh.slice(0,3).join(' ')),
      card('3 DETHOST ' + (dh[0]||'-'), dh.slice(0,3).join(' ')),
      card('4 CHHOST ' + (ch[0]||'-'), ch.slice(0,3).join(' ')),
      card('5 CHUNKS ' + (home.match(/_next\/static/g)||[]).length, 'home'),
      card('6 RSC ' + (home.indexOf('self.__next_f')!==-1?'YES':'NO'), 'len=' + home.length)
    ]};
  },
  async getDetail(slug) {
    return { title: 'DEBUG', cover_url: '', description: slug, author: '-', artist: '-', rating: '-', views: '-', genres: [], chapters: [] };
  },
  async getChapterImages(endpoint) { return []; }
};
