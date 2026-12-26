// ID: ext_mikoroku
// NAME: MikoRoku
// TYPE: comic
// VERSION: 1.0.0
// COLOR: #7C3AED
// ICON: https://mikoroku.top/favicon.ico
// REFERER: https://mikoroku.top/

const BASE = 'https://mikoroku.top';
const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Referer': 'https://mikoroku.top/',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8'
};

async function fetchHtml(url) {
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
    return await res.text();
}
function abs(url) {
    if (!url) return '';
    url = url.trim().replace(/&amp;/g, '&');
    if (url.startsWith('//')) return 'https:' + url;
    if (url.startsWith('http')) return url;
    if (url.startsWith('/')) return BASE + url;
    return BASE + '/' + url;
}
function clean(s) {
    return (s || '')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
}
function match1(re, str, def) {
    const m = str.match(re);
    return m ? m[1].trim() : (def || '');
}
function all(re, str) {
    const out = []; let m;
    while ((m = re.exec(str)) !== null) out.push(m);
    return out;
}
function imgFromTag(tag) {
    return abs(match1(/(?:data-src|data-lazy-src|data-original|src)\s*=\s*["']([^"']+)["']/i, tag));
}
function chapterNum(title, url) {
    let m = (title + ' ' + url).match(/(?:chapter|ch\.?|episode|ep\.?)\s*[-_]?\s*(\d+(?:\.\d+)?)/i);
    if (m) return parseFloat(m[1]);
    m = url.match(/-(\d+(?:-\d+)?)\/?(?:\?.*)?$/);
    return m ? parseFloat(m[1].replace('-', '.')) : 0;
}

var KonmikExtension = {
    async getList(page, query, filters) {
        page = page || 1;
        let url;
        if (query) {
            url = BASE + '/page/' + page + '/?s=' + encodeURIComponent(query) + '&post_type=wp-manga';
        } else if (filters && filters.sort === 'popular') {
            url = BASE + '/manga/page/' + page + '/?m_orderby=views';
        } else if (filters && filters.sort === 'rating') {
            url = BASE + '/manga/page/' + page + '/?m_orderby=rating';
        } else {
            // latest / default
            url = page === 1 ? BASE + '/' : BASE + '/page/' + page + '/';
        }

        const html = await fetchHtml(url);
        const manga_list = [];
        const seen = {};

        // Madara card: blok yang mengandung link /manga/<slug>/ + img + judul
        // Pecah per item agar regex tidak lompat antar kartu
        const blocks = html.split(/class="[^"]*(?:page-item-detail|manga__item|item-thumb|bsx|utao)[^"]*"/i);

        for (let i = 1; i < blocks.length; i++) {
            const b = blocks[i].slice(0, 4000);
            const link = match1(/href=["']([^"']*\/manga\/[^"']+)["']/i, b);
            if (!link) continue;
            const id = abs(link);
            if (seen[id]) continue;

            const imgTag = match1(/(<img[^>]+>)/i, b);
            let cover = imgFromTag(imgTag);
            if (/data:image|placeholder|no-image/i.test(cover)) {
                cover = abs(match1(/data-src=["']([^"']+)["']/i, b));
            }

            let title = clean(match1(/<h[23][^>]*class="[^"]*h5[^"]*"[^>]*>([\s\S]*?)<\/h[23]>/i, b))
                || clean(match1(/class="[^"]*post-title[^"]*"[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i, b))
                || clean(match1(/<a[^>]*title=["']([^"']+)["'][^>]*>/i, b))
                || clean(match1(/alt=["']([^"']+)["']/i, imgTag));
            if (!title) continue;

            const latest = clean(match1(/class="[^"]*chapter[^"]*"[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i, b))
                || clean(match1(/(Chapter\s*[\d.]+)/i, b));
            const rating = match1(/class="[^"]*(?:score|rating)[^"]*"[^>]*>\s*([\d.]+)/i, b) || '-';

            seen[id] = true;
            manga_list.push({
                id: id,
                title: title,
                cover_url: cover,
                latest_chapter: latest ? latest.replace(/^chapter/i, 'Ch.') : '',
                rating: rating,
                views: '-'
            });
        }

        // Fallback super generik kalau tema berubah
        if (!manga_list.length) {
            const re = /<a[^>]+href=["']([^"']*\/manga\/[^"'\/]+\/?)["'][^>]*>([\s\S]{0,600}?)<\/a>/gi;
            for (const m of all(re, html)) {
                const id = abs(m[1]);
                if (seen[id]) continue;
                const cover = imgFromTag(match1(/(<img[^>]+>)/i, m[2]));
                const title = clean(m[2]) || clean(match1(/alt=["']([^"']+)["']/i, m[2]));
                if (!title || title.length < 2) continue;
                seen[id] = true;
                manga_list.push({ id, title, cover_url: cover, latest_chapter: '', rating: '-', views: '-' });
            }
        }
        return { manga_list };
    },

    async getDetail(slug) {
        const url = abs(slug);
        const html = await fetchHtml(url);

        const title = clean(match1(/<h1[^>]*>([\s\S]*?)<\/h1>/i, html))
            || clean(match1(/property=["']og:title["'][^>]*content=["']([^"']+)["']/i, html))
            || 'Unknown Title';

        let cover = abs(match1(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i, html)
            || match1(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i, html));
        if (!cover) {
            const thumb = match1(/class="[^"]*summary_image[^"]*"[\s\S]{0,800}?(<img[^>]+>)/i, html);
            cover = imgFromTag(thumb);
        }

        let description = clean(match1(/class="[^"]*(?:summary__content|description-summary|entry-content)[^"]*"[^>]*>([\s\S]*?)<\/div>/i, html))
            || clean(match1(/name=["']description["'][^>]*content=["']([^"']+)["']/i, html))
            || 'Tidak ada deskripsi.';

        const author = clean(match1(/Author\(s\)[\s\S]{0,300}?<a[^>]*>([\s\S]*?)<\/a>/i, html))
            || clean(match1(/Pengarang[\s\S]{0,200}?>([^<]{2,60})</i, html)) || '-';
        const artist = clean(match1(/Artist\(s\)[\s\S]{0,300}?<a[^>]*>([\s\S]*?)<\/a>/i, html)) || author;
        const rating = match1(/class="[^"]*score[^"]*"[^>]*>\s*([\d.]+)/i, html) || '-';

        const genres = [];
        const genreBlock = match1(/Genre\(s\)([\s\S]{0,1500}?)(?:Release|Status|Author|Artist|<\/div>\s*<\/div>)/i, html);
        for (const m of all(/<a[^>]*>([^<]+)<\/a>/gi, genreBlock)) {
            const g = clean(m[1]);
            if (g && genres.indexOf(g) === -1) genres.push(g);
        }

        // Chapters Madara
        const chapters = [];
        const seen = {};
        const chRe = /<li[^>]*class="[^"]*wp-manga-chapter[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
        for (const m of all(chRe, html)) {
            const block = m[1];
            const href = abs(match1(/href=["']([^"']+)["']/i, block));
            if (!href || seen[href]) continue;
            const chTitle = clean(match1(/<a[^>]*>([\s\S]*?)<\/a>/i, block)) || 'Chapter';
            const date = clean(match1(/class="[^"]*chapter-release-date[^"]*"[^>]*>([\s\S]*?)<\//i, block))
                || clean(match1(/<i>([^<]+)<\/i>/i, block)) || '-';
            seen[href] = true;
            chapters.push({ id: href, title: chTitle, endpoint: href, date: date, _num: chapterNum(chTitle, href) });
        }

        // Fallback: semua link chapter
        if (!chapters.length) {
            const re = /<a[^>]+href=["']([^"']*(?:chapter|episode)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
            for (const m of all(re, html)) {
                const href = abs(m[1]);
                if (seen[href] || href === url) continue;
                const chTitle = clean(m[2]);
                if (!chTitle) continue;
                seen[href] = true;
                chapters.push({ id: href, title: chTitle, endpoint: href, date: '-', _num: chapterNum(chTitle, href) });
            }
        }

        // WAJIB: urut dari Bab 1 / paling awal
        chapters.sort((a, b) => a._num - b._num);
        chapters.forEach(c => { delete c._num; });

        return {
            title, cover_url: cover, description,
            author, artist, rating, views: '-',
            genres, chapters
        };
    },

    async getChapterImages(endpoint) {
        const url = abs(endpoint);
        const html = await fetchHtml(url);
        const images = [];
        const seen = {};

        function push(u) {
            u = abs((u || '').replace(/\\\//g, '/'));
            if (!u || seen[u]) return;
            if (/logo|favicon|avatar|banner|ads|placeholder/i.test(u)) return;
            if (!/\.(jpe?g|png|webp|avif)(\?|$)/i.test(u)) return;
            seen[u] = true;
            images.push(u);
        }

        // 1) ts_reader.run({... "images":[...]})
        const ts = match1(/ts_reader\.run\((\{[\s\S]*?\})\);/i, html);
        if (ts) {
            for (const m of all(/"(https?:\\?\/\\?\/[^"]+?\.(?:jpe?g|png|webp)[^"]*)"/gi, ts)) push(m[1]);
            if (images.length) return images;
        }

        // 2) Area reader Madara
        let area = match1(/class="[^"]*reading-content[^"]*"[^>]*>([\s\S]*?)(?:class="[^"]*(?:nav-links|chapter-nav|comment)|<\/article>)/i, html) || html;
        for (const m of all(/<img[^>]+>/gi, area)) {
            push(match1(/(?:data-src|data-lazy-src|data-original|src)\s*=\s*["']([^"']+)["']/i, m[0]));
        }
        if (images.length) return images;

        // 3) Fallback: JSON / array gambar di script
        for (const m of all(/["'](https?:\/\/[^"']+?\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["']/gi, html)) push(m[1]);
        return images;
    }
};
