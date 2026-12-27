// ID: ext_mikoroku_v31
// NAME: MikoRoku3
// TYPE: comic
// VERSION: 3.1.0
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
  var out = (s || '');
  try { out = decodeURIComponent(out); } catch (e) {}
  return out.split('\\u002F').join('/').split('\\u0026').join('&')
    .split('\\/').join('/').split('&amp;').join('&').split('%2F').join('/');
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
function extractImages(html) {
  var text = unesc(html);
  var urls = text.match(/https?:\/\/[^"'\s<>\\]+/gi) || [];
  var imgs = [];
  urls.forEach(function(u) {
    u = u.replace(/[),.;]+$/, '');
    var low = u.toLowerCase();
    var isImg = /\.(jpg|jpeg|png|webp|avif|gif)(\?|$)/.test(low)
      || low.indexOf('weserv.nl') !== -1
      || low.indexOf('/_next/image') !== -1
      || low.indexOf('output=webp') !== -1;
    var bad = low.indexOf('favicon') !== -1 || low.indexOf('logo') !== -1
      || low.indexOf('.js') !== -1 || low.indexOf('.css') !== -1;
    if (isImg && !bad) imgs.push(abs(u));
  });
  return uniq(imgs);
}
function coverFrom(html) {
  var og = html.match(/property="og:image"[^>]*content="([^"]+)"/i)
    || html.match(/content="([^"]+)"[^>]*property="og:image"/i);
  if (og) return abs(og[1]);
  var imgs = extractImages(html);
  return imgs.length ? imgs[0] : '';
}
function debugSnips(html) {
  var keys = ['initialChapters', 'seriesId', 'mangaId', 'slug'];
  var out = [], lower = html.toLowerCase();
  keys.forEach(function(k) {
    var idx = 0, count = 0;
    while (count < 3) {
      idx = lower.indexOf(k, idx);
      if (idx === -1) break;
      out.push(k + '>>' + html.slice(Math.max(0, idx - 250), idx + 50));
      idx += k.length; count++;
    }
  });
  return out.join(' ||| ') || 'KOSONG len=' + html.length;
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
      var jobs = slice.map(function(slug) {
        var item = { id: BASE + '/series/' + slug, title: titleFromSlug(slug),
          cover_url: '', latest_chapter: '', rating: '-', views: '-' };
        return fetchHtml(item.id).then(function(raw) {
          item.cover_url = coverFrom(unesc(raw));
          return item;
        }).catch(function() { return item; });
      });
      return Promise.all(jobs).then(function(list) { return { manga_list: list }; });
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
      var nums = [];
      var urls = html.match(/\/manga\/[a-z0-9-]+\/[\d.]+/gi) || [];
      urls.forEach(function(u) { nums.push(parseFloat(u.split('/').pop())); });
      nums = uniq(nums.filter(function(n) { return n > 0; }))
        .sort(function(a, b) { return a - b; });
      var chapters = nums.map(function(n) {
        var u = BASE + '/manga/' + seriesSlug + '/' + n;
        return { id: u, title: 'Chapter ' + n, endpoint: u, date: '-' };
      });
      return { title: title, cover_url: coverFrom(html),
        description: debugSnips(html),
        author: '-', artist: '-', rating: '-', views: '-',
        genres: [], chapters: chapters };
    });
  },
  getChapterImages: function(endpoint) {
    return fetchHtml(abs(endpoint)).then(function(raw) {
      return extractImages(raw);
    });
  }
};
