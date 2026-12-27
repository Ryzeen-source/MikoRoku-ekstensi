// ID: ext_mikoroku_v400
// NAME: MikoRoku3
// TYPE: comic
// VERSION: 4.0.0
// COLOR: #7C3AED
// ICON: https://mikoroku.top/favicon.ico
// REFERER: https://mikoroku.top/

const BASE = 'https://mikoroku.top';
const defaultHeaders = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Referer': `${BASE}/`,
  'Origin': BASE
};

async function apiFetch(path) {
  const res = await fetch(`${BASE}${path}`, { headers: defaultHeaders });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
  return await res.json();
}
async function fetchHtml(url) {
  const res = await fetch(url, { headers: defaultHeaders });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}
function fullUrl(path) {
  if (!path) return '';
  path = String(path).split('\\u002F').join('/').split('\\/').join('/');
  if (path.startsWith('http')) return path;
  if (path.startsWith('//')) return 'https:' + path;
  return `${BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}
function slugOf(id) {
  const m = String(id).match(/\/series\/([a-z0-9-]+)/i);
  return m ? m[1] : String(id).replace(/^\/+|\/+$/g, '');
}
function titleFromSlug(slug) {
  return slug.split('-').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ');
}
function uniq(a) { return [...new Set(a)]; }
function extractImages(html) {
  const urls = html.split('\\u002F').join('/').split('\\/').join('/')
    .match(/https?:\/\/[^"'\s<>\\]+/gi) || [];
  return uniq(urls.map(u => u.replace(/[),.;]+$/, '')).filter(u => {
    const l = u.toLowerCase();
    return (/\.(jpg|jpeg|png|webp|avif|gif)(\?|$)/.test(l)
      || l.includes('weserv.nl') || l.includes('/_next/image'))
      && !l.includes('favicon') && !l.includes('logo');
  }));
}
function field(html, names) {
  for (const n of names) {
    const m = html.match(new RegExp(`"${n}"\\s*:\\s*"([^"]+)"`));
    if (m) return m[1].split('\\u002F').join('/').split('\\/').join('/');
  }
  return '';
}

var KonmikExtension = {
  async getList(page = 1, query = '', filters = {}) {
    try {
      const params = [`page=${page || 1}`];
      if (query && query.trim()) params.push(`q=${encodeURIComponent(query.trim())}`);
      if (filters && filters.sort) params.push(`order=${filters.sort}`);
      const json = await apiFetch(`/api/contents?${params.join('&')}`);
      const list = Array.isArray(json.data) ? json.data : [];
      if (!list.length) throw new Error('api kosong');
      return { manga_list: list.map(item => ({
        id: item.slug || String(item.id),
        title: item.title || 'Untitled',
        cover_url: fullUrl(item.cover || item.thumbnail || item.image),
        latest_chapter: item.lastChapters && item.lastChapters[0]
          ? `Ch. ${item.lastChapters[0].number}` : '',
        rating: item.rating ? String(item.rating) : '-',
        views: item.total_views ? String(item.total_views) : '-'
      }))};
    } catch (e) {
      const xml = await fetchHtml(`${BASE}/sitemap.xml`);
      let slugs = uniq((xml.match(/\/series\/[a-z0-9-]+/gi) || [])
        .map(s => s.replace('/series/', '')));
      if (query) {
        const q = query.toLowerCase().replace(/\s+/g, '-');
        slugs = slugs.filter(s => s.includes(q));
      }
      return { manga_list: slugs.slice((page - 1) * 24, page * 24).map(slug => ({
        id: slug, title: titleFromSlug(slug), cover_url: '',
        latest_chapter: '', rating: '-', views: '-'
      }))};
    }
  },

  async getDetail(id) {
    const slug = slugOf(id);
    try {
      const json = await apiFetch(`/api/comic/${encodeURIComponent(slug)}`);
      const data = json.data || {};
      if (!data.title) throw new Error('api kosong');
      return {
        title: data.title,
        cover_url: fullUrl(data.cover || data.thumbnail),
        description: data.sinopsis || data.synopsis || data.description || '-',
        author: data.author || '-', artist: data.artist || data.author || '-',
        rating: data.rating ? String(data.rating) : '-',
        views: data.total_views ? String(data.total_views) : '-',
        genres: (data.genres || []).map(g => g.name || String(g)),
        chapters: (data.chapters || []).map(ch => ({
          id: ch.slug || String(ch.id),
          title: ch.number ? `Chapter ${ch.number}` : (ch.title || 'Chapter'),
          endpoint: ch.slug || String(ch.id),
          date: (ch.created_at && ch.created_at.formatted) || '-'
        }))
      };
    } catch (e) {
      const html = await fetchHtml(`${BASE}/series/${slug}`);
      const idx = html.toLowerCase().indexOf('initialmanga');
            const debug = idx === -1 ? 'tidak ada initialManga' : html.slice(idx + 800, idx + 1800);
      const nums = uniq((html.match(/\/manga\/[a-z0-9-]+\/[\d.]+/gi) || [])
        .map(u => parseFloat(u.split('/').pop())).filter(n => n > 0))
        .sort((a, b) => a - b);
      return {
        title: field(html, ['title']) || titleFromSlug(slug),
        cover_url: fullUrl(field(html, ['cover', 'thumbnail', 'image', 'poster'])),
        description: debug,
        author: field(html, ['author']) || '-', artist: '-',
        rating: '-', views: '-', genres: [],
        chapters: nums.map(n => ({
          id: `${slug}/${n}`, title: `Chapter ${n}`,
          endpoint: `${BASE}/manga/${slug}/${n}`, date: '-'
        }))
      };
    }
  },

  async getChapterImages(endpoint) {
    if (!String(endpoint).startsWith('http')) {
      try {
        const json = await apiFetch(`/api/v/${encodeURIComponent(endpoint)}`);
        const images = (json.data && json.data.images) || [];
        if (images.length) return images.map(fullUrl);
      } catch (e) {}
      endpoint = `${BASE}/manga/${endpoint}`;
    }
    return extractImages(await fetchHtml(endpoint));
  }
};
