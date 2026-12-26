// ID: ext_mikoroku3
// NAME: MikoRoku DEBUG3b
// TYPE: comic
// VERSION: 1.3.0-debug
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
function count(str, word) { return (str.toLowerCase().split(word).length - 1); }
function hosts(str) {
  const m = str.match(/https?:\/\/[a-z0-9.-]+/gi) || [];
  return [...new Set(m)].map(h => h.replace(/^https?:\/\//,'')).filter(h => !h.includes('mikoroku') && !h.includes('w3.org')).slice(0,4).join(' ');
}

var KonmikExtension = {
  async getList(page, query, filters) {
    if (page > 1) return { manga_list: [] };
    const home = await probe(BASE + '/');
    const chapter = await probe(BASE + '/manga/the-hero-wants-a-milf-as-a-reward/1');
    const detail = await probe(BASE + '/series/the-hero-wants-a-milf-as-a-reward');

    const kw = ['firestore','firebase','supabase','apiKey'.toLowerCase(),'/api/','graphql','mongodb','pocketbase'];
    const found = kw.filter(k => count(home + chapter, k) > 0).join(',') || 'NONE';

    const chunks = [...new Set(home.match(/\/_next\/static\/chunks\/[^"']+\.js/g) || [])];
    let chunkText = '';
    for (const c of chunks.slice(0, 8)) {
      try { chunkText += await probe(BASE + c); } catch(e) {}
      if (chunkText.length > 800000) break;
    }
    const foundChunk = kw.filter(k => count(chunkText, k) > 0).join(',') || 'NONE';
    const apiPaths = [...new Set(chunkText.match(/\/api\/[a-z0-9/_-]+/gi) || [])].slice(0,3).join(' ') || '-';

    return { manga_list: [
      card('1 KW ' + found, 'home+chapter'),
      card('2 CHUNK ' + chunks.length, 'len=' + chunkText.length),
      card('3 KWJS ' + foundChunk, apiPaths),
      card('4 HOST ' + hosts(chunkText).split(' ')[0], hosts(chunkText)),
      card('5 CHHOST ' + hosts(chapter).split(' ')[0], hosts(chapter)),
      card('6 DETHOST ' + hosts(detail).split(' ')[0], hosts(detail))
    ]};
  },
  async getDetail(slug) {
    return { title: 'DEBUG', cover_url: '', description: slug, author: '-', artist: '-', rating: '-', views: '-', genres: [], chapters: [] };
  },
  async getChapterImages(endpoint) { return []; }
};
