// ID: ext_mikoroku_v2
// NAME: MikoRoku
// TYPE: comic
// VERSION: 2.0.0
// COLOR: #7C3AED
// ICON: https://mikoroku.top/favicon.ico
// REFERER: https://mikoroku.top/

const BASE = 'https://mikoroku.top';
const headers = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36',
  'Referer': 'https://mikoroku.top/'
};
async function fetchHtml(url) {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return await r.text();
}
function clean(s) {
  return (s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&')
    .replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ').trim();
}
function titleFromSlug(slug) {
  return slug.split('-').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ');
}
function abs(u) {
  if (!u) return '';
  u = u.replace(/\\u002F/gi, '/').replace(/\\\//g, '/').replace(/&amp;/g, '&');
  if (u.indexOf('//') === 0) return 'https:' + u;
  if (u.indexOf('http') === 0) return u;
  return BASE + (u[0] === '/' ? u : '/' + u);
}

var KonmikExtension = {
  async getList(page, query, filters) {
    page = page || 1;
    const xml = await fetchHtml(BASE + '/sitemap.xml');
    let slugs = [...new Set((xml.match(/\/series\/([a-z0-9-]+)/gi) || [])
      .map(s => s.replace('/series/', '')))];
    if (query) {
      const q = query.toLowerCase().replace(/\s+/g, '-');
      slugs = slugs.filter(s => s.indexOf(q) !== -1);
    }
    const perPage = 24;
    const slice = slugs.slice((page - 1) * perPage, page * perPage);
    return { manga_list: slice.map(slug => ({
      id: BASE + '/series/' + slug,
      title: titleFromSlug(slug),
      cover_url: '',
      latest_chapter: '',
      rating: '-',
      views: '-'
    }))};
  },

  async getDetail(slug) {
    const url = abs(slug);
    const html = await fetchHtml(url);
    const seriesSlug = (url.match(/\/series\/([a-z0-9-]+)/i) || [])[1] || '';
    const title = clean((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1])
      || clean((html.match(/property="og:title"[^>]*content="([^"]+)"/i) || [])[1])
      || titleFromSlug(seriesSlug);
    const cover = abs((html.match(/property="og:image"[^>]*content="([^"]+)"/i) || [])[1]
      || (html.match(/content="([^"]+)"[^>]*property="og:image"/i) || [])[1] || '');
    const description = clean((html.match(/name="description"[^>]*content="([^"]+)"/i) || [])[1]) || 'Tidak ada deskripsi.';

    const chapterUrls = [...new Set(html.match(/\/manga\/[a-z0-9-]+\/[\d.]+/gi) || [])];
    const chapters = chapterUrls.map(u => {
      const num = parseFloat(u.split('/').pop()) || 0;
      return { id: BASE + u, title: 'Chapter ' + num, endpoint: BASE + u, date: '-', _num: num };
    }).sort((a, b) => a._num - b._num);
    chapters.forEach(c => { delete c._num; });

    return {
      title: title, cover_url: cover, description: description,
      author: '-', artist: '-', rating: '-', views: '-',
      genres: [], chapters: chapters
    };
  },

  async getChapterImages(endpoint) {
    const html = await fetchHtml(abs(endpoint));
    const found = html.match(/https?:(?:\\u002F|\\\/|\/){2}[^"'\s\\]+\.(?:jpe?g|png|webp|avif)[^"'\s\\]*/gi) || [];
    const images = [...new Set(found.map(abs))]
      .filter(u => u.indexOf('favicon') === -1 && u.indexOf('logo') === -1);
    return images;
  }
};
