// ID: ext_mikoroku_v403
// NAME: MikoRoku3
// TYPE: comic
// VERSION: 4.0.3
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
async function fetchHtml(url) {
  const res = await fetch(url, { headers: defaultHeaders });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return await res.text();
}
function unescapeJs(str) {
  return String(str || '').replace(/\\u002F/gi, '/').replace(/\\\//g, '/')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"');
}
function cleanText(s) {
  return unescapeJs(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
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
function extractBalanced(html, key, open) {
  const sources = [html, html.replace(/\\(["\\])/g, '$1')];
  for (const text of sources) {
    const re = new RegExp(`"?${key}"?\\s*[:=]\\s*\\${open}`, 'g');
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
        else if (c === '{' || c === '[') depth++;
        else if ((c === '}' || c === ']') && --depth === 0) {
          try { return JSON.parse(text.slice(start, i + 1)); } catch (e) {}
          break;
        }
      }
    }
  }
  return null;
}
function normalizeChapters(rawList, slug) {
  const seen = new Set(), out = [];
  for (const ch of (rawList || [])) {
    if (!ch) continue;
    const number = ch.number != null ? ch.number
      : (ch.chapter_number != null ? ch.chapter_number : ch.chapter);
    let endpoint = unescapeJs(ch.url || ch.href || ch.endpoint || '');
    if (!endpoint && number != null) endpoint = `manga/${slug}/${number}`;
    if (!endpoint && ch.slug) endpoint = String(ch.slug).includes('/')
      ? ch.slug : `manga/${slug}/${ch.slug}`;
    endpoint = endpoint.replace(BASE, '').replace(/^\/+|\/+$/g, '');
    if (!endpoint || seen.has(endpoint)) continue;
    seen.add(endpoint);
    out.push({
      id: endpoint,
      title: number != null ? `Chapter ${number}` : (ch.title || 'Chapter'),
      endpoint: endpoint,
      date: String((ch.created_at && (ch.created_at.formatted || ch.created_at))
        || ch.date || ch.createdAt || '-')
    });
  }
  return out;
}
function extractImages(html) {
  const urls = unescapeJs(html).match(/https?:\/\/[^"'\s<>\\]+/gi) || [];
  return uniq(urls.map(u => u.replace(/[),.;]+$/, '')).filter(u => {
    const l = u.toLowerCase();
    return (/\.(jpg|jpeg|png|webp|avif|gif)(\?|$)/.test(l) || l.includes('weserv.nl'))
      && !/(favicon|logo|avatar|icon|banner)/.test(l);
  }));
}

var KonmikExtension = {
  async getList(page = 1, query = '', filters = {}) {
    const xml = await fetchHtml(`${BASE}/sitemap.xml`);
    let slugs = uniq((xml.match(/\/series\/[a-z0-9-]+/gi) || [])
      .map(s => s.replace('/series/', '')));
    if (query && query.trim()) {
      const q = query.trim().toLowerCase().replace(/\s+/g, '-');
      slugs = slugs.filter(s => s.includes(q));
    }
    const p = page || 1;
    return { manga_list: slugs.slice((p - 1) * 24, p * 24).map(slug => ({
      id: slug, title: titleFromSlug(slug), cover_url: '',
      latest_chapter: '', rating: '-', views: '-'
    }))};
  },

  async getDetail(id) {
    const slug = slugOf(id);
    const html = await fetchHtml(`${BASE}/series/${slug}`);
    const data = extractBalanced(html, 'initialManga', '{') || {};
    const rawChapters = extractBalanced(html, 'initialChapters', '[') || [];
    const chapters = normalizeChapters(rawChapters, slug);
    return {
      title: data.title || titleFromSlug(slug),
      cover_url: fullUrl(data.img || data.cover || data.thumbnail),
      description: 'CH0: ' + JSON.stringify(rawChapters[0] || null).slice(0, 900),
      author: data.author || '-', artist: data.artist || data.author || '-',
      rating: data.rating ? String(data.rating) : '-',
      views: data.views ? String(data.views) : '-',
      genres: Array.isArray(data.genres)
        ? data.genres.map(g => (g && g.name) || String(g)) : [],
      chapters: chapters
    };
  },

  async getChapterImages(endpoint) {
    const raw = unescapeJs(endpoint).trim().replace(/^\/+/, '');
    const url = raw.startsWith('http') ? raw
      : (raw.startsWith('manga/') ? `${BASE}/${raw}` : `${BASE}/manga/${raw}`);
    const html = await fetchHtml(url);
    for (const key of ['initialImages', 'images', 'pages', 'initialPages']) {
      const arr = extractBalanced(html, key, '[');
      if (Array.isArray(arr) && arr.length) {
        const imgs = uniq(arr.map(u => fullUrl(
          typeof u === 'string' ? u : (u.url || u.src || u.image || ''))).filter(Boolean));
        if (imgs.length) return imgs;
      }
    }
    const chapter = extractBalanced(html, 'initialChapter', '{');
    const images = chapter && (chapter.images || chapter.pages);
    if (Array.isArray(images) && images.length) {
      return uniq(images.map(u => fullUrl(typeof u === 'string' ? u : (u.url || u.src))));
    }
    return extractImages(html);
  }
};
