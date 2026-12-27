// ID: ext_mikoroku_v400
// NAME: MikoRoku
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
function unescapeJs(str = '') {
  return String(str)
    .replace(/\\u002F/gi, '/')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");
}
function fullUrl(path) {
  if (!path) return '';
  path = unescapeJs(path).trim();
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
  const urls = unescapeJs(html).match(/https?:\/\/[^"'\s<>\\]+/gi) || [];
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
    if (m) return unescapeJs(m[1]);
  }
  return '';
}
function extractBalancedArray(html, key) {
  const sources = [html, html.replace(/\\(["\\])/g, '$1')];
  for (const text of sources) {
    const re = new RegExp(`"?${key}"?\\s*[:=]\\s*\\[`, 'g');
    let m;
    while ((m = re.exec(text))) {
      const start = m.index + m[0].length - 1;
      let depth = 0, inStr = false, esc = false;
      for (let i = start; i < text.length; i++) {
        const c = text[i];
        if (inStr) {
          if (esc) esc = false;
          else if (c === '\\') esc = true;
          else if (c === '"') inStr = false;
        } else if (c === '"') inStr = true;
        else if (c === '[' || c === '{') depth++;
        else if ((c === ']' || c === '}') && --depth === 0) {
          try { return JSON.parse(text.slice(start, i + 1)); } catch (e) {}
          break;
        }
      }
    }
  }
  return null;
}
function unwrapNextImage(url) {
  const clean = unescapeJs(url).trim();
  const m = clean.match(/\/_next\/image\?[^"'\s]*url=([^&"'\s]+)/i);
  if (!m) return clean;
  try { return decodeURIComponent(m[1]); } catch (e) { return clean; }
}
function normalizeChapters(rawList = [], slug = '') {
  const seen = new Set();
  const out = [];
  for (const ch of rawList) {
    if (!ch) continue;
    const rawEndpoint = ch.slug || ch.endpoint || ch.url || (ch.number != null ? `${slug}/${ch.number}` : '');
    const endpoint = String(rawEndpoint).trim();
    if (!endpoint || seen.has(endpoint)) continue;
    seen.add(endpoint);

    const title = ch.number != null
      ? `Chapter ${ch.number}${ch.title ? ` - ${ch.title}` : ''}`
      : (ch.title || 'Chapter');
    const date = (ch.created_at && (ch.created_at.formatted || ch.created_at)) || ch.date || '-';

    out.push({ id: endpoint, title, endpoint, date: String(date) });
  }
  return out;
}
function extractChapterImagesFromHtml(html) {
  const cleaned = unescapeJs(html);
  const found = [];

  const arrMatches = cleaned.match(/"images"\s*:\s*\[[\s\S]*?\]/gi) || [];
  for (const block of arrMatches) {
    const urls = block.match(/https?:\/\/[^"'\s<>\\]+/gi) || [];
    for (const u of urls) found.push(unwrapNextImage(u));
  }
  if (found.length) {
    return uniq(found.map(u => fullUrl(u)).filter(u => !/(logo|icon|avatar|banner|favicon)/i.test(u)));
  }

  const readerMatch = cleaned.match(/<div[^>]+(?:id|class)=["'][^"']*(?:reader|chapter|pages|viewer)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  const scope = readerMatch ? readerMatch[1] : cleaned;

  const imgTags = scope.match(/<img[^>]+>/gi) || [];
  for (const tag of imgTags) {
    const attrMatch = tag.match(/(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i);
    if (!attrMatch) continue;
    const url = fullUrl(unwrapNextImage(attrMatch[1]));
    const lower = url.toLowerCase();
    if (
      url &&
      (/\.(jpg|jpeg|png|webp|avif|gif)(\?|$)/.test(lower) || lower.includes('weserv.nl')) &&
      !/(favicon|logo|avatar|icon|banner|ads|spinner)/i.test(lower)
    ) {
      found.push(url);
    }
  }

  return uniq(found.length ? found : extractImages(cleaned));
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
      const data = json.data || json || {};
      if (!data.title) throw new Error('api kosong');
      return {
        title: data.title,
        cover_url: fullUrl(data.cover || data.thumbnail || data.image),
        description: 'KEYS: ' + Object.keys(data).join(', ')
    + ' || VARS: ' + uniq(html.match(/initial[A-Za-z]+/g) || []).join(', '),
        author: data.author || '-',
        artist: data.artist || data.author || '-',
        rating: data.rating ? String(data.rating) : '-',
        views: data.total_views ? String(data.total_views) : '-',
        genres: (data.genres || []).map(g => (g && g.name) || String(g)),
        chapters: normalizeChapters(data.chapters || data.chapter_list || [], slug)
      };
    } catch (e) {
      const html = await fetchHtml(`${BASE}/series/${slug}`);
      const parsedObj = extractBalancedJson(html, 'initialManga') || extractBalancedJson(html, '"manga"');

      if (parsedObj && (parsedObj.title || parsedObj.slug)) {
        const data = parsedObj.data || parsedObj;
        return {
          title: data.title || field(html, ['title']) || titleFromSlug(slug),
          cover_url: fullUrl(data.cover || data.thumbnail || data.image || field(html, ['cover', 'thumbnail', 'image', 'poster'])),
          description: 'KEYS: ' + Object.keys(data).join(', ')
    + ' || VARS: ' + uniq(html.match(/initial[A-Za-z]+/g) || []).join(', '),
          author: data.author || field(html, ['author']) || '-',
          artist: data.artist || data.author || '-',
          rating: data.rating ? String(data.rating) : '-',
          views: data.total_views ? String(data.total_views) : '-',
          genres: Array.isArray(data.genres) ? data.genres.map(g => (g && g.name) || String(g)) : [],
          chapters: normalizeChapters(data.chapters || data.chapter_list || [], slug)
        };
      }

      const linkMatches = [...html.matchAll(/href=["']([^"']*\/manga\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
      const seen = new Set();
      const chapters = [];
      for (const m of linkMatches) {
        const href = unescapeJs(m[1]).replace(BASE, '');
        const cleanPath = href.replace(/^\/+|\/+$/g, '');
        if (!cleanPath || seen.has(cleanPath)) continue;
        seen.add(cleanPath);
        const label = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        chapters.push({ id: cleanPath, title: label || cleanPath.split('/').pop() || 'Chapter', endpoint: cleanPath, date: '-' });
      }

      return {
        title: field(html, ['title']) || titleFromSlug(slug),
        cover_url: fullUrl(field(html, ['cover', 'thumbnail', 'image', 'poster'])),
        description: unescapeJs(field(html, ['sinopsis', 'synopsis', 'description'])) || '-',
        author: field(html, ['author']) || '-',
        artist: '-',
        rating: '-',
        views: '-',
        genres: [],
        chapters
      };
    }
  },

  async getChapterImages(endpoint) {
    const raw = unescapeJs(endpoint).trim();

    if (!raw.startsWith('http')) {
      const cleanEndpoint = raw.replace(/^\/+/, '');
      const candidates = [
        `/api/v/${encodeURIComponent(cleanEndpoint)}`,
        `/api/chapter/${encodeURIComponent(cleanEndpoint)}`
      ];

      for (const path of candidates) {
        try {
          const json = await apiFetch(path);
          const data = json.data || json || {};
          const images = data.images || data.pages || data.chapter_images || [];
          if (Array.isArray(images) && images.length) {
            return uniq(images.map(u => fullUrl(unwrapNextImage(u))));
          }
        } catch (e) {}
      }

      const pageUrl = cleanEndpoint.startsWith('manga/')
        ? `${BASE}/${cleanEndpoint}`
        : `${BASE}/manga/${cleanEndpoint}`;
      return extractChapterImagesFromHtml(await fetchHtml(pageUrl));
    }

    return extractChapterImagesFromHtml(await fetchHtml(raw));
  }
};
