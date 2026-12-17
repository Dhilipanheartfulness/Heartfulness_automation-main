// Books (https://awsstaging.heartfulness.org/books) - ONE catalogue for the automation suite AND the QA workbooks.
//   * the specs take every scenario title (T(id)) and every known-defect text (KD(id)) from here
//   * scripts/Heartfulness.org/build_app_reports.py builds Test Scenarios / Manual Test Cases / Issue Log from it
// Verified against the live QA/staging site on 10-Dec-2026.
//
// Agreed with the tester (10-Dec-2026):
//   * header and footer are NOT automated (covered by the Heartfulness.org suites).
//   * books list: every book's Preview (reader: pages, Previous / Next, Close), Order / Buy Now, Listen Now and Know More.
//     Know More opens the book's page, which is verified, then the test comes back to the books list for the next book.
//   * links that open another site in a NEW TAB (Amazon, HFN Life, Audible, social media, PDFs ...) are NOT opened:
//     only their address and target="_blank" are checked.
//   * This project replaces tests/HFN_Books (04-Dec-2026) and tests/HFN_The_Heartfulness_Way (09-Dec-2026); The Heartfulness
//     Way page keeps its own detailed specs in tests/Books/the-heartfulness-way/ (scenario ids THW-*).

const THW = require('./the-heartfulness-way/catalogue');

const BASE = (process.env.HFN_BOOKS_URL || 'https://awsstaging.heartfulness.org/books').replace(/\/$/, '');
const SITE = BASE.replace(/\/books$/, '');
const pageUrl = (slug) => (slug ? `${BASE}/${slug}` : BASE);

const AMAZON = /^https:\/\/(www\.)?(amazon\.in|amzn\.in)\//;
const AUDIBLE = /^https:\/\/www\.audible\.in\/pd\//;
/**
 * The 10 books of "Popular Books of Daaji", in page order.
 *   slug: book page on this site (Know More, same tab) | external: Know More opens another site in a new tab (not opened)
 *   order: [button text, link address]  | listen: Audible address (no Listen Now when null) | badge: "New release" ribbon
 *   h1: heading of the book page | page: the book page has its own spec in tests/Books/book-pages (code)
 */
const BOOKS = [
    { code: 'DH', name: 'Dharma', slug: 'dharma', badge: true, order: ['Order Now', /amazon\.in\/dp\/9377307228/], listen: null, h1: /^Dharma$/,
        author: 'Daaji (Kamlesh D. Patel)', buy: AMAZON, sample: /Dharma_Sample_Chapter.*\.pdf/i, sampleLabel: /Download sample chapter/i },
    { code: 'AM', name: 'Ashtavakra Mahagita', slug: 'ashtavakra-mahagita', badge: true, order: ['Order Now', /hfnlife\.com\/products\/ashtavakra-mahagita/], listen: null, h1: /^Ashtavakra Mahagita$/,
        author: 'Daaji (Kamlesh D. Patel)', buy: /hfnlife\.com/, sample: /Ashtavakra_Mahagita_Sample_Chapter.*\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'HJ', name: 'The Heart of Jainism', slug: 'the-heart-of-jainism', badge: true, order: ['Order Now', AMAZON], listen: null, h1: /^The Heart of Jainism$/,
        author: 'Daaji (Kamlesh D. Patel)', buy: AMAZON, sample: /Heart_of_Jainism_Sample_Chapter.*\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'HW2', name: 'The Heartfulness Way Book 2', slug: 'the-heartfulness-way-book', badge: false, order: ['Buy Now', AMAZON], listen: /The-Heartfulness-Way-Vol-2-Audiobook/, h1: /^The Heartfulness Way, Book 2$/,
        author: 'Daaji (Kamlesh D. Patel), Elizabeth Denley', buy: AMAZON, sample: /The_Heartfulness_Way_2.*\.pdf/i, sampleLabel: /Excerpt from Book/i },
    { code: 'HT', name: 'Holy Tirthankars', slug: 'holy-tirthankar', badge: false, order: ['Buy now', /amazon\.in\/dp\/014347510X/], listen: null, h1: /Wisdom of the\s+Jain Tirthankars/i,
        author: 'Daaji (Kamlesh D. Patel), B Rathinasabapathy', buy: AMAZON, sample: /HT-book-sample\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'POP', name: 'The Power of Paradox', slug: 'the-power-of-paradox', badge: false, order: ['Buy now', /amazon\.in\/Power-Paradox/], listen: /The-Power-of-Paradox-Audiobook/, h1: /^THE POWER OF\s*PARADOX$/i,
        author: 'Daaji (Kamlesh D. Patel)', buy: AMAZON, sample: /power_of_paradox.*\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'SA', name: 'Spiritual Anatomy', slug: null, external: /^https:\/\/heartfulness\.org\/spiritual-anatomy\/?$/, badge: false, order: ['Order Now', /amazon\.in\/Spiritual-Anatomy/], listen: /Spiritual-Anatomy-Audiobook/,
        author: 'Daaji (Kamlesh D. Patel)' },
    { code: 'WB', name: 'Wisdom Bridge', slug: 'the-wisdom-bridge', badge: false, order: ['Order Now', /amazon\.in\/dp\/0143459066/], listen: /The-Wisdom-Bridge-Audiobook/, h1: /^The Wisdom Bridge$/,
        author: 'Daaji (Kamlesh D. Patel)', buy: AMAZON, sample: null },
    { code: 'DD', name: 'Designing Destiny', slug: 'designing-destiny', badge: false, order: ['Order Now', /amazon\.in\/Designing-Destiny/], listen: /Designing-Destiny-Audiobook/, h1: /^Designing Destiny$/,
        author: 'Daaji (Kamlesh D. Patel)', buy: AMAZON, sample: /designing_destiny.*\.pdf/i, sampleLabel: /Read a Sample/i },
    { code: 'THW', name: 'The Heartfulness Way', slug: 'the-heartfulness-way', badge: false, order: ['Order Now', /amazon\.in\/Heartfulness-Way/], listen: /The-Heartfulness-Way-Audiobook/, h1: /^The Heartfulness Way$/,
        author: 'Daaji, Joshua Pollock' },
];
/** Where Order / Buy Now lands: Amazon product id (ISBN-10) of the book, and a word of the book's name that the store page title must show. */
const STORE = { DH: ['9377307228', /Dharma/i], AM: [null, /Ashtavakra/i], HJ: ['9377302552', /Heart of Jainism/i],
    HW2: ['0143475991', /Heartfulness Way.*(Vol\.?\s*2|Book\s*2|Volume\s*2)/i], HT: ['014347510X', /Tirthankar/i], POP: ['0143459309', /Power of Paradox/i],
    SA: ['9356997799', /Spiritual Anatomy/i], WB: ['0143459066', /Wisdom Bridge/i], DD: ['9393986223', /Designing Destiny/i], THW: ['9393986304', /Heartfulness Way/i] };
for (const b of BOOKS) [b.isbn, b.storeTitle] = STORE[b.code];
const storeOf = (b) => (b.code === 'AM' ? 'HFN Life' : 'Amazon');

/** Book pages with the common book-page specs (tests/Books/book-pages). The Heartfulness Way has its own folder. */
const PAGE_BOOKS = BOOKS.filter((b) => b.slug && b.code !== 'THW');

const app = {
    code: 'books',
    name: 'Books (Heartfulness Books by Daaji)',
    prefix: 'Books',
    docsDir: 'Books',
    base: BASE,
    env: 'QA / Staging',
    pre: 'Browser open (desktop 1366 x 850 unless the scenario says phone); QA site reachable; logged-out user (the Books app has no sign-in)',
    scope: 'Books list (hero, About the Author, the 10 book cards: Preview reader, Order / Buy Now, Listen Now, Know More -> book page -> back), ' +
        'every book page on this site (Dharma, Ashtavakra Mahagita, The Heart of Jainism, The Heartfulness Way Book 2, Holy Tirthankars, The Power of Paradox, ' +
        'Wisdom Bridge, Designing Destiny, The Heartfulness Way), SEO, page health and phone layout. ' +
        'Order / Buy Now buttons and the Amazon / HFN Life store links are clicked: the new tab must land on this book\'s product page, then it is closed (11-Dec-2026). ' +
        'Out of scope: header and footer; Audible, Flipkart, social media, PDFs and Spiritual Anatomy on heartfulness.org - address and new-tab setting checked, never opened; anything on the store pages (cart, buying).',
    run: 'npx playwright test tests/Books --project=chromium --workers=4 --retries=1  -  or: npm run test:books',
    report: 'npm run report:books',
};

const cases = {};
/** Register a scenario. o: { module, feature, url, steps, data, expected, type, priority, newTab, spec, manual } */
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || BASE, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '',
        manual: !!o.manual };
}

// ---------- 01 Books list ----------
const LS = '01_BooksList.spec.js';
const LM = { module: 'Books list', spec: LS };
add('BK-LIST-001', 'Books list opens: HTTP 200, tab title and H1 "Heartfulness Books", hero text', { ...LM, feature: 'Page load', type: 'Smoke', priority: 'P1',
    steps: `1. Open ${BASE}`, expected: 'HTTP 200; tab title starts "Heartfulness Books"; H1 "Heartfulness Books"; hero text "Discover a curated collection of books by Daaji..."' });
add('BK-LIST-002', 'Hero "Know More" button links to the Heartfulness practices page', { ...LM, feature: 'Hero', type: 'Navigation', priority: 'P3',
    steps: '1. Look at the hero "Know More" link (not opened - another site)', expected: 'Links to heartfulness.org/in-en/ (see OBS-BK-8)' });
add('BK-LIST-003', '"About the Author" shows Kamlesh D. Patel, his role, biography and photo', { ...LM, feature: 'About the Author', type: 'UI',
    steps: '1. Scroll to "About the Author"', expected: 'Heading "About the Author"; "Kamlesh D. Patel"; "(Global Guide of Heartfulness)"; two biography paragraphs; photo loaded' });
add('BK-LIST-004', '"Popular Books of Daaji" lists the 10 books in order', { ...LM, feature: 'Book list', priority: 'P1', data: BOOKS.map((b) => b.name).join(', '),
    steps: '1. Scroll to "Popular Books of Daaji"\n2. Read the book titles', expected: 'Exactly these 10 books, in this order (a new / removed book fails until the catalogue is updated)' });
add('BK-LIST-005', 'Every book card shows its cover, title, author line and a short description', { ...LM, feature: 'Book cards', type: 'Content', priority: 'P1',
    steps: '1. Read each of the 10 cards', expected: 'Cover image loaded; title; author line (e.g. "Daaji (Kamlesh D. Patel)"); description of at least 40 characters' });
add('BK-LIST-006', 'Every book card shows the Amazon and Goodreads star ratings with a ratings count', { ...LM, feature: 'Ratings', type: 'Content',
    steps: '1. Read the Amazon and Goodreads rows of each card', expected: '"Amazon" and "Goodreads" rows, each with 5 stars and "<n> Ratings" (see OBS-BK-2 for the new books with 0 ratings)' });
add('BK-LIST-007', 'Only the three new books (Dharma, Ashtavakra Mahagita, The Heart of Jainism) carry the "New release" ribbon', { ...LM, feature: 'New release ribbon', type: 'UI',
    steps: '1. Look at the ribbon on each cover', expected: 'Ribbon on the first three books only' });
add('BK-LIST-008', 'Every card has Preview, an Order / Buy Now button and Know More; Listen Now only on the books that have an audiobook', { ...LM, feature: 'Card buttons', priority: 'P1',
    data: 'Listen Now: ' + BOOKS.filter((b) => b.listen).map((b) => b.name).join(', '),
    steps: '1. Read the buttons of each card', expected: 'Preview + Order / Buy Now + Know More on all 10; Listen Now on the 7 audiobooks; button wording consistent (OBS-BK-1)' });
add('BK-LIST-009', 'The cover and the title of each card go to the same page as its Know More', { ...LM, feature: 'Card links', type: 'Navigation',
    steps: '1. Compare the cover link, the title link and Know More of each card', expected: 'All three point to the book page (same address, same tab / new tab)' });
add('BK-LIST-010', 'All images of the books list load (no broken image) and the book covers have a text alternative', { ...LM, feature: 'Images', type: 'Accessibility', priority: 'P3',
    steps: '1. Scroll to the end\n2. Check every image (header / footer excluded)', expected: 'Every image loaded; every cover has an alt text' });
add('BK-LIST-011', 'Books list health: no failed request to the site and no JavaScript error while the page loads and is scrolled', { ...LM, feature: 'Health', type: 'Non-functional',
    steps: '1. Open the list\n2. Scroll to the end', expected: 'No 4xx / 5xx response from the site; no page error (DEF-THW-CFG-1: 404 _next/static chunks)' });
add('BK-LIST-012', 'Books list SEO: meta description, one H1, canonical', { ...LM, feature: 'SEO', type: 'SEO', priority: 'P3',
    steps: '1. Read <meta name="description">, the H1s and <link rel="canonical">', expected: 'Description of at least 50 characters (no placeholder); one H1; canonical, when present, is the /books page (staging may point to the live heartfulness.org/books)' });
add('BK-LIST-013', 'Phone (390 px): the list fits the screen and every card shows its buttons', { ...LM, feature: 'Phone layout', type: 'Responsive', priority: 'P1',
    data: '390 x 844, touch', steps: '1. Open the list on a phone\n2. Scroll through the cards', expected: 'No sideways scrolling; one card per row; Preview, Order / Buy Now and Know More visible on each card' });

// ---------- 02 Preview ----------
const PS = '02_Preview.spec.js';
for (const b of BOOKS) {
    add(`BK-PRV-${b.code}`, `${b.name}: Preview opens the reader - page 1 of N, Next / Previous change the page and stop at the first and last page, Close closes the reader`, {
        module: 'Preview', feature: b.name, spec: PS, priority: 'P1',
        steps: `1. Open ${BASE}\n2. Click Preview on "${b.name}"\n3. Click Previous on page 1\n4. Click Next until the last page, click Next once more\n5. Click Previous\n6. Click Close`,
        expected: 'Reader opens over a dimmed page with the first page drawn and "Page 1 of N"; Previous on page 1 stays on 1; each Next adds 1 up to N, Next on N stays on N; Previous goes back one page; Close hides the reader, the list stays where it was' });
}
add('BK-PRV-101', 'Preview reader can be closed with the Escape key or by clicking the dimmed background', { module: 'Preview', feature: 'Close', spec: PS, type: 'Usability', priority: 'P3',
    steps: '1. Open a Preview\n2. Press Escape\n3. Open it again, click the dimmed background', expected: 'The reader closes (DEF-BK-PRV-1)' });
add('BK-PRV-102', 'Only one reader at a time: after Close, another book\'s Preview opens that book', { module: 'Preview', feature: 'Several books', spec: PS,
    steps: '1. Preview book 1, Close\n2. Preview book 2', expected: 'Book 2\'s reader opens on page 1 of its own page count; book 1\'s reader stays closed' });
add('BK-PRV-103', 'Phone (390 px): Preview fits the screen, Next / Previous and Close can be tapped', { module: 'Preview', feature: 'Phone', spec: PS, type: 'Responsive', priority: 'P2',
    data: '390 x 844, touch', steps: '1. On a phone tap Preview on the first book\n2. Tap Next, Previous\n3. Tap Close', expected: 'Reader page drawn within the screen; Next / Previous change the page; Close closes it' });

// ---------- 03 Order / Buy Now (clicked: new tab must land on the book's store page) and Listen Now (address only) ----------
const OS = '03_OrderListen.spec.js';
for (const b of BOOKS) {
    add(`BK-ORD-${b.code}`, `${b.name}: clicking "${b.order[0]}" opens this book's ${storeOf(b)} page in a new tab and the books list stays open`, {
        module: 'Order / Buy Now', feature: b.name, spec: OS, type: 'Navigation', priority: 'P1', newTab: `${storeOf(b)} product page${b.isbn && b.code !== 'AM' ? ` (dp/${b.isbn})` : ''} - clicked, landing checked, tab closed`,
        steps: `1. Open ${BASE}\n2. Click "${b.order[0]}" on the "${b.name}" card\n3. Check the new tab\n4. Close it`,
        expected: `New tab lands on the ${storeOf(b)} product page of ${b.name}${b.isbn && b.code !== 'AM' ? ` (Amazon id ${b.isbn})` : ''}; no error page; tab title names the book; the books list stays in its tab` });
    if (b.listen) {
        add(`BK-LSN-${b.code}`, `${b.name}: "Listen Now" links to the Audible audiobook of this book and opens in a new tab (not opened)`, {
            module: 'Listen Now', feature: b.name, spec: OS, type: 'Navigation', newTab: 'audible.in/pd/... (address checked, not opened)',
            steps: `1. Look at "Listen Now" on the "${b.name}" card (not clicked)`, expected: 'audible.in audiobook address naming this book; target=_blank' });
    }
}

// ---------- 04 Know More -> book page -> back ----------
const KS = '04_KnowMore.spec.js';
for (const b of BOOKS) {
    if (b.slug) {
        add(`BK-KM-${b.code}`, `${b.name}: Know More opens the book page in the same tab, the page is verified, Back returns to the books list`, {
            module: 'Know More', feature: b.name, spec: KS, type: 'Navigation', priority: 'P1', url: BASE,
            steps: `1. Open ${BASE}\n2. Click Know More on "${b.name}"\n3. Check the book page\n4. Press the browser Back button`,
            expected: `Same tab ${pageUrl(b.slug)} (HTTP 200); H1 ${b.h1}; tab title names the book; "About the Author" / Kamlesh D. Patel shown; Back returns to the books list with all 10 books` });
    } else {
        add(`BK-KM-${b.code}`, `${b.name}: Know More links to the book's page on heartfulness.org and opens in a new tab (not opened)`, {
            module: 'Know More', feature: b.name, spec: KS, type: 'Navigation', priority: 'P2', newTab: 'heartfulness.org/spiritual-anatomy (address checked, not opened)',
            steps: `1. Look at Know More on "${b.name}" (not clicked)`, expected: 'Links to heartfulness.org/spiritual-anatomy with target=_blank (see OBS-BK-5)' });
    }
}
add('BK-KM-101', 'One visit, every book: Know More -> book page -> Back, for each book in turn - the list keeps all books and the next Know More still works', { module: 'Know More', feature: 'All books in one visit', spec: KS, type: 'Navigation', priority: 'P1',
    steps: `1. Open ${BASE}\n2. For each book with a page: click Know More, check the page, press Back`, expected: 'Each book page opens and is correct; after every Back the list shows all 10 books' });
add('BK-KM-102', 'Book cover and book title also open the book page (same tab) - checked on the first book', { module: 'Know More', feature: 'Cover / title', spec: KS, type: 'Navigation',
    steps: '1. Click the cover of the first book, check the page, Back\n2. Click its title, check the page, Back', expected: 'Both open the same book page as Know More' });

// ---------- 05+ Book pages (one spec per book in tests/Books/book-pages) ----------
const RETAIL = 'Amazon / Flipkart / HFN Life / Audible / Penguin';
for (const b of PAGE_BOOKS) {
    const url = pageUrl(b.slug);
    const spec = `book-pages/${b.slug}.spec.js`;
    const m = { module: `Book page - ${b.name}`, url, spec };
    add(`BK-${b.code}-001`, `${b.name} page opens: HTTP 200, H1 with the book title, tab title, no JavaScript error`, { ...m, feature: 'Page load', type: 'Smoke', priority: 'P1',
        steps: `1. Open ${url}`, expected: `HTTP 200; H1 matches ${b.h1}; tab title names the book; no page error` });
    add(`BK-${b.code}-002`, `${b.name}: clicking the main Order / Buy Now opens this book's ${storeOf(b)} page in a new tab`, { ...m, feature: 'Buy', type: 'Navigation', priority: 'P1', newTab: `${storeOf(b)} product page - clicked, landing checked, tab closed`,
        steps: `1. Open ${url}\n2. Click Order / Buy Now\n3. Check the new tab\n4. Close it`, expected: `New tab lands on the ${storeOf(b)} product page of ${b.name}; no error page; tab title names the book; the book page stays open` });
    if (b.sample) {
        add(`BK-${b.code}-003`, `${b.name}: the sample chapter link points to the book's sample PDF and opens in a new tab (not opened)`, { ...m, feature: 'Sample chapter', newTab: 'sample chapter PDF (address checked, not opened)',
            steps: `1. Look at "${String(b.sampleLabel).replace(/^\/|\/i?$/g, '')}" (not clicked)`, expected: 'Address of the sample-chapter PDF of this book; target=_blank' });
    }
    add(`BK-${b.code}-004`, `${b.name}: About the Author shows Kamlesh D. Patel with Facebook / X / LinkedIn / Instagram links (new tab, not opened)`, { ...m, feature: 'About the Author',
        steps: '1. Scroll to the author section\n2. Look at the social icon links (not clicked)', expected: 'Links to kamleshdaaji on facebook.com, x.com, linkedin.com and instagram.com, target=_blank' });
    add(`BK-${b.code}-005`, `${b.name}: "Get Your Copy Today" - the Amazon / HFN Life logos open this book's store page; every store link (${RETAIL}) opens in a new tab`, { ...m, feature: 'Retail partners', type: 'Navigation',
        newTab: 'Amazon / HFN Life logos clicked, landing checked, tab closed; Flipkart / Audible / Penguin address only',
        steps: '1. Collect every store link on the page\n2. Click the Amazon logo and the HFN Life logo (when shown) under Get Your Copy Today\n3. Check each new tab and close it',
        expected: 'Every store link has target=_blank and an https address; every logo has a real address and can be clicked; Amazon / HFN Life land on this book\'s product page' });
    add(`BK-${b.code}-006`, `${b.name}: carousel dots, Next and Previous move the slides`, { ...m, feature: 'Carousel', type: 'UI',
        steps: '1. Click "Go to slide 2"\n2. Click "Next slide"\n3. Click "Previous slide"', expected: 'The slides move with each click' });
    add(`BK-${b.code}-007`, `${b.name}: "Continue your journey with Daaji" lists the other books (not this one), each with a link`, { ...m, feature: 'Continue your journey',
        steps: '1. Scroll to "Continue your journey with Daaji"\n2. Read the book cards and their links (not opened)', expected: 'At least 3 other books; this book is not listed; every card has a link' });
    add(`BK-${b.code}-008`, `${b.name}: all images of the page load (no broken image)`, { ...m, feature: 'Images', type: 'UI', priority: 'P3',
        steps: '1. Scroll to the end\n2. Check every image', expected: 'Every image loaded' });
    add(`BK-${b.code}-009`, `${b.name}: SEO - real meta description, one H1, og:image not a developer address`, { ...m, feature: 'SEO', type: 'SEO', priority: 'P3',
        steps: '1. Read <meta name="description">, the H1s and <meta property="og:image">', expected: 'Description of at least 50 characters, no "Lorem ipsum"; one H1; og:image (when present) an https image, not localhost' });
    add(`BK-${b.code}-010`, `${b.name}: phone (390 px) - the page fits the screen, H1 and the buy button are visible`, { ...m, feature: 'Phone layout', type: 'Responsive',
        data: '390 x 844, touch', steps: `1. Open ${url} on a phone`, expected: 'No sideways scrolling; H1 visible; Order / Buy button visible' });
}
const bp = (slug) => ({ url: pageUrl(slug), spec: `book-pages/${slug}.spec.js` });
add('BK-DH-011', 'Dharma: "A companion workbook" lists Chapter reflections, journaling questions, practical exercises and the sādhanā tracker', { module: 'Book page - Dharma', ...bp('dharma'), feature: 'Companion workbook',
    steps: '1. Scroll to "A companion workbook"', expected: 'The four workbook items are shown' });
add('BK-DH-012', 'Dharma: "Key takeaways from the book" shows the nine takeaways', { module: 'Book page - Dharma', ...bp('dharma'), feature: 'Key takeaways', type: 'Content',
    steps: '1. Scroll to "Key takeaways from the book"', expected: 'Nine takeaway headings, starting "Dharma belongs to life."' });
add('BK-AM-011', 'Ashtavakra Mahagita: "What the five prescriptions awaken" shows Kshama, Arjava, Daya, Santosha and Satya', { module: 'Book page - Ashtavakra Mahagita', ...bp('ashtavakra-mahagita'), feature: 'Five prescriptions',
    steps: '1. Scroll to "What the five prescriptions awaken"', expected: 'All five prescriptions are shown' });
add('BK-HJ-011', 'The Heart of Jainism: "Key highlights" shows its four highlights', { module: 'Book page - The Heart of Jainism', ...bp('the-heart-of-jainism'), feature: 'Key highlights', type: 'Content',
    steps: '1. Scroll to "Key highlights"', expected: 'Profound Wisdom, Made Simple; Karma, meditation, liberation; Philosophy meets practice; Relevant to modern life' });
add('BK-HW2-011', 'The Heartfulness Way Book 2: "Explore More" links to The Heartfulness Way (Book 1) page in a new tab (not opened)', { module: 'Book page - The Heartfulness Way Book 2', ...bp('the-heartfulness-way-book'), feature: 'Book 1', newTab: 'the Heartfulness Way book page (address checked, not opened)',
    steps: '1. Look at "Explore More" (not clicked)', expected: 'Links to the-heartfulness-way page; target=_blank' });
add('BK-HW2-012', 'The Heartfulness Way Book 2: authors Kamlesh D. Patel and Elizabeth Denley are shown with their quotes', { module: 'Book page - The Heartfulness Way Book 2', ...bp('the-heartfulness-way-book'), feature: 'Authors', type: 'UI',
    steps: '1. Scroll to the authors', expected: '"Kamlesh D. Patel", "Elizabeth Denley", "Daaji’s Quote" and "Elizabeth’s Quote" are shown' });
add('BK-HT-011', 'Holy Tirthankars: every "Read Full Feedback" links to the leaders\' messages PDF in a new tab (not opened)', { module: 'Book page - Holy Tirthankars', ...bp('holy-tirthankar'), feature: 'Leaders\' messages', newTab: 'leaders\' messages PDF (address checked, not opened)',
    steps: '1. Look at each "Read Full Feedback" link (not clicked)', expected: 'At least 3; each links to a .pdf with target=_blank' });
add('BK-HT-012', 'Holy Tirthankars: "[Read more]" expands the co-author biography', { module: 'Book page - Holy Tirthankars', ...bp('holy-tirthankar'), feature: 'Author bio',
    steps: '1. Click "[Read more]"', expected: 'More biography text is shown' });
add('BK-HT-013', 'Holy Tirthankars: the co-author\'s books (Aalaya Virutchangal, Final Saral Book, Elephant Book Tamil Saba) link to real pages', { module: 'Book page - Holy Tirthankars', ...bp('holy-tirthankar'), feature: 'Co-author books',
    steps: '1. Look at the link of each co-author book button (not clicked)', expected: 'Every button links to a real address (no "#")' });
add('BK-POP-011', 'The Power of Paradox: Endorsement shows its four endorsers', { module: 'Book page - The Power of Paradox', ...bp('the-power-of-paradox'), feature: 'Endorsement', type: 'Content',
    steps: '1. Scroll to "Endorsement"', expected: 'Shri Ram Nath Kovind, Shri Narendra Modi, Mr. Kabir Bedi, Dr. Sharon Salzberg' });
add('BK-WB-011', 'Wisdom Bridge: "Why wisdom, and why now" and "The Nine Principles" sections show their topics', { module: 'Book page - Wisdom Bridge', ...bp('the-wisdom-bridge'), feature: 'Topics', type: 'Content',
    steps: '1. Scroll through "Why wisdom, and why now" and "The Nine Principles"', expected: 'Why wisdom: Wisdom Is Caught, Not Taught; Building Wisdom Bridges; For Every Stage of Family Life; Practical, Not Preachy. The Nine Principles: nine principle headings (page content replaced 16-Dec-2026; the old chakra topics and DEF-BK-WB-1 / DEF-BK-WB-2 are gone)' });
add('BK-WB-012', 'Wisdom Bridge: page content matches the book (the tab title and topics describe Wisdom Bridge, not another book)', { module: 'Book page - Wisdom Bridge', ...bp('the-wisdom-bridge'), feature: 'Content', type: 'Content', priority: 'P2',
    steps: '1. Read the tab title and the topic sections', expected: 'Wisdom Bridge is a parenting book (cover "Nine Principles...", tab title "Parenting & Child Development"): the subtitle and sections describe it (DEF-BK-WB-2: they describe chakras / the vagus nerve)' });
add('BK-DD-011', 'Designing Destiny: "Available Across 8 Languages" - every language has a real Amazon and HFN Life link', { module: 'Book page - Designing Destiny', ...bp('designing-destiny'), feature: '8 languages',
    newTab: 'every Amazon / HFN Life language link clicked, landing checked, tab closed',
    steps: '1. Scroll to "Available Across 8 Languages"\n2. Click every Amazon / Hfnlife link\n3. Check each new tab and close it', expected: '16 links; each opens an amazon.in / hfnlife.com product page (no "/" placeholder, no error page)' });
add('BK-DD-012', 'Designing Destiny: "The book\'s core idea, in four parts" shows the four parts', { module: 'Book page - Designing Destiny', ...bp('designing-destiny'), feature: 'Four parts', type: 'Content',
    steps: '1. Scroll to "The book\'s core idea, in four parts"', expected: 'The Present is the Only Lever; Thought Shapes the Path; The Mind Needs Practice; We Rise Together' });

// ---------- Manual ----------
add('BK-MAN-001', 'Listen Now (Audible) and Flipkart land on the right product, and the store product pages show the right edition / price (manual - not automated)', { module: 'Order / Buy Now', feature: 'Store pages', manual: true, priority: 'P3',
    steps: '1. Click each Listen Now and Flipkart link\n2. On the Amazon / HFN Life pages opened by the automation, check the edition and price', expected: 'Each store shows this book (title, author, edition)' });
add('BK-MAN-002', 'Sample-chapter / preview PDFs are the right book and readable (manual)', { module: 'Preview', feature: 'PDF content', manual: true, priority: 'P3',
    steps: '1. Open each book\'s Preview and read a few pages', expected: 'Pages belong to that book; text readable' });

// ---------- Known defects (verified on staging 10-Dec-2026) ----------
const defects = [
    { id: 'DEF-BK-HT-1', severity: 'Medium', module: 'Book page - Holy Tirthankars', url: pageUrl('holy-tirthankar'), tc: 'BK-HT-013', category: 'Placeholder link',
        title: 'Holy Tirthankars: co-author books "Final Saral Book" and "Elephant Book Tamil Saba" link to "#"',
        description: 'The co-author (B Rathinasabapathy) book buttons "Final Saral Book" and "Elephant Book Tamil Saba" have href="#" - clicking them only opens a new tab of the same page.',
        steps: `1. Open ${pageUrl('holy-tirthankar')}\n2. Click "Final Saral Book" / "Elephant Book Tamil Saba"`, expected: 'Opens the book\'s product page', actual: 'href="#" - no destination', fix: 'Add the product URLs or hide the buttons until they exist.' },
    { id: 'DEF-BK-DD-1', severity: 'Medium', module: 'Book page - Designing Destiny', url: pageUrl('designing-destiny'), tc: 'BK-DD-011', category: 'Placeholder link',
        title: 'Designing Destiny: two "hfnlife" links in "Available Across 8 Languages" point to "/" (placeholder)',
        description: 'In "Available Across 8 Languages" the last two languages have their "hfnlife" link set to "/" - it opens the staging site root in a new tab instead of the HFN Life product.',
        steps: `1. Open ${pageUrl('designing-destiny')}\n2. Scroll to "Available Across 8 Languages"\n3. Look at hfnlife of the last two languages`, expected: 'HFN Life product of that language edition', actual: '"/" (site root)', fix: 'Add the hfnlife.com product URLs or remove the two links.' },
    { id: 'DEF-BK-SEO-1', severity: 'Medium', module: 'SEO', url: pageUrl('the-heartfulness-way-book'), tc: 'BK-HW2-009 BK-POP-009', category: 'SEO / Content',
        title: 'Meta description is "Lorem ipsum dolor sit amet..." on The Heartfulness Way Book 2 and The Power of Paradox',
        description: 'The <meta name="description"> of /books/the-heartfulness-way-book and /books/the-power-of-paradox is placeholder Latin text - search engines and link previews show "Lorem ipsum".',
        steps: '1. Open either page\n2. View source, read <meta name="description">', expected: 'A real description of the book', actual: '"Lorem ipsum dolor sit amet consectetur adipisicing elit..."', fix: 'Write the meta descriptions in the CMS.' },
    { id: 'DEF-BK-SEO-2', severity: 'Low', module: 'SEO', url: pageUrl('the-power-of-paradox'), tc: 'BK-HW2-009 BK-POP-009', category: 'SEO / Accessibility',
        title: 'The Heartfulness Way Book 2 and The Power of Paradox have TWO <h1> headings (a hidden duplicate)',
        description: 'Both pages contain two <h1> elements: a hidden first one and the visible book title. SEO tools flag duplicate H1s and screen readers may announce the heading twice.',
        steps: '1. Open either page\n2. Count the <h1> elements', expected: 'One H1 with the book title', actual: 'Two H1s, the first hidden', fix: 'Keep one <h1>; make the hidden one a non-heading element.' },
    { id: 'DEF-BK-WB-3', severity: 'Medium', module: 'Book page - Wisdom Bridge', url: pageUrl('the-wisdom-bridge'), tc: 'BK-WB-010', category: 'Responsive',
        title: 'Wisdom Bridge on a phone: the page is about twice as wide as the screen (sideways scrolling) - the quote and the topic cards run off the right edge',
        description: 'On a 390 px wide phone the Wisdom Bridge page is 810 px wide: the large quote ("The body is not separate from ...") and the topic cards ("Chakras as Living Systemsa", "The Wandering Nerve and the Heart") are wider than the screen, so the whole page scrolls sideways.',
        steps: `1. Open ${pageUrl('the-wisdom-bridge')} on a phone (390 x 844)
2. Scroll down to the quote and the topic cards
3. Swipe sideways`, expected: 'The page fits the screen; text wraps', actual: 'Page 810 px wide on a 390 px screen; quote and cards cut off', fix: 'Let the quote and the topic cards wrap / shrink on small screens (max-width: 100%).' },
    { id: 'DEF-BK-WB-1', status: 'Fixed (16-Dec-2026)', severity: 'Low', module: 'Book page - Wisdom Bridge', url: pageUrl('the-wisdom-bridge'), tc: 'BK-WB-011', category: 'Content',
        title: 'Wisdom Bridge: topic heading "Chakras as Living Systemsa" (typo)',
        description: 'In the second "Where the nervous system meets the subtle..." section the first topic heading reads "Chakras as Living Systemsa".',
        steps: `1. Open ${pageUrl('the-wisdom-bridge')}\n2. Scroll to the second topic section`, expected: '"Chakras as Living Systems"', actual: '"Chakras as Living Systemsa"', fix: 'Correct the heading in the CMS.' },
    { id: 'DEF-BK-WB-2', status: 'Fixed (16-Dec-2026)', severity: 'High', module: 'Book page - Wisdom Bridge', url: pageUrl('the-wisdom-bridge'), tc: 'BK-WB-012', category: 'Content',
        title: 'Wisdom Bridge page contradicts itself: the cover, tab title and books list describe the parenting book, the page text describes a chakra / neuroscience book',
        description: 'The Wisdom Bridge is Daaji\'s parenting book: the cover on the page reads "Nine Principles to a Life that Embraces the Heart of Your Longing", the tab title is "The Wisdom Bridge by Daaji | Parenting & Child Development" and the books list says "nine principles to guide you ... to live a life that inspires your children". ' +
            'The page text, however, is about the subtle body: subtitle "Mapping the Subtle Body, from Chakra to Cortex", introduction on chakras and nadis, and two sections "Where the nervous system meets the subtle..." (Chakras as Living Systems, The Wandering Nerve and the Heart, Pranahuti) - the themes of Spiritual Anatomy.',
        steps: `1. Open ${pageUrl('the-wisdom-bridge')}
2. Compare the cover / tab title with the subtitle, introduction and the sections below`, expected: 'All the page text describes The Wisdom Bridge (parenting, the nine principles)', actual: 'Subtitle, introduction and sections describe a chakra / neuroscience book', fix: 'Replace the subtitle, introduction and the two sections with the Wisdom Bridge content.' },
];

const defects2 = [
    { id: 'DEF-BK-WB-4', severity: 'Medium', module: 'Book page - Wisdom Bridge', url: pageUrl('the-wisdom-bridge'), tc: 'BK-WB-005', category: 'Broken link',
        title: 'Wisdom Bridge "Get Your Copy Today": the HFN Life logo opens a "Page not found" (404) page on hfnlife.com',
        description: 'Under "Get Your Copy Today" the HFN Life logo links to https://hfnlife.com/products/the-wisdom-bridge-english-%20ebook?_pos=4&amp;_sid=2cb9f5c9c&amp;_ss=r - the product name contains a stray space ("english- ebook") and the address contains "&amp;" (HTML-escaped). hfnlife.com answers 404 "Page not found", so the reader cannot buy the book there. All other HFN Life book links on the books site work (HTTP 200). (Until 11-Dec-2026 the logo linked to "#".)',
        steps: `1. Open ${pageUrl('the-wisdom-bridge')}
2. Under "Get Your Copy Today" click the HFN Life logo`, expected: 'The Wisdom Bridge product page opens on hfnlife.com in a new tab',
        actual: 'hfnlife.com "Page not found" (HTTP 404)', fix: 'Correct the HFN Life product address in the CMS (remove the space, use & instead of &amp;).' },
    { id: 'DEF-BK-PRV-1', severity: 'Low', module: 'Preview', url: BASE, tc: 'BK-PRV-101', category: 'Usability / Accessibility',
        title: 'Preview reader cannot be closed with the Escape key or by clicking the dimmed background - only its Close button works',
        description: 'The Preview reader is a full-screen dialog over a dimmed page. Pressing Escape or clicking outside the reader does nothing; keyboard users must find the Close button. Common dialog behaviour (and WAI-ARIA dialog practice) is to close on Escape.',
        steps: `1. Open ${BASE}
2. Click Preview on any book
3. Press Escape
4. Click the dimmed background`, expected: 'The reader closes', actual: 'Nothing happens', fix: 'Close the reader on Escape and on a click on the overlay; give it role="dialog" and move focus to it.' },
];
defects.push(...defects2);

const observations = [
    { id: 'OBS-BK-1', type: 'Consistency', module: 'Books list', url: BASE, title: 'The buy button is worded three ways on the list: "Order Now" (6 books), "Buy Now" (The Heartfulness Way Book 2) and "Buy now" (Holy Tirthankars, The Power of Paradox).', tc: 'BK-LIST-008', owner: 'Content team' },
    { id: 'OBS-BK-2', type: 'Content', module: 'Books list', url: BASE, title: 'Dharma and Ashtavakra Mahagita show "0 Ratings" for Amazon and Goodreads (The Heart of Jainism: 0 on Goodreads) - empty stars on new books; consider hiding the rows until there are ratings.', tc: 'BK-LIST-006', owner: 'Content team' },
    { id: 'OBS-BK-3', type: 'Usability', module: 'Preview', url: BASE, title: 'While a Preview PDF loads, the counter shows "Page 1 of 1" for a moment before the real page count (e.g. "Page 1 of 13"); the reader has no loading indicator.', tc: 'BK-PRV-101', owner: 'Dev team' },
    { id: 'OBS-BK-4', type: 'Content', module: 'Books list', url: BASE, title: 'The Heart of Jainism "Order Now" address starts with a space (" https://amzn.in/d/0cLbbIu7") and, unlike the other buy buttons, has no new-tab icon - browsers tolerate the space but it is a data-entry slip.', tc: 'BK-ORD-HJ', owner: 'Content team' },
    { id: 'OBS-BK-5', type: 'Consistency', module: 'Know More', url: BASE, title: 'Spiritual Anatomy has no page on the Books app: its Know More, cover and title open heartfulness.org/spiritual-anatomy (production) in a new tab, while the other books open their page in the same tab.', tc: 'BK-KM-SA', owner: 'Content team' },
    { id: 'OBS-BK-6', type: 'Environment', module: 'Book pages', url: pageUrl('dharma'), title: '"Continue your journey with Daaji" cards and in-text links on STAGING book pages point to PRODUCTION (https://heartfulness.org/books/...), while the books list opens the staging pages.', tc: 'BK-DH-007', owner: 'Content team' },
    { id: 'OBS-BK-7', type: 'Scope', module: 'Books', url: BASE, title: 'Scope: header and footer are not automated. Order / Buy Now and the Amazon / HFN Life links are clicked and the store page they open is checked (user, 11-Dec-2026); Audible, Flipkart, social media and PDF links are checked by address only. Nothing is done on the store pages (manual case BK-MAN-001).', tc: 'BK-MAN-001', owner: 'QA' },
    { id: 'OBS-BK-9', type: 'Content', module: 'Book page - Ashtavakra Mahagita', url: pageUrl('ashtavakra-mahagita'), title: 'Ashtavakra Mahagita: Order Now goes to HFN Life, but the Amazon logo under "Get Your Copy Today" opens amazon.in/dp/8169464536 titled "Five Prescriptions for the Soul from the Ashtavakra Mahagita" - please confirm this is the same book / edition.', tc: 'BK-AM-005', owner: 'Content team' },
    { id: 'OBS-BK-8', type: 'Environment', module: 'Books list', url: BASE, title: 'The hero "Know More" button of the STAGING books list goes to PRODUCTION heartfulness.org/in-en/ (and its link text for screen readers is "Heartfulness practices").', tc: 'BK-LIST-002', owner: 'Content team' },
];

// ---------- The Heartfulness Way page (own specs in the-heartfulness-way/) ----------
Object.assign(cases, THW.cases);
defects.push(...THW.defects);
observations.push(...THW.observations);

const fieldValidations = []; // no forms

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BOOKS, STORE, PAGE_BOOKS, BASE, SITE, AMAZON, AUDIBLE, pageUrl, T, KD };
