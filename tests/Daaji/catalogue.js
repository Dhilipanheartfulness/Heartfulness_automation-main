// Daaji.org (https://staging.daaji.org) - ONE catalogue for the automation suite AND the QA workbooks
// (scripts/Heartfulness.org/build_app_reports.py tests/Daaji ... -> docs/Daaji/Daaji_Test_Scenarios|Manual_Test_Cases|Issue_Log.xlsx).
// Explored and verified on the staging site on 16-Dec-2026 (589 pages in sitemap.xml).
//
// Scope (user, 16-Dec-2026): every scenario, every navigation and every click on all internal pages. A click that opens a NEW TAB is
// checked by its URL only and the tab is closed, then the flow goes on. Every page of the sitemap is opened in the browser.
// The contact form is validated field by field but NEVER sent (Google reCAPTCHA - sending is a manual case).

const BASE = (process.env.DAAJI_URL || 'https://staging.daaji.org').replace(/\/$/, '');
const u = (p = '/') => BASE + p;
const D = 'DEF-DJ-';

/** Header menu: same-tab pages, and the two hover menus. */
const NAV = [
    ['About', '/about', /Kamlesh D\. Patel/],
    ['Travel Diaries', '/travel-diaries', /^Travel Diaries$/],
    ['Media/Press', '/media-press', /^Media\/Press$/],
    ['Heartificial Intelligence', '/heartificial-intelligence', /^Heartificial Intelligence$/],
    ['Contact', '/contact', /^Contact$/],
];
const MENUS = {
    Wisdom: [['Articles', '/wisdom/articles'], ['Videos', '/wisdom/videos'], ['Podcasts', '/wisdom/podcasts'], ['Daaji’s Message', '/wisdom/messages']],
    Publications: [['Books', '/publications/books'], ['From The Desk of Daaji', '/publications/from-the-desk-of-daaji'], ['Huffington Post', '/publications/huffington-post'], ['Speaking Tree', '/publications/speaking-tree']],
};
/** Footer: column -> [text, internal path] (same tab). */
const FOOTER = {
    'Quick Links': [['About', '/about'], ['Wisdom', '/wisdom/articles'], ['Publications', '/publications/books'], ['Travel Diaries', '/travel-diaries'], ['Media/Press', '/media-press'], ['Contact', '/contact']],
    "From Daaji's Desk": [['Masterclass Series', '/masterclass']],
    Wisdom: [['Articles', '/wisdom/articles'], ['Videos', '/wisdom/videos'], ['Podcasts', '/wisdom/podcasts'], ['Messages', '/wisdom/messages']],
    Publications: [['Books', '/publications/books'], ['From the Desk of Daaji', '/publications/from-the-desk-of-daaji'], ['Huffington Post', '/publications/huffington-post'], ['Speaking Tree', '/publications/speaking-tree']],
    Legal: [['Terms of use', '/terms-of-use'], ['Privacy', '/privacy-policy']],
};
/** Footer links that open a new tab: text -> expected URL. */
const FOOTER_NEW_TAB = [
    ['Facebook', /facebook\.com\/kamleshdaaji/],
    ['X', /(x|twitter)\.com\/kamleshdaaji/],
    ['LinkedIn', /linkedin\.com\/(in\/kamleshdaaji|.*login|authwall)/],
    ['Instagram', /instagram\.com\/(kamleshdaaji|accounts\/login)/],
    ['Play Store', /play\.google\.com\/store\/apps\/details\?id=org\.heartfulness\.heartintune\.prod/],
    ['App Store', /heartfulness\.app\.link|apps\.apple\.com|heartfulness/],
    ['Newsletter', /awsstaging\.heartfulness\.org\/subscriptions/],
];
const SOCIAL = [['Facebook', /facebook\.com\/kamleshdaaji/], ['X', /(x|twitter)\.com\/kamleshdaaji/], ['LinkedIn', /linkedin\.com\/(in\/kamleshdaaji|.*login|authwall)/], ['Instagram', /instagram\.com\/(kamleshdaaji|accounts\/login)/]];

/** Main pages: path, title (regex), a heading that must be visible. */
const PAGES = [
    { path: '/', name: 'Home', title: /^Daaji — Kamlesh D\. Patel \| Heartfulness Guide & Spiritual Teacher/, heading: /Daaji\s*–\s*the Global Guide of Heartfulness/ },
    { path: '/about', name: 'About', title: /^Daaji \(Kamlesh D\. Patel\) Biography/, heading: /^Kamlesh D\. Patel$/ },
    { path: '/contact', name: 'Contact', title: /^Contact Daaji/, heading: /^Contact$/ },
    { path: '/heartificial-intelligence', name: 'Heartificial Intelligence', title: /^Heartificial Intelligence/, heading: /^Heartificial Intelligence$/ },
    { path: '/media-press', name: 'Media/Press', title: /Press/, heading: /^Media\/Press$/ },
    { path: '/travel-diaries', name: 'Travel Diaries', title: /^Daaji's Travel Diaries/, heading: /^Travel Diaries$/ },
    { path: '/wisdom/articles', name: 'Articles', title: /ARTICLES|Articles/, heading: /^Wisdom from Daaji$/ },
    { path: '/wisdom/videos', name: 'Videos', title: /VIDEO|Video/, heading: /^Videos from our YouTube Channel$/ },
    { path: '/wisdom/podcasts', name: 'Podcasts', title: /Podcasts/, heading: /^Podcasts by Daaji$/ },
    { path: '/wisdom/messages', name: 'Messages', title: /^Daaji's Messages/, heading: /^Messages from Daaji$/ },
    { path: '/publications/books', name: 'Books', title: /^Daaji's Books/, heading: /^Popular Books of Daaji$/ },
    { path: '/publications/from-the-desk-of-daaji', name: 'From the Desk of Daaji', title: /From the desk of Daaji/i, heading: /^Publications by Daaji$/ },
    { path: '/publications/huffington-post', name: 'Huffington Post', title: /Huffington Post/, heading: /^Publications by Daaji$/ },
    { path: '/publications/speaking-tree', name: 'Speaking Tree', title: /Speaking Tree/, heading: /^Publications by Daaji$/ },
    { path: '/masterclass', name: 'Masterclass', title: null, heading: /A Free 3-Day Heartfulness Masterclass, Guided by Daaji/ },
    { path: '/live-sessions', name: 'Live Sessions', title: /^Join Daaji Live Sessions/, heading: /^Coming Soon/ },
    { path: '/public-appearance-travel-schedule', name: 'Public Appearances', title: /^Daaji Public Appearances/, heading: /^Coming Soon/ },
    { path: '/gallery', name: 'Gallery', title: /^Daaji Photo Gallery/, heading: /^Gallery$/ },
    { path: '/terms-of-use', name: 'Terms of Use', title: /^Terms of Use \| Daaji\.org/, heading: /^Terms of Use$/ },
    { path: '/privacy-policy', name: 'Privacy Policy', title: /^Privacy Policy \| Daaji\.org/, heading: /^Privacy and Cookie Policy$/ },
];

/** Listing pages with cards and pagination: path, detail-link prefix, breadcrumb name of the detail page. */
const LISTINGS = [
    { key: 'articles', path: '/wisdom/articles', prefix: '/wisdom/articles/', crumb: 'Articles', filters: true },
    { key: 'messages', path: '/wisdom/messages', prefix: '/wisdom/messages/', crumb: 'Messages', filters: true },
    { key: 'podcasts', path: '/wisdom/podcasts', prefix: '/wisdom/podcasts/', crumb: 'Podcasts', filters: true },
    { key: 'travel', path: '/travel-diaries', prefix: '/travel-diaries/', crumb: 'Travel Diaries', filters: true },
    { key: 'press', path: '/media-press', prefix: '/media-press/', crumb: 'Media & Press', filters: true },
    { key: 'desk', path: '/publications/from-the-desk-of-daaji', prefix: '/publications/from-the-desk-of-daaji/', crumb: 'From the Desk of Daaji', filters: false },
    { key: 'huffpost', path: '/publications/huffington-post', prefix: '/publications/huffington-post/', crumb: 'Huffington Post', filters: false },
    { key: 'speakingtree', path: '/publications/speaking-tree', prefix: '/publications/speaking-tree/', crumb: 'Speaking Tree', filters: false },
];

/** The 10 books of /publications/books (title, the books-app slug). */
const BOOKS = [
    ['Dharma', 'dharma'], ['Ashtavakra Mahagita', 'ashtavakra-mahagita'], ['The Heart of Jainism', 'the-heart-of-jainism'], ['The Heartfulness Way Book 2', 'the-heartfulness-way-book'],
    ['Holy Tirthankars', 'holy-tirthankar'], ['The Power of Paradox', 'the-power-of-paradox'], ['Spiritual Anatomy', 'spiritual-anatomy'], ['Wisdom Bridge', 'the-wisdom-bridge'],
    ['Designing Destiny', 'designing-destiny'], ['The Heartfulness Way', 'the-heartfulness-way'],
];
const MESSAGE_LANGUAGES = ['English', 'Tamil', 'Chinese-Simplified', 'Chinese-Traditional', 'French', 'Gujarati', 'Marathi', 'Portuguese(Brazilian)', 'Russian', 'Spanish'];

/** Sitemap URLs that open "Page Not Found" when loaded directly (DEF-DJ-URL-1) - reported by DJ-ALL-URL, not by the page chunks. */
const KNOWN_BROKEN_URLS = {
    '/travel-diaries/raipur-Chhattisgarh-20thto23rdApril-2025': D + 'URL-1',
    '/wisdom/articles/existence-and-journey-ofsoul-in-human-body': D + 'URL-1',
};
/**
 * External source links of press / Speaking Tree articles that no longer reach the article (DEF-DJ-LNK-1, found 17-Dec-2026).
 * Value: what happens. Any OTHER broken source link still fails the scenario as a new problem.
 */
/** Pages whose article text is missing (only title + picture) - DEF-DJ-CONT-1, found 17-Dec-2026. */
const KNOWN_EMPTY_PAGES = {
    '/publications/from-the-desk-of-daaji/makes-us-human': D + 'CONT-1',
    '/character-lifestyle/attitude-full-of-love': D + 'CONT-1',
    '/meditation/meditation-thinking-to-feeling': D + 'CONT-1',
    '/sahaj-marg/a-true-guru': D + 'CONT-1',
};
const KNOWN_OUTDATED_LINKS = {
    'http://www.srcm.org/centres/': '404',
    'http://www.chicagotribune.com/suburbs/arlington-heights/community/chi-ugc-article-national-meditation-conference-offers-heartfu-2016-06-20-story.html': '404',
    'http://www.speakingtree.in/blog/guided-heartfulness-relaxation': 'lands on the Speaking Tree home of timesofindia.com, not the article',
    'http://www.speakingtree.in/blog/listen-to-the-heart-629835': 'lands on the Speaking Tree home of timesofindia.com, not the article',
    'http://speakingfreelywithdennis.com/about-dennis/': '404',
    'https://mozaic.theassemblage.com/the-beauty-of-surrender/': 'the site no longer exists (no DNS)',
    'https://www.heartfulness.org/masterclass': '404',
    'https://www.thriveglobal.com/stories/35079-rx-is-meditation-at-least-1x-per-day': '404',
    'http://daaji.org/wp-content/uploads/2019/08/daaji-bond-of-protection-hindi.pdf': '404 (Hindi PDF)',
};
/** Every sitemap page (snapshot data/sitemap.json, 16-Dec-2026) in groups of at most 30 - one browser scenario per group (09_AllPages). */
const SITEMAP = require('./data/sitemap.json').paths;
const PAGE_GROUPS = [
    ['MAIN', 'Main pages', (p) => p.split('/').length <= 2 && !p.startsWith('/travel-diaries/')],
    ['WIS', 'Wisdom pages', (p) => p.startsWith('/wisdom/')],
    ['PUB', 'Publications pages', (p) => p.startsWith('/publications/')],
    ['PRESS', 'Media/Press pages', (p) => p.startsWith('/media-press/')],
    ['TRAVEL', 'Travel Diaries pages', (p) => p.startsWith('/travel-diaries/')],
    ['OLD', 'Older article sections (heartfulness, reflections, spirituality, meditation, yoga, ...)', () => true],
];
const PAGE_CHUNKS = (() => {
    const left = [...SITEMAP];
    const out = [];
    for (const [key, label, match] of PAGE_GROUPS) {
        const list = left.filter(match);
        list.forEach((p) => left.splice(left.indexOf(p), 1));
        for (let i = 0; i < list.length; i += 30) {
            const paths = list.slice(i, i + 30);
            out.push({ id: `DJ-ALL-${key}-${String(i / 30 + 1).padStart(2, '0')}`, label, from: i + 1, to: i + paths.length, total: list.length, paths });
        }
    }
    return out;
})();
/** Pages without an H1 heading (DEF-DJ-SEO-2). */
const NO_H1 = ['/', '/about', '/masterclass', '/terms-of-use', '/privacy-policy', '/gallery'];

const app = {
    code: 'daaji',
    name: 'Daaji.org - website of Daaji (Kamlesh D. Patel)',
    prefix: 'Daaji',
    docsDir: 'Daaji',
    base: u('/'),
    env: 'Staging (staging.daaji.org; robots.txt "Disallow: /")',
    pre: 'Browser open (Chrome); https://staging.daaji.org reachable',
    scope: 'Every page of the site (all 589 sitemap pages opened in the browser) and every click: header menu and its Wisdom / Publications hover menus, ' +
        'footer (all columns, social icons, app badges, newsletter, legal), home page (every section, CTA and card), About (published works, timeline, gallery), ' +
        'Wisdom (Articles / Videos / Podcasts / Messages: tabs, cards, pagination, Year filter, Sort, detail pages, video pop-up, message Play Video / Book / Share / Download / language), ' +
        'Publications (10 books: New release / Know More / Order Now / Buy Now / Listen now; From the Desk of Daaji, Huffington Post, Speaking Tree listings and articles), ' +
        'Travel Diaries (all 66 listing pages, filters, diaries), Media/Press, Contact (every field validation, terms, topic, FAQ - never sent), Heartificial Intelligence, ' +
        'Masterclass (sessions, Register / Join Now, 15 FAQs), Live Sessions, Public Appearances, Gallery, Terms, Privacy (15 sections), the 404 page, ' +
        'every internal and external link (HTTP), phone layout and SEO basics. New-tab links: URL checked and the tab closed - nothing is done on the other site.',
    run: 'npm run test:daaji   (= npx playwright test tests/Daaji --project=chromium --workers=4 --retries=1)',
    report: 'npm run report:daaji',
};

const cases = {};
/** Register a scenario. o: { module, feature, url, steps, data, expected, type, priority, newTab, spec, manual, pre } */
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || app.base, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '', manual: !!o.manual };
    if (o.pre) cases[id].pre = o.pre;
}

// ---------------------------------------------------------------- 01 Header & footer
{
    const M = { module: 'Header & footer', spec: '01_HeaderFooter.spec.js' };
    add('DJ-HDR-001', 'Header shows the Heartfulness logo and the menu About, Wisdom, Publications, Travel Diaries, Media/Press, Heartificial Intelligence, Contact on every main page', { ...M, feature: 'Header', type: 'Smoke', priority: 'P1',
        steps: '1. Open each main page\n2. Look at the header', expected: 'Logo + the 7 menu entries on every page' });
    add('DJ-HDR-002', 'The Heartfulness logo opens the home page from every main page', { ...M, feature: 'Logo', type: 'Navigation', priority: 'P1', url: u('/about'),
        steps: '1. Open a page\n2. Click the logo', expected: 'Home page (/) in the same tab' });
    add('DJ-HDR-003', `Header links ${NAV.map((n) => n[0]).join(', ')} open their pages in the same tab`, { ...M, feature: 'Header menu', type: 'Navigation', priority: 'P1',
        steps: '1. Click each header link\n2. Check URL and page heading', expected: NAV.map((n) => `${n[0]} -> ${n[1]}`).join('; ') });
    add('DJ-HDR-004', 'Hovering "Wisdom" shows Articles, Videos, Podcasts, Daaji’s Message', { ...M, feature: 'Wisdom menu', steps: '1. Hover Wisdom', expected: 'The 4 entries are shown; moving away hides them' });
    add('DJ-HDR-005', 'Each "Wisdom" menu entry opens its page', { ...M, feature: 'Wisdom menu', type: 'Navigation', priority: 'P1',
        steps: '1. Hover Wisdom\n2. Click each entry', expected: MENUS.Wisdom.map((n) => `${n[0]} -> ${n[1]}`).join('; ') });
    add('DJ-HDR-006', 'Hovering "Publications" shows Books, From The Desk of Daaji, Huffington Post, Speaking Tree', { ...M, feature: 'Publications menu', steps: '1. Hover Publications', expected: 'The 4 entries are shown' });
    add('DJ-HDR-007', 'Each "Publications" menu entry opens its page', { ...M, feature: 'Publications menu', type: 'Navigation', priority: 'P1',
        steps: '1. Hover Publications\n2. Click each entry', expected: MENUS.Publications.map((n) => `${n[0]} -> ${n[1]}`).join('; ') });
    add('DJ-HDR-008', 'Header stays at the top while the page is scrolled (sticky)', { ...M, feature: 'Header', url: u('/about'), steps: '1. Scroll to the bottom', expected: 'Header still visible at the top' });
    add('DJ-FTR-001', 'Footer shows Social, Quick Links, From Daaji\'s Desk, Wisdom, Publications, Talk To US and the app badges on every main page', { ...M, feature: 'Footer', type: 'Smoke', priority: 'P1',
        steps: '1. Open each main page\n2. Look at the footer', expected: 'All footer columns on every page' });
    for (const [col, links] of Object.entries(FOOTER)) {
        const id = { 'Quick Links': 'DJ-FTR-002', "From Daaji's Desk": 'DJ-FTR-003', Wisdom: 'DJ-FTR-004', Publications: 'DJ-FTR-005', Legal: 'DJ-FTR-006' }[col];
        add(id, `Footer "${col}" links ${links.map((l) => l[0]).join(', ')} open their pages`, { ...M, feature: 'Footer ' + col, type: 'Navigation', priority: 'P1',
            steps: '1. Click each link in the footer\n2. Check URL + heading\n3. Back', expected: links.map((l) => `${l[0]} -> ${l[1]}`).join('; ') });
    }
    add('DJ-FTR-007', 'Footer social icons Facebook, X, LinkedIn, Instagram open Daaji\'s pages in a new tab', { ...M, feature: 'Footer social', type: 'Navigation',
        newTab: 'facebook.com/kamleshdaaji | x.com/kamleshdaaji | linkedin.com/in/kamleshdaaji | instagram.com/kamleshdaaji', steps: '1. Click each icon\n2. Check the new tab URL\n3. Close the tab', expected: 'Each opens the right profile in a new tab' });
    add('DJ-FTR-008', 'Footer Play Store / App Store badges open the HeartInTune app pages in a new tab', { ...M, feature: 'Footer apps', type: 'Navigation',
        newTab: 'play.google.com ... org.heartfulness.heartintune.prod | heartfulness.app.link/appwebsite', steps: '1. Click each badge\n2. Check URL\n3. Close', expected: 'App store pages open in a new tab' });
    add('DJ-FTR-009', 'Footer "Newsletter" opens the Heartfulness subscriptions page in a new tab', { ...M, feature: 'Footer newsletter', type: 'Navigation', newTab: 'awsstaging.heartfulness.org/subscriptions/',
        steps: '1. Click Newsletter\n2. Check URL\n3. Close', expected: 'Subscriptions page in a new tab' });
    add('DJ-FTR-010', 'Footer "Heartificial Intelligence" opens the site\'s own Heartificial Intelligence page (as the header does)', { ...M, feature: 'Footer Quick Links', type: 'Navigation',
        steps: '1. Click Heartificial Intelligence in the footer', expected: '/heartificial-intelligence of this site in the same tab' });
    add('DJ-FTR-011', 'Footer "New Book Release" opens the Heartfulness books page', { ...M, feature: 'Footer From Daaji\'s Desk', type: 'Navigation',
        steps: '1. Click New Book Release\n2. Check the URL\n3. Back', expected: 'heartfulness.org/books (Books page) answers' });
    add('DJ-FTR-012', 'Footer e-mail daaji@heartfulness.org is a mailto: link', { ...M, feature: 'Talk To US', expected: 'href = mailto:daaji@heartfulness.org' });
}

// ---------------------------------------------------------------- 02 Home
{
    const M = { module: 'Home page', url: u('/'), spec: '02_Home.spec.js' };
    add('DJ-HOME-001', 'Home page loads: HTTP 200, title, hero "Daaji – the Global Guide of Heartfulness" with the quote, and all sections (About Daaji, Deepen Your Practice, New Book Release, Masterclass Series, Public Appearances, Recent Talks, Explore Further, Read/Listen, Gallery, Latest News & Updates, Global Meditation Summit)', { ...M, feature: 'Home', type: 'Smoke', priority: 'P1',
        steps: `1. Open ${u('/')}\n2. Scroll through the page`, expected: 'All sections shown, every image loads' });
    add('DJ-HOME-002', 'Hero "Daaji\'s Messages" button opens the Messages page', { ...M, feature: 'Hero', type: 'Navigation', priority: 'P1', expected: '/wisdom/messages' });
    add('DJ-HOME-003', '"Join Masterclass" opens the Masterclass page', { ...M, feature: 'Deepen Your Practice', type: 'Navigation', expected: '/masterclass' });
    add('DJ-HOME-004', '"Read More About Daaji" opens the About page', { ...M, feature: 'About Daaji', type: 'Navigation', expected: '/about' });
    add('DJ-HOME-005', 'New Book Release "Learn More" opens the new book\'s page', { ...M, feature: 'New Book Release', type: 'Navigation', expected: 'heartfulness.org/books/<book> answers (same tab)' });
    add('DJ-HOME-006', 'Public Appearances "View Schedule" opens the schedule page', { ...M, feature: 'Public Appearances', type: 'Navigation', expected: '/public-appearance-travel-schedule' });
    add('DJ-HOME-007', 'Every recent Travel Diary card on the home page opens its diary (title matches the card)', { ...M, feature: 'Recent travels', type: 'Navigation', priority: 'P1',
        steps: '1. Click each travel card\n2. Check the diary heading\n3. Back', expected: 'Each card opens /travel-diaries/<slug> with the card\'s title as heading' });
    add('DJ-HOME-008', '"Read & Listen" opens the Articles page', { ...M, feature: 'Read/Listen to Daaji', type: 'Navigation', expected: '/wisdom/articles' });
    add('DJ-HOME-009', '"View All Books" opens the Books page', { ...M, feature: 'Read/Listen to Daaji', type: 'Navigation', expected: '/publications/books' });
    add('DJ-HOME-010', '"Explore Practices" opens the Heartfulness practices page in a new tab', { ...M, feature: 'Explore Further', type: 'Navigation', newTab: 'awsstaging.heartfulness.org/in-en/heartfulness-practices/',
        steps: '1. Click Explore Practices\n2. Check URL\n3. Close the tab', expected: 'Practices page in a new tab' });
    add('DJ-HOME-011', 'Latest News & Updates cards open their press pages (internal: same tab, newspaper: new tab)', { ...M, feature: 'Latest News & Updates', type: 'Navigation', priority: 'P1',
        newTab: 'timesofindia.indiatimes.com (Speaking Tree article)', steps: '1. Click each news card', expected: 'Internal cards open /media-press/<slug>; external ones open the newspaper in a new tab' });
    add('DJ-HOME-012', 'Global Meditation Summit block: when it is shown, its "Read More" links open a page (today the block is hidden - OBS-DJ-11)', { ...M, feature: 'Global Meditation Summit', type: 'Navigation', expected: 'Block hidden: nothing to click. Block shown: each Read More opens the summit item (no href="#")' });
    add('DJ-HOME-013', 'Home gallery shows its photos and every photo loads', { ...M, feature: 'Gallery', expected: 'Photos visible, none broken' });
    add('DJ-HOME-014', 'Every link of the home page answers (no broken link)', { ...M, feature: 'Links', priority: 'P1', steps: '1. Request every link of the page', expected: 'HTTP < 400 (bot-protected social sites excepted)' });
}

// ---------------------------------------------------------------- 03 About
{
    const M = { module: 'About', url: u('/about'), spec: '03_About.spec.js' };
    add('DJ-ABT-001', 'About page shows Kamlesh D. Patel, Personal & Professional Background, Daaji’s Association with Heartfulness, Timeline & Milestones, Published Works, Gallery', { ...M, feature: 'About', type: 'Smoke', priority: 'P1', expected: 'All sections shown, every image loads' });
    add('DJ-ABT-002', 'Published Works: every book link opens that book\'s page', { ...M, feature: 'Published Works', type: 'Navigation', priority: 'P1', steps: '1. Click each book\n2. Check the URL\n3. Back', expected: 'Each book page answers (heartfulness.org books pages)' });
    add('DJ-ABT-003', 'Gallery slider: Next / Previous slide change the photo', { ...M, feature: 'Gallery slider', steps: '1. Scroll to Gallery\n2. Click Next slide\n3. Click Previous slide', expected: 'Next shows another photo; Previous brings the first one back' });
    add('DJ-ABT-004', '"Read Daaji’s Articles on" The Speaking Tree / Huffington Post open their listings', { ...M, feature: 'Articles on', type: 'Navigation', expected: '/publications/speaking-tree; /publications/huffington-post' });
    add('DJ-ABT-005', '"Read & Listen", "View All Books" and "View Details" open Articles, Books and Travel Diaries', { ...M, feature: 'CTAs', type: 'Navigation', expected: '/wisdom/articles; /publications/books; /travel-diaries' });
    add('DJ-ABT-006', 'Every link of the About page answers', { ...M, feature: 'Links', expected: 'HTTP < 400' });
}

// ---------------------------------------------------------------- 04 Wisdom
{
    const M = { module: 'Wisdom', spec: '04_Wisdom.spec.js' };
    add('DJ-WIS-001', 'Wisdom tabs Articles / Videos / Podcasts / Messages switch between the four pages (from each of them)', { ...M, url: u('/wisdom/articles'), feature: 'Tabs', type: 'Navigation', priority: 'P1', expected: 'Each tab opens its page; heading "Wisdom from Daaji"' });
    add('DJ-WIS-002', 'Videos: every video card opens the YouTube player pop-up with that video; Close and Escape close it', { ...M, url: u('/wisdom/videos'), feature: 'Video pop-up', priority: 'P1',
        steps: '1. Click each video card\n2. Check the embedded YouTube player\n3. Close', expected: 'Pop-up with the card title and youtube.com/embed/<id>; closes with Close / Escape' });
    add('DJ-WIS-003', 'Videos: "Load more" adds more videos until all are shown', { ...M, url: u('/wisdom/videos'), feature: 'Load more', expected: 'More cards after each click' });
    add('DJ-WIS-004', 'Video detail pages show the YouTube player and the breadcrumb Home > Videos', { ...M, url: u('/wisdom/videos/every-moment-is-a-choice'), feature: 'Video page', expected: 'youtube.com/embed iframe; breadcrumb links work' });
    add('DJ-WIS-005', 'Podcast pages list their episodes and every episode audio file answers', { ...M, url: u('/wisdom/podcasts/soul-yatra'), feature: 'Podcast', priority: 'P1', expected: 'Episodes with an audio player; every .mp3 answers' });
    add('DJ-WIS-006', 'Message page: "Play Video" shows the message video (YouTube)', { ...M, url: u('/wisdom/messages/surrender'), feature: 'Message', priority: 'P1', expected: 'youtube.com/embed player shown' });
    add('DJ-WIS-007', 'Message page: "Book" shows the book or "Book is not available in this language."', { ...M, url: u('/wisdom/messages/surrender'), feature: 'Message', expected: 'Book view or the not-available message' });
    add('DJ-WIS-008', 'Message page: "Share" shares the page link', { ...M, url: u('/wisdom/messages/surrender'), feature: 'Message', expected: 'The browser share / copy is called with the message URL' });
    add('DJ-WIS-009', 'Message page: "Download" downloads the message PDF in the chosen language', { ...M, url: u('/wisdom/messages/surrender'), feature: 'Message', priority: 'P1', expected: 'A .pdf for English; after choosing Tamil a Tamil .pdf' });
    add('DJ-WIS-010', `Message page: language list ${MESSAGE_LANGUAGES.join(', ')} and choosing a language switches the message`, { ...M, url: u('/wisdom/messages/surrender'), feature: 'Message language', priority: 'P1', expected: 'All languages listed, English selected; the chosen language is shown' });
    add('DJ-WIS-011', 'Message page: "Related Messages" and "View More" open messages', { ...M, url: u('/wisdom/messages/surrender'), feature: 'Related', type: 'Navigation', expected: 'Each related card opens its message; View More -> /wisdom/messages' });
}

// ---------------------------------------------------------------- Listings (06_Listings.spec.js) - one block per listing page
{
    const M = { module: 'Listings', spec: '06_Listings.spec.js' };
    const N = { articles: 'Articles', messages: 'Messages', podcasts: 'Podcasts', travel: 'Travel Diaries', press: 'Media/Press', desk: 'From the Desk of Daaji', huffpost: 'Huffington Post', speakingtree: 'Speaking Tree' };
    for (const L of LISTINGS) {
        const n = N[L.key];
        const k = L.key.toUpperCase();
        const base = { ...M, module: n, url: u(L.path) };
        add(`DJ-${k}-001`, `${n}: page loads with its heading and cards (image, date, title, summary)`, { ...base, feature: 'Listing', type: 'Smoke', priority: 'P1', expected: 'Cards shown; every image loads' });
        add(`DJ-${k}-002`, `${n}: a card opens its page (title, breadcrumb Home > ${L.crumb}); the breadcrumb leads back`, { ...base, feature: 'Card', type: 'Navigation', priority: 'P1',
            steps: '1. Click the first card\n2. Check heading = card title\n3. Click the breadcrumb', expected: `${L.prefix}<slug> opens; breadcrumb returns to ${L.path}` });
        add(`DJ-${k}-003`, `${n}: image, title and "Read More" of a card all open the same page`, { ...base, feature: 'Card', type: 'Navigation', expected: 'Same URL from the three links' });
        add(`DJ-${k}-004`, `${n}: pagination Next / Previous / page number / last page work; Previous is disabled on page 1 and Next on the last page`, { ...base, feature: 'Pagination', priority: 'P1', expected: 'Other cards on every page; buttons enabled / disabled correctly' });
        add(`DJ-${k}-005`, `${n}: every listing page is walked and every card on it opens a working page; together they cover the sitemap's ${n} pages`, { ...base, feature: 'All cards', priority: 'P1',
            steps: '1. Go through all listing pages with Next\n2. Collect every card\n3. Click the first card of every page and request all', expected: 'Every card page answers 200; the number of cards matches the sitemap' });
        if (L.filters) {
            add(`DJ-${k}-006`, `${n}: Year filter - each year shows only that year's items; "All" shows everything again`, { ...base, feature: 'Year filter', priority: 'P1', expected: 'Every card date is in the chosen year; All = the full list' });
            add(`DJ-${k}-007`, `${n}: Sort "Old" lists the oldest first and "Latest" the newest first`, { ...base, feature: 'Sort', expected: 'Card dates descending for Latest, ascending for Old' });
        }
    }
    add('DJ-HUFFPOST-008', 'Huffington Post article: "CONTINUE READING" opens the article on huffingtonpost in a new tab', { ...M, module: 'Huffington Post', url: u('/publications/huffington-post/god-is-not-for-sale'), feature: 'Continue reading', type: 'Navigation',
        newTab: 'huffingtonpost.in / huffpost.com article', expected: 'New tab with the article URL; closed' });
    add('DJ-SPEAKINGTREE-008', 'Speaking Tree article: "Continue Reading.." opens the article on speakingtree.in in a new tab', { ...M, module: 'Speaking Tree', url: u('/publications/speaking-tree/guided-heartfulness-relaxation'), feature: 'Continue reading', type: 'Navigation',
        newTab: 'speakingtree.in/blog/...', expected: 'New tab with the article URL; closed' });
    add('DJ-PRESS-008', 'Press article: the source link opens the original article', { ...M, module: 'Media/Press', url: u('/media-press/meaning-life-heartfulness-way'), feature: 'Source', type: 'Navigation', expected: 'Source article answers' });
}

// ---------------------------------------------------------------- 05 Publications - Books
{
    const M = { module: 'Books', url: u('/publications/books'), spec: '05_Books.spec.js' };
    add('DJ-BOOK-001', `Books page lists the 10 books (${BOOKS.map((b) => b[0]).join(', ')}) with their covers`, { ...M, feature: 'Books', type: 'Smoke', priority: 'P1', expected: '10 books, every cover loads' });
    add('DJ-BOOK-002', 'Publications tabs Books / From the Desk of Daaji / Huffington Post / Speaking Tree switch pages', { ...M, feature: 'Tabs', type: 'Navigation', expected: 'Each tab opens its page' });
    add('DJ-BOOK-003', 'Every book\'s "New release" / title / "Know More" opens the book\'s page on the books site in a new tab', { ...M, feature: 'Book page', type: 'Navigation', priority: 'P1',
        newTab: 'awsstaging.heartfulness.org/books/<book>', steps: '1. Click each link\n2. Check URL\n3. Close the tab', expected: 'books/<slug> of the clicked book' });
    add('DJ-BOOK-004', 'Every "Order Now" / "Buy Now" opens the store page (Amazon / HFN Life) in a new tab', { ...M, feature: 'Order', type: 'Navigation', priority: 'P1',
        newTab: 'amazon.in/dp/... | amzn.in/d/... | hfnlife.com/products/...', steps: '1. Click each\n2. Check URL\n3. Close', expected: 'Store page of the book; nothing is bought' });
    add('DJ-BOOK-005', 'Every "Listen now" opens the Audible audiobook page in a new tab', { ...M, feature: 'Listen', type: 'Navigation', newTab: 'audible.in/pd/...', expected: 'Audible page; closed' });
}

// ---------------------------------------------------------------- 07 Contact
{
    const M = { module: 'Contact', url: u('/contact'), spec: '07_Contact.spec.js' };
    add('DJ-CON-001', 'Contact page shows the e-mail, social links, "Drop us a line" form (Your Full Name, Email, Your Message, terms, reCAPTCHA, Send) and the FAQ', { ...M, feature: 'Contact', type: 'Smoke', priority: 'P1', expected: 'All parts shown' });
    add('DJ-CON-002', 'daaji@heartfulness.org is a mailto: link', { ...M, feature: 'E-mail', expected: 'mailto:daaji@heartfulness.org' });
    add('DJ-CON-003', 'Contact social links LinkedIn, Twitter, Instagram, Facebook open Daaji\'s pages in a new tab', { ...M, feature: 'Social', type: 'Navigation', newTab: 'linkedin / x / instagram / facebook kamleshdaaji', expected: 'New tab with the profile; closed' });
    add('DJ-CON-004', 'Send stays disabled while the form is empty', { ...M, feature: 'Form', priority: 'P1', expected: 'Send disabled' });
    add('DJ-CON-005', 'Email: invalid values (abc, abc@x, a b@c.com, abc@.com, @mail.com) show "Please enter a valid email address."; a valid e-mail clears it', { ...M, feature: 'Email', priority: 'P1',
        data: 'abc | abc@x | a b@c.com | abc@.com | @mail.com | test@example.com', expected: 'Message for each invalid value; none for the valid one' });
    add('DJ-CON-006', 'Your Full Name: digits / symbols ("12@@", "Test123") are rejected - the info icon says "Name should be alphabet"', { ...M, feature: 'Name', priority: 'P1', data: '12@@ | Test123 | @@@', expected: 'An error and Send stays disabled' });
    add('DJ-CON-007', 'Send stays disabled when any one mandatory item (name, e-mail, message, terms, reCAPTCHA) is missing', { ...M, feature: 'Mandatory fields', priority: 'P1', expected: 'Send disabled in every case (never sent)' });
    add('DJ-CON-008', 'Terms check-box ticks / unticks; its "terms" and "conditions" links open Terms of Use and Privacy Policy', { ...M, feature: 'Terms', type: 'Navigation', expected: '/terms-of-use; /privacy-policy' });
    add('DJ-CON-009', 'Topic list offers "Getting Started" and "General Questions" and keeps the choice', { ...M, feature: 'Topic', expected: 'Both options selectable' });
    add('DJ-CON-010', 'Google reCAPTCHA "I\'m not a robot" is shown in the form', { ...M, feature: 'reCAPTCHA', expected: 'reCAPTCHA frame visible' });
    add('DJ-CON-011', 'FAQ "Your Questions, Answered": each question opens its answer and closes again', { ...M, feature: 'FAQ', priority: 'P1', expected: 'aria-expanded true with the answer; false again' });
    add('DJ-CON-012', '"Read Daaji’s Articles on" The Speaking Tree / Huffington Post open their listings', { ...M, feature: 'Articles on', type: 'Navigation', expected: 'Listing pages open' });
    add('DJ-CON-M01', 'Contact form is SENT with valid data and the reCAPTCHA solved: success message and e-mail to daaji@heartfulness.org', { ...M, feature: 'Send', type: 'E2E', priority: 'P1', manual: true,
        steps: '1. Fill name, e-mail, message, tick terms\n2. Solve reCAPTCHA\n3. Send', expected: 'Success message; the message reaches the team (confirm with the site owner before sending)' });
}

// ---------------------------------------------------------------- 08 Other pages
{
    const M = { module: 'Other pages', spec: '08_OtherPages.spec.js' };
    add('DJ-HI-001', 'Heartificial Intelligence page shows its heading, the article and the breadcrumb Home', { ...M, url: u('/heartificial-intelligence'), feature: 'Heartificial Intelligence', type: 'Smoke', expected: 'Heading + text; breadcrumb Home works' });
    add('DJ-HI-002', 'Heartificial Intelligence: the heartfulness.org link opens the Masterclass page in a new tab', { ...M, url: u('/heartificial-intelligence'), feature: 'Heartificial Intelligence', type: 'Navigation', newTab: 'heartfulness.org/global/masterclass/', expected: 'URL checked; tab closed' });
    add('DJ-MC-001', 'Masterclass page shows the 3 sessions (Expand Consciousness, Simplify, Connect with your Inner Self), What You’ll Learn, Transform Your Life, Perfect for you if…, FAQs', { ...M, url: u('/masterclass'), feature: 'Masterclass', type: 'Smoke', priority: 'P1', expected: 'All sections shown' });
    add('DJ-MC-002', 'Masterclass "Register" opens the Heartfulness masterclass registration page', { ...M, url: u('/masterclass'), feature: 'Register', type: 'Navigation', priority: 'P1', expected: 'heartfulness.org/in-en/masterclass/ answers' });
    add('DJ-MC-003', 'Masterclass session "Join Now" buttons open the session videos on YouTube', { ...M, url: u('/masterclass'), feature: 'Join Now', type: 'Navigation', priority: 'P1', expected: 'youtube.com / youtu.be watch pages answer' });
    add('DJ-MC-004', 'Masterclass FAQ: each of the 15 questions opens its answer and closes again', { ...M, url: u('/masterclass'), feature: 'FAQ', expected: 'Answer shown / hidden' });
    add('DJ-LIVE-001', 'Live Sessions page loads ("Coming Soon…")', { ...M, url: u('/live-sessions'), feature: 'Live Sessions', expected: 'Page with its heading' });
    add('DJ-PUBAPP-001', 'Public Appearances & Travel Schedule page loads ("Coming Soon…")', { ...M, url: u('/public-appearance-travel-schedule'), feature: 'Public Appearances', expected: 'Page with its heading' });
    add('DJ-GAL-001', 'Gallery page shows its photos and every photo loads', { ...M, url: u('/gallery'), feature: 'Gallery', type: 'Smoke', expected: 'Photos shown, none broken' });
    add('DJ-TERMS-001', 'Terms of Use page shows its sections (1. INTRODUCTION ...)', { ...M, url: u('/terms-of-use'), feature: 'Terms of Use', expected: 'Heading and numbered sections' });
    add('DJ-PRIV-001', 'Privacy and Cookie Policy: each of the 15 sections opens and closes; "Who we give your information to" link jumps to its section', { ...M, url: u('/privacy-policy'), feature: 'Privacy', priority: 'P2', expected: 'Sections expand / collapse; anchor works' });
    add('DJ-404-001', 'An unknown address shows "404 Page Not Found" and "Back to Home" returns to the home page', { ...M, url: u('/no-such-page'), feature: '404', type: 'Negative', priority: 'P1', expected: '404 page; Back to Home -> /' });
}

// ---------------------------------------------------------------- 09 All pages (every sitemap page in the browser)
{
    const M = { module: 'All pages', spec: '09_AllPages.spec.js', type: 'Regression', priority: 'P1' };
    add('DJ-ALL-000', 'sitemap.xml lists the pages of the snapshot; pages added since are opened and checked too', { ...M, url: u('/sitemap.xml'), feature: 'Sitemap', expected: 'Live sitemap read; new pages checked like the others (reported in the notes)' });
    add('DJ-ALL-URL', 'Every sitemap URL opens its page directly (not only by clicking inside the site)', { ...M, url: u('/travel-diaries/raipur-Chhattisgarh-20thto23rdApril-2025'), feature: 'Direct URL',
        steps: '1. Open the URL in a new browser tab', expected: 'The page (not "Page Not Found")' });
    for (const c of PAGE_CHUNKS) {
        add(c.id, `${c.label}: pages ${c.from}-${c.to} of ${c.total} open in the browser - HTTP 200, title, main heading, header + footer, no "Page Not Found", every image loads, breadcrumb links work`, { ...M, url: u(c.paths[0]), feature: c.label,
            steps: '1. Open every page of the group\n2. Check status, title, heading, header, footer, images, breadcrumb', data: c.paths.length + ' pages: ' + c.paths.slice(0, 3).join(', ') + (c.paths.length > 3 ? ', ...' : ''),
            expected: 'Every page renders its content' });
    }
}

// ---------------------------------------------------------------- 10 Links
{
    const M = { module: 'Links', spec: '10_Links.spec.js', type: 'Regression' };
    add('DJ-LNK-001', 'Every internal link found on every sitemap page answers (after redirects) - no link to a missing page', { ...M, feature: 'Internal links', priority: 'P1', expected: 'HTTP 200' });
    add('DJ-LNK-002', 'Every external link found on the site answers (bot-protected social sites excepted)', { ...M, feature: 'External links', expected: 'HTTP < 400' });
    add('DJ-LNK-003', 'Every PDF / audio file linked on the site answers', { ...M, feature: 'Files', expected: 'HTTP 200 with a PDF / audio type' });
    add('DJ-LNK-004', 'Links on the staging site point to staging, not to the production site www.daaji.org', { ...M, feature: 'Environment', expected: 'No link to www.daaji.org' });
}

// ---------------------------------------------------------------- 11 Mobile
{
    const M = { module: 'Mobile', spec: '11_Mobile.spec.js', type: 'Responsive' };
    add('DJ-MOB-001', 'Phone: the menu button opens the menu with About, Wisdom, Publications, Travel Diaries, Media/Press, Heartificial Intelligence, Contact', { ...M, url: u('/about'), feature: 'Menu', priority: 'P1', data: 'iPhone 12 (390 x 664)', expected: 'All entries shown' });
    add('DJ-MOB-002', 'Phone: every menu entry (and Wisdom / Publications sub-entries) opens its page', { ...M, feature: 'Menu', type: 'Navigation', priority: 'P1', expected: 'Each page opens; the menu closes' });
    add('DJ-MOB-003', 'Phone: no main page scrolls sideways', { ...M, feature: 'Layout', expected: 'page width = screen width on every main page' });
    add('DJ-MOB-004', 'Phone: home page "View All" buttons (travels, gallery, news) open their pages', { ...M, url: u('/'), feature: 'Home', type: 'Navigation', expected: '/travel-diaries, /gallery, /media-press' });
    add('DJ-MOB-005', 'Phone: listing cards and pagination work (Articles)', { ...M, url: u('/wisdom/articles'), feature: 'Listing', expected: 'Card opens; Next shows other cards' });
    add('DJ-MOB-006', 'Phone: Books shows the publication types (Books, From the Desk of Daaji, Huffington Post, Speaking Tree) and they open their pages', { ...M, url: u('/publications/books'), feature: 'Publication types', expected: 'The four types are shown; Huffington Post opens its listing' });
    add('DJ-MOB-007', 'Phone: contact form fields and Send are usable', { ...M, url: u('/contact'), feature: 'Contact', expected: 'Fields fillable; e-mail validation shown' });
}

// ---------------------------------------------------------------- 12 SEO & health
{
    const M = { module: 'SEO & health', spec: '12_Seo.spec.js', type: 'Non-functional' };
    add('DJ-SEO-001', 'Every main page has a title and a meta description', { ...M, feature: 'Title', priority: 'P1', expected: 'Non-empty <title> and description' });
    add('DJ-SEO-002', 'Every main page has exactly one H1 heading', { ...M, feature: 'H1', expected: 'One H1' });
    add('DJ-SEO-003', 'Every image on the main pages has an alt text', { ...M, feature: 'Accessibility', expected: 'alt on every image' });
    add('DJ-SEO-004', 'No JavaScript error while the main pages load', { ...M, feature: 'JavaScript', priority: 'P1', expected: 'No page error in the console' });
    add('DJ-SEO-005', 'html lang is set and the pages have a viewport meta tag', { ...M, feature: 'Basics', expected: 'lang="en"; viewport meta' });
    add('DJ-SEO-006', 'Main pages load within 15 s (load event)', { ...M, feature: 'Performance', expected: 'load < 15 s' });
}

// ---------------------------------------------------------------- defects (found 16-Dec-2026)
const defects = [
    { id: D + 'URL-1', severity: 'High', module: 'All pages', url: u('/travel-diaries/raipur-Chhattisgarh-20thto23rdApril-2025'), tc: 'DJ-ALL-URL', category: 'Functional',
        title: 'Two sitemap pages give "Page Not Found" when opened directly: the Raipur travel diary and the article "The Existence and Journey of the Soul in the Human Body"',
        description: 'Inside the site (clicking the card on Home / Travel Diaries / Articles) both pages open. Opened directly - from the sitemap, a shared link, a bookmark, a search result or a page refresh - the server redirects ' +
            '/travel-diaries/raipur-Chhattisgarh-20thto23rdApril-2025 to /travel-diaries/raipur-chhattisgarh-20th-to-23rd-april-2025/ and /wisdom/articles/existence-and-journey-ofsoul-in-human-body to ' +
            '/wisdom/articles/existence-and-journey-of-soul-in-human-body/, and those addresses do not exist: "404 Page Not Found".',
        steps: `1. Open ${u('/travel-diaries/raipur-Chhattisgarh-20thto23rdApril-2025')} in a new tab (or refresh the page after clicking the card)\n2. Same for ${u('/wisdom/articles/existence-and-journey-ofsoul-in-human-body')}`,
        expected: 'The travel diary / the article', actual: '301 to a "corrected" address -> "404 Page Not Found"', fix: 'Remove the redirect rules (or rename the slugs so the redirect targets exist) and keep sitemap URLs = page URLs.' },
    { id: D + 'FORM-1', severity: 'Medium', module: 'Contact', url: u('/contact'), tc: 'DJ-CON-006', category: 'Validation',
        title: 'Contact form "Your Full Name" accepts digits and symbols ("12@@", "Test123") although its info icon says "Name should be alphabet"',
        description: 'No error is shown and the field counts as valid, so a message can be sent with a name made of symbols.',
        steps: `1. Open ${u('/contact')}\n2. Type 12@@ in Your Full Name\n3. Leave the field`, expected: 'An error (e.g. "Name should be alphabet"); Send stays disabled', actual: 'No error; the value is accepted', fix: 'Apply the letters-only rule (as the tooltip says) on the client and on the server.' },
    { id: D + 'VID-1', severity: 'High', module: 'Wisdom', url: u('/wisdom/videos/a-true-guru'), tc: 'DJ-WIS-004', category: 'Functional',
        title: 'Video pages show only a still picture - no video player (12 of 17 video pages, e.g. "A True Guru", "What is Meditation")',
        description: 'On /wisdom/videos/<video> the visitor sees the title and a large picture, but there is no YouTube player and clicking the picture does nothing, so the video cannot be watched on its own page. ' +
            '5 video pages work (Every Moment is a Choice, Aspire to Inspire, Wisdom Bridge conversation, Spiritual Anatomy, Interview by Dr. Varun Soni). The pop-up player on the Videos listing works for all videos.',
        steps: `1. Open ${u('/wisdom/videos/a-true-guru')}\n2. Click the picture\n3. Compare with ${u('/wisdom/videos/every-moment-is-a-choice')}`,
        expected: 'The YouTube player of the video', actual: 'A still picture only; nothing plays', fix: 'Set the YouTube video id / embed of the 12 video entries in the CMS (the listing pop-up already has them).' },
    { id: D + 'CONT-1', severity: 'Medium', module: 'Publications', url: u('/publications/from-the-desk-of-daaji/makes-us-human'), tc: 'DJ-ALL-PUB-01 DJ-ALL-OLD-02 DJ-ALL-OLD-03', category: 'Content',
        title: '4 pages show only their title - no text, no video: "What makes us human?" (From the Desk of Daaji), "Attitude Full of Love", "Meditation- Thinking to Feeling", "A True Guru" (older sections)',
        description: '/publications/from-the-desk-of-daaji/makes-us-human: breadcrumb, title and picture, the article body is missing. /character-lifestyle/attitude-full-of-love: title only. ' +
            '/meditation/meditation-thinking-to-feeling and /sahaj-marg/a-true-guru: older-section copies of video pages - title (and a quote) only, no video. Other articles show their full text.',
        steps: `1. Open ${u('/publications/from-the-desk-of-daaji')}\n2. Click "What makes us human?"`, expected: 'The article text', actual: 'Title and picture only', fix: 'Add / publish the article body of this entry in the CMS (or unpublish it until the text is ready).' },
    { id: D + 'POD-1', severity: 'Low', module: 'Wisdom', url: u('/wisdom/podcasts'), tc: 'DJ-PODCASTS-003', category: 'Functional',
        title: 'Podcasts listing: clicking a podcast\'s picture does nothing (a "headphones" layer over the picture catches the click)',
        description: 'On every podcast card the dark headphones overlay lies on top of the picture link, so the click never reaches the link. The title and "Listen Now" open the podcast. On the other listings (Articles, Travel Diaries, ...) the picture opens the page.',
        steps: `1. Open ${u('/wisdom/podcasts')}\n2. Click the picture of a podcast card`, expected: 'The podcast page opens (as with the title)', actual: 'Nothing happens', fix: 'Put the overlay inside the link or give it pointer-events: none.' },
    { id: D + 'PRIV-1', severity: 'Low', module: 'Other pages', url: u('/privacy-policy'), tc: 'DJ-PRIV-001', category: 'Functional',
        title: 'Privacy and Cookie Policy: the in-text link "Who we give your information to" (#who-we-share) jumps nowhere',
        description: 'The link only adds #who-we-share to the address; no part of the page has that id (also with every section opened), so the visitor is not taken to the section "Who we give your information to".',
        steps: `1. Open ${u('/privacy-policy')}\n2. Click "Who we give your information to" in the introduction`, expected: 'The page scrolls to (and opens) the section "Who we give your information to"', actual: 'Nothing visible happens (URL gets #who-we-share)', fix: 'Give that section id="who-we-share" (and open it when the hash is in the URL).' },
    { id: D + 'A11Y-1', severity: 'Low', module: 'About', url: u('/about'), tc: 'DJ-SEO-003', category: 'Accessibility',
        title: 'About page: 23 images have no alt text (Published Works book covers, gallery / icon images)',
        description: 'Screen readers cannot describe the book covers and icons, and search engines get no text for them. The other main pages give every image an alt text.',
        steps: `1. Open ${u('/about')}\n2. Inspect the book covers of Published Works`, expected: 'alt="<book title>" (empty alt="" for decorative icons)', actual: 'No alt attribute', fix: 'Add alt texts in the About page components / CMS images.' },
    { id: D + 'PERF-1', severity: 'Medium', module: 'SEO & health', url: u('/wisdom/messages'), tc: 'DJ-SEO-006', category: 'Performance',
        title: 'Home, Travel Diaries, Messages (and Gallery) take 20-60 s to finish loading: the cards use full-size photos of 2-7.6 MB each',
        description: 'Measured 17-Dec-2026 (load event): Home 23-46 s (12.7 MB), Travel Diaries 25-53 s (7.6 MB), Messages 34-61 s (19.4 MB), Gallery 9-21 s. Largest files: 20250613_AJY_2475_*.webp 7.6 MB, 20260303_ADV_3653_*.webp 5.0 MB, ' +
            '20250611_AJY_2376_*.webp 2.2 MB, 20250421_ADV_0100_*.webp 2.0 MB - shown as small card pictures. Other pages load in 1-13 s. On a mobile connection these pages are very slow and use a lot of data.',
        steps: `1. Open ${u('/wisdom/messages')} with the browser's Network tab open\n2. Wait for the page to finish loading`, expected: 'Page loaded within a few seconds; card pictures resized (e.g. under 300 KB)', actual: '34-61 s, 19.4 MB', fix: 'Serve resized / responsive images for the cards (Next.js <Image> sizes, CMS thumbnail formats) and lazy-load pictures below the fold.' },
    { id: D + 'LNK-1', severity: 'Low', module: 'Publications / Media-Press', url: u('/media-press/svu-bestows-honorary-doctorate-daaji'), tc: 'DJ-PRESS-008 DJ-SPEAKINGTREE-008 DJ-LNK-002 DJ-LNK-003', category: 'Content',
        title: 'Outdated links in article content: 6 links lead to pages that no longer exist (404 / site gone), 1 linked Hindi PDF is missing, 2 Speaking Tree "Continue Reading.." links open the general Speaking Tree page instead of the article',
        description: 'Press: /media-press/svu-bestows-honorary-doctorate-daaji -> http://www.srcm.org/centres/ (404); /media-press/national-meditation-conference-offers-heartfulness-practice -> chicagotribune.com article (404). ' +
            'Speaking Tree: /publications/speaking-tree/guided-heartfulness-relaxation and /listen-to-the-heart -> speakingtree.in/blog/... now redirects to timesofindia.indiatimes.com/speaking-tree (section home), the article is not shown. ' +
            'Articles: /wisdom/podcasts/spirit-matters-podcast -> speakingfreelywithdennis.com/about-dennis/ (404); /spirituality-articles/can-every-meditation-become-act-surrender -> mozaic.theassemblage.com (site gone); ' +
            '/character-lifestyle/rx-meditation-minimum-1x-per-day -> www.heartfulness.org/masterclass (404) and thriveglobal.com/stories/35079-... (404); /wisdom/articles/the-bond-of-protection -> daaji.org/wp-content/.../daaji-bond-of-protection-hindi.pdf (404).',
        steps: `1. Open ${u('/media-press/svu-bestows-honorary-doctorate-daaji')} and click the source link\n2. Open ${u('/publications/speaking-tree/listen-to-the-heart')} and click "Continue Reading.."`,
        expected: 'The original article', actual: '404 / the general Speaking Tree page', fix: 'Update the links to the current article addresses (or remove them / point to an archived copy).' },
    { id: D + 'NAV-1', severity: 'Low', module: 'Header & footer', url: u('/about'), tc: 'DJ-FTR-010 DJ-LNK-004', category: 'Navigation',
        title: 'Footer "Heartificial Intelligence" opens the PRODUCTION site (https://www.daaji.org/heartificial-intelligence) in a new tab instead of the page of this site',
        description: 'The header link opens /heartificial-intelligence of the same site in the same tab; the footer link of the same name leaves staging for production. Other content links also point to www.daaji.org (see DJ-LNK-004).',
        steps: `1. Open ${u('/about')}\n2. Click Heartificial Intelligence in the footer`, expected: '/heartificial-intelligence of this site, same tab', actual: 'New tab https://www.daaji.org/heartificial-intelligence', fix: 'Use the relative link /heartificial-intelligence (as in the header).' },
    { id: D + 'SEO-1', severity: 'Medium', module: 'SEO & health', url: u('/masterclass'), tc: 'DJ-SEO-001', category: 'SEO',
        title: 'Masterclass page has an empty <title> (browser tab shows only the address; search engines get no title)', description: 'All other pages have a title.',
        steps: `1. Open ${u('/masterclass')}\n2. Look at the browser tab`, expected: 'A title such as "Free 3-Day Heartfulness Masterclass | Daaji"', actual: 'Empty title', fix: 'Set the page title / SEO fields of the Masterclass page.' },
    { id: D + 'SEO-2', severity: 'Low', module: 'SEO & health', url: u('/'), tc: 'DJ-SEO-002', category: 'SEO',
        title: `Pages without an H1 heading: ${NO_H1.join(', ')} (Videos has two H1)`, description: 'Search engines and screen readers use the H1 as the main heading of the page.',
        steps: '1. Open the page\n2. Inspect the headings', expected: 'Exactly one H1 per page', actual: 'No H1 (home, about, masterclass, terms, privacy, gallery); two on /wisdom/videos', fix: 'Make the main heading of each page an H1 (only one).' },
    { id: D + 'JS-1', severity: 'Low', module: 'SEO & health', url: u('/'), tc: 'DJ-SEO-004', category: 'Technical',
        title: 'Every page logs "Minified React error #418" (hydration mismatch between the server HTML and the browser)', description: 'The page re-renders on the client; it can cause flicker and slower first display.',
        steps: '1. Open any page with the browser console open', expected: 'No error', actual: 'Uncaught Error: Minified React error #418 (HTML)', fix: 'Find the component rendering different HTML on the server and client (dates / random values / window checks).' },
];

// ---------------------------------------------------------------- observations (for the teams to confirm)
const observations = [
    { id: 'OBS-DJ-1', type: 'Content', module: 'Wisdom', url: u('/wisdom/messages'), title: 'Test content is published on staging: messages "Test demo for blogs", "Daaji Message testing"; Huffington Post "Test demo for blogs"', tc: 'DJ-MESSAGES-001', owner: 'Content team' },
    { id: 'OBS-DJ-2', type: 'Content', module: 'Other pages', url: u('/live-sessions'), title: 'Live Sessions and Public Appearances & Travel Schedule only show "Coming Soon…" although Home "View Schedule" points to the schedule', tc: 'DJ-LIVE-001 DJ-PUBAPP-001', owner: 'Content team' },
    { id: 'OBS-DJ-3', type: 'SEO', module: 'All pages', url: u('/heartfulness/i-am-ready'), title: 'The same articles exist at two addresses (e.g. /heartfulness/... and /wisdom/articles/..., /sahaj-marg/... and /publications/...) with the same title - duplicate content; old-section pages (/heartfulness, /meditation, /yoga, ...) also have no breadcrumb', tc: 'DJ-ALL-000', owner: 'Web team' },
    { id: 'OBS-DJ-4', type: 'Navigation', module: 'Other pages', url: u('/wisdom'), title: '/wisdom and /publications (the parents of the Wisdom / Publications pages) give "Page Not Found"', tc: 'DJ-404-001', owner: 'Web team' },
    { id: 'OBS-DJ-5', type: 'Usability', module: 'Contact', url: u('/contact'), title: 'Clearing a mandatory field shows no "required" message - only Send stays disabled, so the visitor is not told what is missing', tc: 'DJ-CON-007', owner: 'Web team' },
    { id: 'OBS-DJ-6', type: 'Navigation', module: 'Other pages', url: u('/masterclass'), title: 'Masterclass "Register" and "Join Now" leave the site in the same tab (heartfulness.org / YouTube); one Join Now link is http:// (not https)', tc: 'DJ-MC-002 DJ-MC-003', owner: 'Web team' },
    { id: 'OBS-DJ-7', type: 'Content', module: 'Links', url: u('/yoga/yama-the-five-vows-of-the-seeker'), title: 'Old articles link to http:// addresses and to old sites (huffingtonpost.in, speakingtree.in, sahajmarg.org, daaji.org/wp-content) - see the link report of DJ-LNK-002', tc: 'DJ-LNK-002', owner: 'Content team' },
    { id: 'OBS-DJ-8', type: 'Content', module: 'Wisdom', url: u('/wisdom/messages/surrender'), title: 'Message "Surrender" downloads "April_Bhandara_Message2024_<language>.pdf" - please confirm the PDF belongs to this message', tc: 'DJ-WIS-009', owner: 'Content team' },
    { id: 'OBS-DJ-9', type: 'Environment', module: 'SEO & health', url: u('/robots.txt'), title: 'Staging robots.txt is "Disallow: /" (correct for staging - make sure production does not copy it)', tc: 'DJ-SEO-001', owner: 'Web team' },
    { id: 'OBS-DJ-11', type: 'Content', module: 'Home page', url: u('/'), title: 'Home has a hidden "Global Meditation Summit" block (class "hidden") whose three "Read More" links are "#" - if the block is switched on as it is, the links lead nowhere', tc: 'DJ-HOME-012', owner: 'Content team' },
    { id: 'OBS-DJ-12', type: 'Content', module: 'Publications', url: u('/publications/books'), title: 'Book links mix the staging books site (awsstaging.heartfulness.org/books/...) and production (heartfulness.org/books/...), also on About "Published Works"; "Spiritual Anatomy" points to heartfulness.org/spiritual-anatomy which redirects to /books/spiritual-anatomy', tc: 'DJ-BOOK-003 DJ-ABT-002', owner: 'Web team' },
    { id: 'OBS-DJ-13', type: 'Content', module: 'Other pages', url: u('/privacy-policy'), title: 'Privacy and Cookie Policy shows an unrelated subtitle under its title: "The story of a teacher who lives where modern life meets timeless truth."', tc: 'DJ-PRIV-001 DJ-ALL-MAIN-01', owner: 'Content team' },
    { id: 'OBS-DJ-14', type: 'Accessibility', module: 'Listings', url: u('/wisdom/articles'), title: 'On phones the pagination arrows (Previous / Next) are icons without a text or aria-label - screen readers announce an unnamed "button"', tc: 'DJ-MOB-005', owner: 'Web team' },
    { id: 'OBS-DJ-10', type: 'Accessibility', module: 'SEO & health', url: u('/'), title: 'Pages have no <main> landmark; the Contact "More information" icon only shows its hint on mouse hover', tc: 'DJ-SEO-003', owner: 'Web team' },
];

const fieldValidations = [
    ['Contact', 'Your Full Name', 'Yes', 'Letters and spaces ("Name should be alphabet")', '(empty), 12@@, Test123, @@@', 'Error; Send disabled (digits/symbols accepted today - DEF-DJ-FORM-1)', 'DJ-CON-006 / 007'],
    ['Contact', 'Email', 'Yes', 'Valid e-mail', '(empty), abc, abc@x, a b@c.com, abc@.com, @mail.com', 'Please enter a valid email address.', 'DJ-CON-005 / 007'],
    ['Contact', 'Your Message', 'Yes', 'Text', '(empty)', 'Send disabled', 'DJ-CON-007'],
    ['Contact', 'I agree to the terms and conditions', 'Yes', 'Ticked', '(unticked)', 'Send disabled', 'DJ-CON-007 / 008'],
    ['Contact', 'Topic', 'No', 'Getting Started / General Questions', '-', 'Choice kept', 'DJ-CON-009'],
    ['Contact', 'reCAPTCHA', 'Yes', 'Solved', '(not solved)', 'Send disabled', 'DJ-CON-007 / 010 / M01'],
    ['Listings', 'Year', 'No', 'All / each year offered', '-', 'Only that year\'s items', 'DJ-<LISTING>-006'],
    ['Listings', 'Sort', 'No', 'Latest / Old', '-', 'Order by date', 'DJ-<LISTING>-007'],
    ['Message', 'Language', 'No', MESSAGE_LANGUAGES.join(' / '), '-', 'Message / PDF in that language', 'DJ-WIS-009 / 010'],
];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { KNOWN_SLOW: ['/', '/travel-diaries', '/wisdom/messages', '/gallery'], KNOWN_NO_ALT: ['/about'], KNOWN_OUTDATED_LINKS, KNOWN_EMPTY_PAGES, app, cases, defects, observations, fieldValidations, BASE, u, SITEMAP, PAGE_CHUNKS, NAV, MENUS, FOOTER, FOOTER_NEW_TAB, SOCIAL, PAGES, LISTINGS, BOOKS, MESSAGE_LANGUAGES, KNOWN_BROKEN_URLS, NO_H1, add, T, KD };
