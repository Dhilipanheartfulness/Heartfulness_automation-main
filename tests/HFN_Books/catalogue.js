// HFN Books (https://awsstaging.heartfulness.org/books) - ONE catalogue for the automation suite AND the QA workbooks.
//   * the specs take every scenario title (T(id)) and every known-defect text (KD(id)) from here
//   * scripts/Heartfulness.org/build_app_reports.py builds Test Scenarios / Manual Test Cases / Issue Log from it
// Verified against the live staging site on 04-Dec-2026.

const BASE = (process.env.HFN_BOOKS_URL || 'https://awsstaging.heartfulness.org/books').replace(/\/$/, '');
const SITE = BASE.replace(/\/books$/, '');

// Books that have their own page on the Books app (slug -> page). The home page list is compared with this, so a newly
// published / removed book fails HFN-BK-HOME-004 until it is added here.
const BOOKS = [
    { code: 'DH', slug: 'dharma', name: 'Dharma', h1: /^Dharma$/, buy: /amazon\.in|amzn\.in/, sample: /Dharma_Sample_Chapter.*\.pdf/i, sampleLabel: /Download sample chapter|Explore a free chapter/i },
    { code: 'AM', slug: 'ashtavakra-mahagita', name: 'Ashtavakra Mahagita', h1: /^Ashtavakra Mahagita$/, buy: /hfnlife\.com/, sample: /Ashtavakra_Mahagita_Sample_Chapter.*\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'HJ', slug: 'the-heart-of-jainism', name: 'The Heart of Jainism', h1: /^The Heart of Jainism$/, buy: /amazon\.in|amzn\.in/, sample: /Heart_of_Jainism_Sample_Chapter.*\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'HW2', slug: 'the-heartfulness-way-book', name: 'The Heartfulness Way, Book 2', h1: /^The Heartfulness Way, Book 2$/, buy: /amazon\.in|amzn\.in/, sample: /The_Heartfulness_Way_2.*\.pdf/i, sampleLabel: /Excerpt from Book/i },
    { code: 'HT', slug: 'holy-tirthankar', name: 'Holy Tirthankars', h1: /Wisdom of the\s+Jain Tirthankars/i, buy: /amazon\.in|amzn\.in/, sample: /HT-book-sample\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'POP', slug: 'the-power-of-paradox', name: 'The Power of Paradox', h1: /^THE POWER OF\s*PARADOX$/i, buy: /amazon\.in|amzn\.in/, sample: /power_of_paradox.*\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'DD', slug: 'designing-destiny', name: 'Designing Destiny', h1: /^Designing Destiny$/, buy: /amazon\.in|amzn\.in/, sample: /designing_destiny.*\.pdf/i, sampleLabel: /Read a Sample/i },
];
const PAGES = [{ code: 'HOME', slug: '', name: 'Books home' }, ...BOOKS];
const pageUrl = (slug) => (slug ? `${BASE}/${slug}` : BASE);

const app = {
    code: 'books',
    name: 'HFN Books (Heartfulness Books)',
    prefix: 'HFN_Books',
    docsDir: 'HFN_Books',
    base: BASE,
    env: 'Staging',
    pre: 'Browser open; staging site reachable; logged-out user',
    scope: 'Books home, every book page (7), header menus, footer, retailer / sample-chapter links, link health, SEO meta, mobile layout. ' +
        'Out of scope: purchases on Amazon / Flipkart / HFN Life / Audible (only the link and its response are checked). ' +
        'The Books app has NO Sign In (the old Books_HomeScreen.spec.js sign-in script was replaced by this suite on 04-Dec-2026).',
    run: 'npx playwright test tests/HFN_Books --project=chromium --workers=2 --retries=1 --reporter=list,json  (JSON: set PLAYWRIGHT_JSON_OUTPUT_NAME=data/HFN_Books/results.json)  -  or: npm run test:hfn-books',
    report: 'npm run report:hfn-books',
};

const cases = {};
/** Register a scenario. o: { module, feature, url, steps, data, expected, type, priority, newTab, spec } */
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || BASE, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '' };
}

// ---------- 01 Header ----------
const HS = '01_Header.spec.js';
add('HFN-BK-HDR-001', 'Header shows the Heartfulness logo, About, Explore, Insights, Events, Donate and the IND region button', { module: 'Header', feature: 'Header layout', spec: HS, type: 'UI', priority: 'P1',
    steps: '1. Open the Books home page\n2. Inspect the header', expected: 'Logo, About, Explore, Insights, Events, Donate and IND are visible' });
add('HFN-BK-HDR-002', 'Logo opens the Heartfulness home page (same tab)', { module: 'Header', feature: 'Logo', spec: HS, type: 'Navigation', priority: 'P1',
    steps: '1. Open the Books home page\n2. Click the Heartfulness logo', expected: `User lands on ${SITE} (same tab)` });
add('HFN-BK-HDR-003', 'About menu (hover) lists "Who we are" and "Connect with us"', { module: 'Header', feature: 'About menu', spec: HS,
    steps: '1. Hover About', expected: 'Dropdown shows "Who we are" and "Connect with us"' });
const MENU = [
    ['HFN-BK-HDR-004', 'About', 'Who we are', '/in-en/about-heartfulness'],
    ['HFN-BK-HDR-005', 'About', 'Connect with us', '/in-en/connect-with-us'],
    ['HFN-BK-HDR-007', 'Explore', 'Individual Practice', '/in-en/heartfulness-practices'],
    ['HFN-BK-HDR-008', 'Explore', 'Personal Trainer', '/in-en/meditate-online'],
    ['HFN-BK-HDR-009', 'Explore', 'Group Sessions', '/in-en/heartspots'],
    ['HFN-BK-HDR-010', 'Explore', 'Heartfulness Initiatives', '/in-en/heartfulness-initiatives'],
];
for (const [id, menu, item, path] of MENU) {
    add(id, `${menu} > ${item} opens ${path} (same tab)`, { module: 'Header', feature: `${menu} menu`, spec: HS, type: 'Navigation', priority: 'P1',
        steps: `1. Open the Books home page\n2. Hover ${menu}\n3. Click "${item}"`, expected: `User lands on ${SITE}${path}` });
}
add('HFN-BK-HDR-006', 'Explore menu (hover) lists Individual Practice, Personal Trainer, Group Sessions and Heartfulness Initiatives', { module: 'Header', feature: 'Explore menu', spec: HS,
    steps: '1. Hover Explore', expected: 'Dropdown shows the four Explore items' });
const INSIGHTS = [
    ['HFN-BK-HDR-011', 'Heartfulness Research', 'awsstaging.heartfulness.org/research'],
    ['HFN-BK-HDR-012', 'Heartfulness Magazine', 'heartfulness.org/magazine (or heartfulnessmagazine.com)'],
    ['HFN-BK-HDR-013', "Daaji's Messages", 'daaji.org (Daaji messages)'],
];
for (const [id, item, url] of INSIGHTS) {
    add(id, `Insights > ${item} opens in a new tab`, { module: 'Header', feature: 'Insights menu', spec: HS, type: 'Navigation', newTab: url,
        steps: `1. Hover Insights\n2. Click "${item}"\n3. Check the new tab URL, close it`, expected: `New tab opens ${url}; the Books page stays open` });
}
add('HFN-BK-HDR-014', 'Events opens the in-en Events page (same tab)', { module: 'Header', feature: 'Events', spec: HS, type: 'Navigation',
    steps: '1. Click Events', expected: `User lands on ${SITE}/in-en/events` });
add('HFN-BK-HDR-015', 'Donate opens the contributions portal in a new tab', { module: 'Header', feature: 'Donate', spec: HS, type: 'Navigation', priority: 'P1', newTab: 'contributions.heartfulness.org/in-en',
    steps: '1. Click Donate\n2. Check the new tab URL, close it', expected: 'New tab opens contributions.heartfulness.org/in-en' });
add('HFN-BK-HDR-016', 'The same header (logo + About / Explore / Insights / Events / Donate) is shown on every book page', { module: 'Header', feature: 'Header on book pages', spec: HS, type: 'UI',
    steps: '1. Open each book page\n2. Inspect the header', expected: 'Header items visible on all 7 book pages' });

// ---------- 02 Books home ----------
const HM = '02_BooksHome.spec.js';
add('HFN-BK-HOME-001', 'Books home loads: tab title "Heartfulness Books", H1 "Heartfulness Books", HTTP 200', { module: 'Books Home', feature: 'Page load', spec: HM, type: 'Smoke', priority: 'P1',
    steps: `1. Open ${BASE}`, expected: 'Page responds 200; title and H1 are "Heartfulness Books"' });
add('HFN-BK-HOME-002', 'New-release hero shows the newest book with "New release" badge, Order Now (new tab) and Know More', { module: 'Books Home', feature: 'New release hero', spec: HM, priority: 'P1',
    steps: '1. Open the Books home page\n2. Inspect the first (new release) book', expected: 'Badge, title, Order Now (target _blank, retailer URL) and Know More (book page) are shown' });
add('HFN-BK-HOME-003', '"About the Author" section shows Kamlesh D. Patel', { module: 'Books Home', feature: 'About the Author', spec: HM, type: 'UI',
    steps: '1. Scroll to "About the Author"', expected: 'Heading "About the Author" and "Kamlesh D. Patel" are shown' });
add('HFN-BK-HOME-004', '"Popular Books of Daaji" lists every published book', { module: 'Books Home', feature: 'Book list', spec: HM, priority: 'P1',
    data: BOOKS.map((b) => b.name).join(', ') + ', Spiritual Anatomy, Wisdom Bridge, The Heartfulness Way',
    steps: '1. Scroll to "Popular Books of Daaji"\n2. Read the book titles', expected: 'Every book of the catalogue is listed with a title' });
add('HFN-BK-HOME-005', 'Every book card\'s "Know More" opens that book\'s page (Books-app books: same tab; other books: new tab)', { module: 'Books Home', feature: 'Know More', spec: HM, type: 'Navigation', priority: 'P1',
    steps: '1. For every book card click "Know More"\n2. Check the page that opens\n3. Go back', expected: 'Books-app books open /books/<slug> with the book H1; external books open their page in a new tab' });
add('HFN-BK-HOME-006', 'Every "Order Now" / "Buy Now" on the home page opens the retailer in a new tab and the retailer page responds', { module: 'Books Home', feature: 'Order / Buy Now', spec: HM, priority: 'P1', newTab: 'amazon.in / amzn.in / hfnlife.com',
    steps: '1. For every book card check Order/Buy Now\n2. Click the first one, check the new tab, close it', expected: 'target=_blank, retailer URL, HTTP < 400' });
add('HFN-BK-HOME-007', 'Every "Listen Now" opens the Audible audiobook in a new tab and responds', { module: 'Books Home', feature: 'Listen Now', spec: HM, newTab: 'audible.in',
    steps: '1. For every "Listen Now" check target and URL\n2. Click one, check the new tab, close it', expected: 'target=_blank, audible.in URL, HTTP 200' });
add('HFN-BK-HOME-008', '"Preview" on the new-release card opens a preview of the book', { module: 'Books Home', feature: 'Preview', spec: HM,
    steps: '1. Click "Preview" on the first book card', expected: 'A book preview opens (dialog, PDF or new tab)' });
add('HFN-BK-HOME-009', 'All images on the home page load (no broken image)', { module: 'Books Home', feature: 'Images', spec: HM, type: 'UI',
    steps: '1. Scroll the whole page\n2. Check every <img>', expected: 'Every image has loaded (naturalWidth > 0)' });
add('HFN-BK-HOME-010', 'Home page loads without JavaScript errors or 5xx responses', { module: 'Books Home', feature: 'Console', spec: HM, type: 'Non-functional',
    steps: '1. Open the Books home page and scroll', expected: 'No page errors, no 5xx from heartfulness.org' });

// ---------- 03 Book pages ----------
const BP = '03_BookPages.spec.js';
for (const b of BOOKS) {
    const url = pageUrl(b.slug);
    const m = { module: `Book - ${b.name}`, url, spec: BP };
    add(`HFN-BK-${b.code}-001`, `${b.name} page loads with its title as H1 and in the browser tab`, { ...m, feature: 'Page load', type: 'Smoke', priority: 'P1',
        steps: `1. Open ${url}`, expected: `HTTP 200; H1 matches ${b.h1}; tab title is not empty` });
    add(`HFN-BK-${b.code}-002`, `${b.name}: the main Order / Buy Now button opens the retailer in a new tab`, { ...m, feature: 'Buy CTA', priority: 'P1', newTab: String(b.buy).replace(/[\\/]/g, ''),
        steps: '1. Click the first Order Now / Buy Now\n2. Check the new tab URL, close it', expected: 'New tab opens the retailer product page' });
    add(`HFN-BK-${b.code}-003`, `${b.name}: the sample chapter opens in a new tab and is a PDF`, { ...m, feature: 'Sample chapter', priority: 'P1', newTab: 'sample chapter PDF',
        steps: `1. Click "${String(b.sampleLabel).replace(/^\/|\/i?$/g, '')}"\n2. Check the new tab, close it\n3. Download the file over HTTP`, expected: 'New tab opens the PDF; file responds 200 and starts with %PDF' });
    add(`HFN-BK-${b.code}-004`, `${b.name}: About the Author shows Kamlesh D. Patel with Facebook / X / LinkedIn / Instagram links (new tab)`, { ...m, feature: 'About the Author',
        steps: '1. Scroll to the author section\n2. Check the social icons', expected: 'Links go to kamleshdaaji on facebook.com, x.com, linkedin.com and instagram.com, target _blank' });
    add(`HFN-BK-${b.code}-005`, `${b.name}: every retailer link (Amazon / Flipkart / HFN Life / Audible / Penguin) opens in a new tab and responds`, { ...m, feature: 'Retail partners',
        steps: '1. Collect every retailer link on the page\n2. Check target and HTTP status', expected: 'target=_blank, HTTP < 400' });
    add(`HFN-BK-${b.code}-006`, `${b.name}: carousel Next / Previous / dots move between slides`, { ...m, feature: 'Carousel', type: 'UI',
        steps: '1. Click "Go to slide 2"\n2. Click "Next slide"\n3. Click "Previous slide"', expected: 'The active slide changes with each click' });
    add(`HFN-BK-${b.code}-007`, `${b.name}: "Continue your journey with Daaji" lists other books (not this one), each with a working link`, { ...m, feature: 'Continue your journey',
        steps: '1. Scroll to "Continue your journey with Daaji"\n2. Read the book cards and their links', expected: 'At least 3 other books; the current book is not listed; links are not empty' });
    add(`HFN-BK-${b.code}-008`, `${b.name}: all images on the page load (no broken image)`, { ...m, feature: 'Images', type: 'UI',
        steps: '1. Scroll the whole page\n2. Check every <img>', expected: 'Every image has loaded' });
}
add('HFN-BK-DH-009', 'Dharma: "A companion workbook" lists Chapter reflections, journaling questions, practical exercises and the sādhanā tracker', { module: 'Book - Dharma', url: pageUrl('dharma'), spec: BP, feature: 'Companion workbook',
    steps: '1. Scroll to "A companion workbook"', expected: 'The four workbook items are shown' });
add('HFN-BK-AM-009', 'Ashtavakra Mahagita: "What the five prescriptions awaken" shows Kshama, Arjava, Daya, Santosha and Satya', { module: 'Book - Ashtavakra Mahagita', url: pageUrl('ashtavakra-mahagita'), spec: BP, feature: 'Five prescriptions',
    steps: '1. Scroll to "What the five prescriptions awaken"', expected: 'All five prescriptions are shown' });
add('HFN-BK-HW2-009', 'The Heartfulness Way Book 2: "Explore More" opens The Heartfulness Way (Book 1) page in a new tab', { module: 'Book - The Heartfulness Way, Book 2', url: pageUrl('the-heartfulness-way-book'), spec: BP, feature: 'Book 1', newTab: 'heartfulness.org/global/the-heartfulness-way',
    steps: '1. Click "Explore More"\n2. Check the new tab, close it', expected: 'New tab opens heartfulness.org/global/the-heartfulness-way' });
add('HFN-BK-HW2-010', 'The Heartfulness Way Book 2: authors Kamlesh D. Patel and Elizabeth Denley are shown with their quotes', { module: 'Book - The Heartfulness Way, Book 2', url: pageUrl('the-heartfulness-way-book'), spec: BP, feature: 'Authors', type: 'UI',
    steps: '1. Scroll to the authors', expected: '"Kamlesh D. Patel", "Elizabeth Denley", "Daaji’s Quote" and "Elizabeth’s Quote" are shown' });
add('HFN-BK-HT-009', 'Holy Tirthankars: every "Read Full Feedback" opens the leaders\' messages PDF in a new tab', { module: 'Book - Holy Tirthankars', url: pageUrl('holy-tirthankar'), spec: BP, feature: 'Leaders\' messages', newTab: 'all_three_messages PDF',
    steps: '1. Check each "Read Full Feedback" link\n2. Download the PDF', expected: 'target=_blank; PDF responds 200' });
add('HFN-BK-HT-010', 'Holy Tirthankars: "[Read more]" expands the co-author biography', { module: 'Book - Holy Tirthankars', url: pageUrl('holy-tirthankar'), spec: BP, feature: 'Author bio',
    steps: '1. Click "[Read more]"', expected: 'More biography text is shown' });
add('HFN-BK-HT-011', 'Holy Tirthankars: the co-author\'s books (Aalaya Virutchangal, Final Saral Book, Elephant Book Tamil Saba) link to real pages', { module: 'Book - Holy Tirthankars', url: pageUrl('holy-tirthankar'), spec: BP, feature: 'Co-author books',
    steps: '1. Check the link of each co-author book button', expected: 'Every button links to a real book page (no "#")' });
add('HFN-BK-DD-009', 'Designing Destiny: "Available Across 8 Languages" - every language has a real Amazon and HFN Life link', { module: 'Book - Designing Destiny', url: pageUrl('designing-destiny'), spec: BP, feature: '8 languages',
    steps: '1. Scroll to "Available Across 8 Languages"\n2. Check every Amazon / Hfnlife link', expected: '16 links, each to an amazon.in / hfnlife.com product page (no "/" placeholder)' });
add('HFN-BK-DD-010', 'Designing Destiny: "Explore more" opens the Designing Destiny PDF in a new tab', { module: 'Book - Designing Destiny', url: pageUrl('designing-destiny'), spec: BP, feature: 'Explore more', newTab: 'designing_destiny PDF',
    steps: '1. Check "Explore more"\n2. Download the file', expected: 'target=_blank; PDF responds 200' });

// ---------- 04 Footer ----------
const FS = '04_Footer.spec.js';
add('HFN-BK-FTR-001', 'Footer shows Social, Useful Links, Insights and Subscriptions', { module: 'Footer', feature: 'Footer layout', spec: FS, type: 'UI', priority: 'P1',
    steps: '1. Scroll to the footer', expected: 'The four footer headings are shown' });
add('HFN-BK-FTR-002', 'Footer social links (LinkedIn, Facebook, Twitter, Instagram, WhatsApp) point to the Heartfulness accounts and open in a new tab', { module: 'Footer', feature: 'Social', spec: FS, newTab: 'linkedin / facebook / twitter / instagram / whatsapp',
    steps: '1. Check every social icon link', expected: 'Correct account URL, target _blank' });
add('HFN-BK-FTR-003', 'Footer app badges open the Heartfulness app link in a new tab', { module: 'Footer', feature: 'App badges', spec: FS, newTab: 'heartfulness.app.link/appwebsite',
    steps: '1. Click the app badge\n2. Check the new tab, close it', expected: 'New tab opens heartfulness.app.link/appwebsite' });
add('HFN-BK-FTR-004', 'Useful Links: Daaji and Kanha open in a new tab; Trainers and Daily Thought open the staging pages', { module: 'Footer', feature: 'Useful Links', spec: FS, type: 'Navigation',
    steps: '1. Check Daaji, Kanha, Trainers, Daily Thought, Donate', expected: 'Correct URLs and targets; every page responds' });
add('HFN-BK-FTR-005', 'Insights: Heartfulness Research, Magazine, Celebrations and the International Day of Yoga link open in a new tab and respond', { module: 'Footer', feature: 'Insights', spec: FS, type: 'Navigation',
    steps: '1. Check each Insights link', expected: 'target _blank, HTTP < 400' });
add('HFN-BK-FTR-006', 'Footer "Heartfulness Celebrations" points to the current celebrations page (not an old month)', { module: 'Footer', feature: 'Celebrations', spec: FS,
    data: 'Month in the link compared with today', steps: '1. Read the Heartfulness Celebrations link', expected: 'The link is the current (or previous) month\'s celebrations page' });
add('HFN-BK-FTR-007', 'Subscriptions: Abhyasi Bulletin, One Beautiful Thought, Daily Reflection and Whispers open their staging pages (same tab)', { module: 'Footer', feature: 'Subscriptions', spec: FS, type: 'Navigation',
    steps: '1. Click each subscription link\n2. Check the page, go back', expected: 'Each opens /subscriptions/<name> on staging and loads' });
add('HFN-BK-FTR-008', 'Terms and Privacy open in a new tab and respond', { module: 'Footer', feature: 'Legal', spec: FS, newTab: '/in-en/terms, /in-en/privacy-policy',
    steps: '1. Click Terms, check the new tab, close it\n2. Same for Privacy', expected: 'New tabs open /in-en/terms and /in-en/privacy-policy' });

// ---------- 05 Link health + SEO ----------
const LS = '05_LinkHealth_SEO.spec.js';
PAGES.forEach((p, i) => {
    const n = String(i + 1).padStart(3, '0');
    const url = pageUrl(p.slug);
    add(`HFN-BK-LNK-${n}`, `${p.name}: every link on the page responds (no 4xx / 5xx)`, { module: 'Link Health', feature: 'HTTP status', url, spec: LS, type: 'Non-functional', priority: 'P1',
        steps: `1. Open ${url}\n2. Request every link`, data: 'Bot-protected hosts (Facebook, LinkedIn, Instagram, X) are not counted', expected: 'Every link answers < 400' });
    add(`HFN-BK-LNK-${String(i + 101)}`, `${p.name}: no placeholder links ("#" or the site root "/") on the page`, { module: 'Link Health', feature: 'Placeholder links', url, spec: LS, type: 'Non-functional',
        steps: `1. Open ${url}\n2. Read every link href`, expected: 'No link points to "#" or "/"' });
    add(`HFN-BK-SEO-${n}`, `${p.name}: meta description is real text (not empty, not "Lorem ipsum")`, { module: 'SEO', feature: 'Meta description', url, spec: LS, type: 'Non-functional',
        steps: '1. Read <meta name="description">', expected: 'Present, at least 50 characters, no placeholder text' });
    add(`HFN-BK-SEO-${String(i + 101)}`, `${p.name}: exactly one H1 and it is not empty`, { module: 'SEO', feature: 'H1', url, spec: LS, type: 'Non-functional',
        steps: '1. Count the <h1> elements', expected: 'One H1 with text' });
    add(`HFN-BK-SEO-${String(i + 201)}`, `${p.name}: canonical URL is the page itself and og:image is a real image URL`, { module: 'SEO', feature: 'Canonical / og:image', url, spec: LS, type: 'Non-functional',
        steps: '1. Read <link rel="canonical"> and <meta property="og:image">', expected: 'Canonical = page URL (home may have none); og:image, when present, is an https image URL (not localhost)' });
});

// ---------- 06 Mobile ----------
const MS = '06_Mobile.spec.js';
add('HFN-BK-MOB-001', 'Mobile (390x844): the menu button opens the menu with About, Explore, Insights, Events and Donate, and closes it', { module: 'Mobile', feature: 'Mobile menu', spec: MS, type: 'Responsive', priority: 'P1',
    steps: '1. Open the Books home page on a 390x844 screen\n2. Tap "Open main menu"\n3. Tap "Close main menu"', expected: 'Menu shows the items and closes again' });
add('HFN-BK-MOB-002', 'Mobile: About in the menu expands to Who we are / Connect with us', { module: 'Mobile', feature: 'Mobile menu', spec: MS, type: 'Responsive',
    steps: '1. Open the mobile menu\n2. Tap ABOUT', expected: '"Who we are" and "Connect with us" are shown' });
PAGES.forEach((p, i) => {
    add(`HFN-BK-MOB-${String(i + 3).padStart(3, '0')}`, `Mobile: ${p.name} fits the screen (no sideways scrolling) and its H1 and buy button are visible`, { module: 'Mobile', feature: 'Layout', url: pageUrl(p.slug), spec: MS, type: 'Responsive',
        steps: `1. Open ${pageUrl(p.slug)} on a 390x844 screen`, expected: 'No horizontal overflow; H1 visible; (book pages) Order / Buy button visible' });
});

// ---------- Known defects (verified on staging 04-Dec-2026) ----------
const defects = [
    { id: 'DEF-BK-HOME-1', severity: 'Medium', module: 'Books Home', url: BASE, tc: 'HFN-BK-HOME-008', category: 'Functional',
        title: '"Preview" button on the new-release book card does nothing',
        description: 'On the Books home page the first (new release) book card has a "Preview" button next to "Order Now". Clicking it opens nothing - no dialog, no PDF, no new tab, no navigation.',
        steps: `1. Open ${BASE}\n2. Click "Preview" on the first book card`, expected: 'A preview of the book opens (sample chapter / look-inside dialog)', actual: 'Nothing happens', fix: 'Wire the Preview button to the sample-chapter PDF or a preview dialog, or remove it.' },
    { id: 'DEF-BK-LNK-1', severity: 'High', module: 'Book pages', url: pageUrl('the-heartfulness-way-book'), tc: 'HFN-BK-LNK-005 HFN-BK-LNK-007', category: 'Broken link',
        title: '"Designing Destiny" in the Daaji books list links to daaji.org/designing-destiny - 404 Not Found',
        description: 'On The Heartfulness Way Book 2 and The Power of Paradox pages, the "Designing Destiny" link of Daaji\'s book list goes to https://www.daaji.org/designing-destiny, which returns 404.',
        steps: `1. Open ${pageUrl('the-heartfulness-way-book')} (or /the-power-of-paradox)\n2. Click "Designing Destiny" in the book list`, expected: `Opens the Designing Destiny page (${pageUrl('designing-destiny')})`, actual: 'daaji.org returns 404 Not Found', fix: `Point the link to ${SITE}/books/designing-destiny` },
    { id: 'DEF-BK-LNK-2', severity: 'High', module: 'Book - Holy Tirthankars', url: pageUrl('holy-tirthankar'), tc: 'HFN-BK-LNK-006', category: 'Broken link',
        title: 'Holy Tirthankars: "Designing Destiny" button links to heartfulness.org/us/designing-destiny/ - 404 Not Found',
        description: 'In the "About Authors" book buttons on the Holy Tirthankars page, "Designing Destiny" points to https://heartfulness.org/us/designing-destiny/, which returns 404.',
        steps: `1. Open ${pageUrl('holy-tirthankar')}\n2. Click the "Designing Destiny" button under the author`, expected: 'Opens the Designing Destiny book page', actual: '404 Not Found', fix: `Point the button to ${SITE}/books/designing-destiny` },
    { id: 'DEF-BK-HT-1', severity: 'Medium', module: 'Book - Holy Tirthankars', url: pageUrl('holy-tirthankar'), tc: 'HFN-BK-HT-011 HFN-BK-LNK-106', category: 'Placeholder link',
        title: 'Holy Tirthankars: co-author books "Final Saral Book" and "Elephant Book Tamil Saba" (and one Retail Partner logo) link to "#"',
        description: 'The co-author (B Rathinasabapathy) book buttons "Final Saral Book" and "Elephant Book Tamil Saba", and one retail-partner logo, have href="#" - clicking them only opens a new tab of the same page.',
        steps: `1. Open ${pageUrl('holy-tirthankar')}\n2. Click "Final Saral Book" / "Elephant Book Tamil Saba"`, expected: 'Opens the book\'s product page', actual: 'href="#" - no destination', fix: 'Add the product URLs or hide the buttons until they exist.' },
    { id: 'DEF-BK-DD-1', severity: 'Medium', module: 'Book - Designing Destiny', url: pageUrl('designing-destiny'), tc: 'HFN-BK-DD-009 HFN-BK-LNK-108', category: 'Placeholder link',
        title: 'Designing Destiny: two "hfnlife" links in "Available Across 8 Languages" point to "/" (placeholder)',
        description: 'In "Available Across 8 Languages" the last two languages have their "hfnlife" link set to "/" - it opens the staging site root in a new tab instead of the HFN Life product.',
        steps: `1. Open ${pageUrl('designing-destiny')}\n2. Scroll to "Available Across 8 Languages"\n3. Click hfnlife of the last two languages`, expected: 'Opens the HFN Life product of that language edition', actual: 'Opens "/" (site root)', fix: 'Add the hfnlife.com product URLs or remove the two links.' },
    { id: 'DEF-BK-SEO-1', severity: 'Medium', module: 'SEO', url: pageUrl('the-heartfulness-way-book'), tc: 'HFN-BK-SEO-005 HFN-BK-SEO-007', category: 'SEO / Content',
        title: 'Meta description is "Lorem ipsum dolor sit amet..." on The Heartfulness Way Book 2 and The Power of Paradox',
        description: 'The <meta name="description"> of /books/the-heartfulness-way-book and /books/the-power-of-paradox is placeholder Latin text - search engines and link previews show "Lorem ipsum".',
        steps: '1. Open either page\n2. View source, read <meta name="description">', expected: 'A real description of the book', actual: '"Lorem ipsum dolor sit amet consectetur adipisicing elit..."', fix: 'Write the meta descriptions in the CMS.' },
    { id: 'DEF-BK-SEO-2', severity: 'Low', module: 'SEO', url: pageUrl('the-power-of-paradox'), tc: 'HFN-BK-SEO-105 HFN-BK-SEO-107', category: 'SEO / Accessibility',
        title: 'The Heartfulness Way Book 2 and The Power of Paradox have TWO <h1> headings (a hidden duplicate)',
        description: 'Both pages contain two <h1> elements: a hidden first one (no visible text) and the visible book title. SEO tools flag duplicate H1s and screen readers may announce the heading twice.',
        steps: '1. Open either page\n2. Count the <h1> elements', expected: 'One H1 with the book title', actual: 'Two H1s, the first hidden', fix: 'Keep one <h1>; make the hidden / decorative one a non-heading element.' },
    { id: 'DEF-BK-SEO-3', severity: 'Medium', module: 'SEO', url: pageUrl('holy-tirthankar'), tc: 'HFN-BK-SEO-206', category: 'SEO / Environment',
        title: 'Holy Tirthankars og:image is "http://localhost:3000/"',
        description: 'The share image (<meta property="og:image">) of the Holy Tirthankars page is http://localhost:3000/ - a developer address. Shared links on WhatsApp / Facebook / LinkedIn show no image.',
        steps: `1. Open ${pageUrl('holy-tirthankar')}\n2. Read <meta property="og:image">`, expected: 'https URL of the book cover', actual: 'http://localhost:3000/', fix: 'Set the og:image to the published cover image URL.' },
    { id: 'DEF-BK-FTR-1', severity: 'Low', module: 'Footer', url: BASE, tc: 'HFN-BK-FTR-006', category: 'Content (stale)',
        title: 'Footer "Heartfulness Celebrations" links to an old month (apr-2026)',
        description: 'The footer Insights link "Heartfulness Celebrations" points to https://heartfulness.org/in-en/celebrations/apr-2026 - several months old.',
        steps: '1. Open any Books page\n2. Read the footer "Heartfulness Celebrations" link', expected: 'Current month\'s celebrations page (or the celebrations index)', actual: 'celebrations/apr-2026', fix: 'Point it to the celebrations index or update it every month.' },
];

const observations = [
    { id: 'OBS-BK-1', type: 'Environment', module: 'Book pages', url: pageUrl('dharma'), title: '"Continue your journey with Daaji" cards on STAGING link to PRODUCTION (https://heartfulness.org/books/...) and open in a new tab, while the home page opens the same books on staging in the same tab', tc: 'HFN-BK-DH-007', owner: 'Content team' },
    { id: 'OBS-BK-2', type: 'Consistency', module: 'Header / Footer', url: BASE, title: 'Header "Heartfulness Magazine" goes to heartfulness.org/magazine, footer "Heartfulness Magazine" goes to www.heartfulnessmagazine.com', tc: 'HFN-BK-HDR-012 HFN-BK-FTR-005', owner: 'Content team' },
    { id: 'OBS-BK-3', type: 'Consistency', module: 'Book pages', url: BASE, title: '"Designing Destiny" is linked to 4 different places across the app: /books/designing-destiny (staging), heartfulness.org/books/designing-destiny, daaji.org/designing-destiny (404) and heartfulness.org/us/designing-destiny (404)', tc: 'HFN-BK-LNK-005 HFN-BK-LNK-006', owner: 'Content team' },
    { id: 'OBS-BK-4', type: 'Usability', module: 'Header', url: BASE, title: 'The IND region button in the header does nothing when clicked on the Books app (on heartfulness.org it opens the region / language selector)', tc: 'HFN-BK-HDR-001', owner: 'Dev team' },
    { id: 'OBS-BK-5', type: 'SEO', module: 'SEO', url: BASE, title: 'Only Holy Tirthankars has an og:image (and it is wrong, DEF-BK-SEO-3); the home page and the other 6 book pages have no og:image, so shared links show no cover', tc: 'HFN-BK-SEO-201', owner: 'Dev team' },
    { id: 'OBS-BK-6', type: 'Content', module: 'Book pages', url: pageUrl('the-heart-of-jainism'), title: 'Some hrefs carry a leading space (" https://amzn.in/d/0cLbbIu7" on The Heart of Jainism, Elizabeth Denley\'s Facebook link) - browsers tolerate it but it is a data-entry slip', tc: 'HFN-BK-HJ-005', owner: 'Content team' },
    { id: 'OBS-BK-7', type: 'Environment', module: 'Book pages', url: pageUrl('holy-tirthankar'), title: 'Holy Tirthankars sample chapter and leaders\' PDF are served from production CDNs (cdn-prod / primary-assets) while other books use primary-assets.staging', tc: 'HFN-BK-HT-003', owner: 'Dev team' },
];

const fieldValidations = []; // the Books app has no forms

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BOOKS, PAGES, BASE, SITE, pageUrl, T, KD };
