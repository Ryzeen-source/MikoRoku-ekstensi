// ID: ext_mikoroku
// NAME: MikoRoku DEBUG
// TYPE: comic
// VERSION: 1.1.0-debug
// COLOR: #FF0000
// ICON: https://mikoroku.top/favicon.ico
// REFERER: https://mikoroku.top/

const BASE = 'https://mikoroku.top';
const headers = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36',
  'Referer': 'https://mikoroku.top/'
};
async function probe(url) {
  try {
    const r = await fetch(url, { headers });
    const t = await r.text();
    return { status: r.status, len: t.length, text: t };
  } catch (e) { return { status: 'ERR ' + e.message, len: 0, text: '' }; }
}
function info(label, p) {
  const title = (p.text.match(/<title[^>]*>([^<]+)/i) || [])[1] || '-';
  const series = (p.text.match(/\/series\/[a-z0-9-]+/gi) || []).length;
  const next = p.text.includes('__NEXT_DATA__') ? 'NEXT_DATA ' : '';
  const nuxt = p.text.includes('__NUXT__') ? 'NUXT ' : '';
  const fire = p.text.includes('firestore') ? 'FIRESTORE ' : '';
  const api = (p.text.match(/\/api\/[a-z0-9/_-]+/gi) || []).slice(0,3).join(' ');
  const scripts = (p.text.match(/src="([^"]+\.js[^"]*)"/gi) || []).slice(0,2).join(' ');
  return {
    id: BASE + '/series/the-hero-wants-a-milf-as-a-reward',
    title: label + ' | ' + p.status + ' | len=' + p.len + ' | seriesLinks=' + series,
    cover_url: 'https://mikoroku.top/favicon.ico',
    latest_chapter: (next + nuxt + fire + title).slice(0, 80),
    rating: '-', views: (api + ' ' + scripts).slice(0, 120)
  };
}
var KonmikExtension = {
  async getList(page, query, filters) {
    if (page > 1) return { manga_list: [] };
    const urls = [
      ['HOME', BASE + '/'],
      ['SERIES', BASE + '/series/the-hero-wants-a-milf-as-a-reward'],
      ['CHAPTER', BASE + '/manga/the-hero-wants-a-milf-as-a-reward/1'],
      ['API-MANGA', BASE + '/api/manga'],
      ['API-SERIES', BASE + '/api/series'],
      ['SITEMAP', BASE + '/sitemap.xml']
    ];
    const out = [];
    for (const [label, url] of urls) out.push(info(label, await probe(url)));
    return { manga_list: out };
  },
  async getDetail(slug) {
    return { title: 'DEBUG', cover_url: '', description: slug, author: '-', artist: '-', rating: '-', views: '-', genres: [], chapters: [] };
  },
  async getChapterImages(endpoint) { return []; }
};
