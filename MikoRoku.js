// ID: ext_mikoroku_v21
// NAME: MikoRoku
// TYPE: comic
// VERSION: 2.1.0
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
function unescapeHtml(s) {
  return (s || '')
    .replace(/\\u002F/gi, '/').replace(/\\u0026/gi, '&')
    .replace(/\\\//g, '/').replace(/&amp;/g, '&')
    .replace(/%2F/gi, '/');
}
function clean(s) {
  return unescapeHtml(s || '').replace(/<[^>]+>/g, ' ')
    .replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ').trim();
}
function titleFromSlug(slug) {
  return slug.split('-').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ');
}
function abs(u) {
  if (!u) return '';
  u = unescapeHtml(u.trim());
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
    return { manga_list: slugs.slice((page-1)*perPage, page*perPage).map(slug => ({
      id: BASE + '/series/' + slug,
      title: titleFromSlug(slug),
      cover_url: '', latest_chapter: '', rating: '-', views: '-'
    }))};
  },

  async getDetail(slug) {
    const url = abs(slug);
    const raw = await fetchHtml(url);
    const html = unescapeHtml(raw);
    const seriesSlug = (url.match(/\/series\/([a-z0-9-]+)/i) || [])[1] || '';

    const title = clean((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1])
      || clean((html.match(/property="og:title"[^>]*content="([^"]+)"/i) || [])[1])
      || titleFromSlug(seriesSlug);

    let cover = abs((html.match(/property="og:image"[^>]*content="([^"]+)"/i) || [])[1]
      || (html.match(/content="([^"]+)"[^>]*property="og:image"/i) || [])[1] || '');
    if (!cover) {
      const imgs = html.match(/https?:\/\/images\.weserv\.nl\/[^"'\s]+/gi) || [];
      if (imgs.length) cover = abs(imgs[0]);
    }
    if (!cover) {
      const imgs = html.match(/https?:\/\/[^"'\s]+\.(?:jpe?g|png|webp|avif)[^"'\s]*/gi) || [];
      const good = imgs.filter(u => u.indexOf('favicon') === -1 && u.indexOf('logo') === -1);
      if (good.length) cover = abs(good[0]);
    }

    const description = clean((html.match(/name="description"[^>]*content="([^"]+)"/i) || [])[1])
      || 'Tidak ada deskripsi.';

    // Chapter: /manga/<slug>/<nomor> setelah unescape
    let chapterUrls = [...new Set(html.match(/\/manga\/[a-z0-9-]+\/[\d.]+/gi) || [])];
    // Fallback: cuma nomor chapter untuk slug ini
    if (!chapterUrls.length && seriesSlug) {
      const re = new RegExp(seriesSlug + '/([\\d.]+)', 'gi');
      const nums = [...new Set((html.match(re) || []).map(s => s.split('/').pop()))];
      chapterUrls = nums.map(n => '/manga/' + seriesSlug + '/' + n);
    }
    const chapters = chapterUrls.map(u => {
      const num = parseFloat(u.split('/').pop()) || 0;
      return { id: BASE + u, title: 'Chapter ' + num, endpoint: BASE + u, date: '-', _num: num };
    }).filter(c => c._num > 0)
      .sort((a, b) => a._num - b._num);
    // dedup by num
    const seen = {}, uniqCh = [];
    chapters.forEach(c => { if (!seen[c._num]) { seen[c._num] = 1; delete c._num; uniqCh.push(c); } });

    return {
      title: title, cover_url: cover, description: description,
      author: '-', artist: '-', rating: '-', views: '-',
      genres: [], chapters: uniqCh
    };
  },

  async getChapterImages(endpoint) {
    const html = unescapeHtml(await fetchHtml(abs(endpoint)));
    const found = html.match(/https?:\/\/[^"'\s]+\.(?:jpe?g|png|webp|avif)[^"'\s]*/gi) || [];
    return [...new Set(found.map(abs))]
      .filter(u => u.indexOf('favicon') === -1 && u.indexOf('logo') === -1);
  }
};
