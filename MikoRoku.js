// ID: ext_mikoroku_fix
// NAME: MikoRoku
// TYPE: comic
// VERSION: 2.1.1
// COLOR: #7C3AED
// ICON: https://mikoroku.top/favicon.ico
// REFERER: https://mikoroku.top/

var BASE = 'https://mikoroku.top';
var HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36',
  'Referer': 'https://mikoroku.top/'
};
function fetchHtml(url) {
  return fetch(url, { headers: HEADERS }).then(function(r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
  });
}
function unesc(s) {
  return (s || '').split('\\u002F').join('/').split('\\u0026').join('&')
    .split('\\/').join('/').split('&amp;').join('&');
}
function clean(s) {
  return unesc(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
function titleFromSlug(slug) {
  return slug.split('-').map(function(w) {
    return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  }).join(' ');
}
function abs(u) {
  if (!u) return '';
  u = unesc(u.trim());
  if (u.indexOf('//') === 0) return 'https:' + u;
  if (u.indexOf('http') === 0) return u;
  return BASE + (u.charAt(0) === '/' ? u : '/' + u);
}
function uniq(arr) {
  var out = [];
  for (var i = 0; i < arr.length; i++) {
    if (out.indexOf(arr[i]) === -1) out.push(arr[i]);
  }
  return out;
}

var KonmikExtension = {
  getList: function(page, query, filters) {
    page = page || 1;
    return fetchHtml(BASE + '/sitemap.xml').then(function(xml) {
      var found = xml.match(/\/series\/[a-z0-9-]+/gi) || [];
      var slugs = uniq(found.map(function(s) { return s.replace('/series/', ''); }));
      if (query) {
        var q = query.toLowerCase().replace(/\s+/g, '-');
        slugs = slugs.filter(function(s) { return s.indexOf(q) !== -1; });
      }
      var perPage = 24;
      var slice = slugs.slice((page - 1) * perPage, page * perPage);
      return { manga_list: slice.map(function(slug) {
        return { id: BASE + '/series/' + slug, title: titleFromSlug(slug),
          cover_url: '', latest_chapter: '', rating: '-', views: '-' };
      })};
    });
  },
  getDetail: function(slug) {
    var url = abs(slug);
    return fetchHtml(url).then(function(raw) {
      var html = unesc(raw);
      var m = url.match(/\/series\/([a-z0-9-]+)/i);
      var seriesSlug = m ? m[1] : '';
      var t = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      var title = t ? clean(t[1]) : titleFromSlug(seriesSlug);
      var og = html.match(/property="og:image"[^>]*content="([^"]+)"/i);
      var cover = og ? abs(og[1]) : '';
      if (!cover) {
        var imgs = html.match(/https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp|avif)[^"'\s]*/gi) || [];
        for (var i = 0; i < imgs.length; i++) {
          if (imgs[i].indexOf('favicon') === -1 && imgs[i].indexOf('logo') === -1) { cover = abs(imgs[i]); break; }
        }
      }
      var d = html.match(/name="description"[^>]*content="([^"]+)"/i);
      var chapterUrls = uniq(html.match(/\/manga\/[a-z0-9-]+\/[\d.]+/gi) || []);
      var chapters = chapterUrls.map(function(u) {
        var num = parseFloat(u.split('/').pop()) || 0;
        return { id: BASE + u, title: 'Chapter ' + num, endpoint: BASE + u, date: '-', num: num };
      }).filter(function(c) { return c.num > 0; })
        .sort(function(a, b) { return a.num - b.num; });
      var seen = {}, uniqCh = [];
      chapters.forEach(function(c) {
        if (!seen[c.num]) { seen[c.num] = 1; delete c.num; uniqCh.push(c); }
      });
      return { title: title, cover_url: cover,
        description: 'LEN=' + html.length
    + ' manga=' + (html.match(/manga/gi) || []).length
    + ' chapter=' + (html.match(/chapter/gi) || []).length
    + ' href=' + (html.match(/href="[^"]+"/gi) || []).slice(0, 15).join(' | '),
        author: '-', artist: '-', rating: '-', views: '-',
        genres: [], chapters: uniqCh };
    });
  },
  getChapterImages: function(endpoint) {
    return fetchHtml(abs(endpoint)).then(function(raw) {
      var html = unesc(raw);
      var found = html.match(/https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp|avif)[^"'\s]*/gi) || [];
      return uniq(found.map(abs)).filter(function(u) {
        return u.indexOf('favicon') === -1 && u.indexOf('logo') === -1;
      });
    });
  }
};
