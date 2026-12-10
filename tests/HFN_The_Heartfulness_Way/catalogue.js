// HFN Books - "The Heartfulness Way" book page (https://awsstaging.heartfulness.org/books/the-heartfulness-way)
// ONE catalogue for the automation suite AND the QA workbooks:
//   * the specs take every scenario title (T(id)) and every known-defect text (KD(id)) from here
//   * scripts/Heartfulness.org/build_app_reports.py builds Test Scenarios / Manual Test Cases / Issue Log from it
// Verified against the live QA/staging site on 09-Dec-2026.
//
// Agreed with the tester (09-Dec-2026):
//   * header and footer are NOT automated (covered by the Heartfulness.org suites).
//   * every pagination control is checked: both carousels (Endorsement, Continue your journey with Daaji) -
//     arrows and every dot, on desktop and on a phone.
//   * "Continue your journey with Daaji" book links: clicked, the new tab's URL is checked and the tab closed -
//     the book pages themselves are not tested. Same for every other link to another page / site.

const BASE = (process.env.THW_URL || 'https://awsstaging.heartfulness.org/books/the-heartfulness-way').replace(/\/$/, '');
const PAGE = BASE;
const HOST = new URL(BASE).host;

/** Book being sold - used by Order Now / Amazon / share. */
const BOOK = {
    title: 'The Heartfulness Way',
    subtitle: 'Heart-Based Meditations for Spiritual Transformation',
    pageTitle: 'The Heartfulness Way by Daaji & Joshua Pollock',
    amazon: /amazon\.in\/.*Heartfulness-Way.*\/dp\/9393986304/,
};
const PRACTICES = ['Relaxation', 'Meditation', 'Cleaning', 'Prayer'];
const TOPICS = ['Demystifying Meditation', "A Student's Own Journey", 'Yogic Transmission (Pranahuti)', 'Living the Practice', 'Science and Spirit in Dialogue'];
const DAAJI_SOCIAL = [['Facebook', /facebook\.com\/kamleshdaaji/], ['X', /(x|twitter)\.com\/kamleshdaaji/], ['LinkedIn', /linkedin\.com\/in\/kamleshdaaji/], ['Instagram', /instagram\.com\/kamleshdaaji/]];
/** Carousel headings (the section is found from its heading). */
const SEC = { endorsement: 'Endorsement', journey: 'Continue your journey with Daaji' };

const app = {
    code: 'thw',
    name: 'HFN Books - The Heartfulness Way',
    prefix: 'HFN_The_Heartfulness_Way',
    docsDir: 'HFN_The_Heartfulness_Way',
    base: PAGE,
    env: 'QA / Staging',
    pre: 'Browser open (desktop 1280 x 800 unless the scenario says phone); QA site reachable; book page opened',
    scope: 'The Heartfulness Way book page: book details, Order Now, Get Your Copy Today sellers, share, the four practices, video, quote, ' +
        'About the Author (Daaji and co-author Joshua Pollock with social links and other books), Three conversations, Book 2 / Explore More, ' +
        'Endorsement carousel and Continue your journey with Daaji carousel - every arrow and dot on desktop and phone, every book and audio link (new-tab URL only), SEO, page health, phone layout. ' +
        'Out of scope (agreed 09-Dec-2026): header and footer, the book / seller / social pages opened in new tabs (URL checked, tab closed), buying the book.',
    run: 'npx playwright test tests/HFN_The_Heartfulness_Way --project=chromium --workers=4 --retries=1  -  or: npm run test:hfn-thw',
    report: 'npm run report:hfn-thw',
};

const cases = {};
/** Register a scenario. o: { module, feature, url, steps, data, expected, type, priority, newTab, spec, manual } */
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || PAGE, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '',
        manual: !!o.manual, pre: o.pre };
    if (!o.pre) delete cases[id].pre;
}

// ---------- 01 Book details and buying ----------
const BK = '01_Book.spec.js';
add('THW-BOOK-001', 'Book page opens with the book cover, title, subtitle, introduction and author line', { module: 'Book details', feature: 'Hero', spec: BK, priority: 'P1',
    steps: `1. Open ${PAGE}`, expected: `HTTP 200; H1 "${BOOK.title}"; subtitle "${BOOK.subtitle}"; introduction text; "By Kamlesh D. Patel (Daaji) ..."; cover image loaded` });
add('THW-BOOK-002', 'Order Now opens the book on Amazon in a new tab (URL only - tab closed)', { module: 'Book details', feature: 'Order Now', spec: BK, type: 'Navigation', priority: 'P1', newTab: 'amazon.in - The Heartfulness Way (dp/9393986304)',
    steps: '1. Click Order Now', expected: 'New tab on amazon.in/.../dp/9393986304; the book page stays open' });
add('THW-BOOK-003', 'Formats line under Order Now reads correctly', { module: 'Book details', feature: 'Formats', spec: BK, type: 'Content', priority: 'P3',
    steps: '1. Read the line under Order Now', expected: 'Correct English, e.g. "Hardcover and Kindle editions available" (DEF-THW-TXT-2)' });
add('THW-BOOK-004', 'Get Your Copy Today: Amazon, Flipkart and hfnlife logos each open their store in a new tab', { module: 'Book details', feature: 'Sellers', spec: BK, type: 'Navigation', priority: 'P1', newTab: 'amazon.in (book) / flipkart.com / hfnlife.com',
    steps: '1. Click the Amazon logo\n2. Click the Flipkart logo\n3. Click the hfnlife logo', expected: 'Each logo opens its store in a new tab (URL only - tab closed); no logo is a dead "#" link (DEF-THW-LINK-1)' });
add('THW-BOOK-005', 'Share button shares this book page (title, text and the page URL)', { module: 'Book details', feature: 'Share', spec: BK, priority: 'P2',
    data: 'navigator.share recorded (nothing is really shared)', steps: '1. Click the share icon next to Order Now', expected: `Share sheet with title "${BOOK.title}" and url = ${PAGE} (not the Amazon link - DEF-THW-SHARE-1)` });
add('THW-BOOK-006', 'Share works in a browser without the Web Share API (desktop Chrome / Firefox): copy link or share menu', { module: 'Book details', feature: 'Share', spec: BK, priority: 'P2',
    steps: '1. Browser without navigator.share\n2. Click the share icon', expected: 'A share menu or "link copied" message (DEF-THW-SHARE-2: nothing happens)' });

// ---------- 02 Page content ----------
const CT = '02_Content.spec.js';
add('THW-CNT-001', '"A method, not a mystery": the four practices Relaxation, Meditation, Cleaning and Prayer, each with a description', { module: 'Content', feature: 'Practices', spec: CT, type: 'Content',
    steps: '1. Scroll to "A method, not a mystery"', expected: `Section title and subtitle; cards ${PRACTICES.join(', ')} each with text; spelling correct (DEF-THW-TXT-1 "SPrayer")` });
add('THW-CNT-002', 'Video: clicking the "Play video" thumbnail plays the book video', { module: 'Content', feature: 'Video', spec: CT, priority: 'P1',
    steps: '1. Scroll to "A teacher, a student, and a seeker\'s journey inward"\n2. Click the video thumbnail (play button)', expected: 'The video starts (player / iframe shown) next to the section text (DEF-THW-VID-1: nothing happens)' });
add('THW-CNT-003', 'Quote of Daaji with its attribution and matching quotation marks', { module: 'Content', feature: 'Quote', spec: CT, type: 'Content', priority: 'P3',
    steps: '1. Scroll to the quote', expected: '"Meditation is not something we do - it is a state we allow the heart to reveal." - Kamlesh D. Patel (Daaji); opening and closing marks correct (DEF-THW-TXT-3)' });
add('THW-CNT-004', 'About the Author: Daaji photo, name, roles, biography, and Facebook / X / LinkedIn / Instagram each opening in a new tab', { module: 'About the Author', feature: 'Daaji', spec: CT, type: 'Navigation', newTab: 'facebook / x / linkedin / instagram .com/kamleshdaaji',
    steps: '1. Scroll to About the Author\n2. Click each social icon', expected: 'Photo loaded; "Kamlesh D. Patel"; roles; 3 biography paragraphs; each icon opens the right profile in a new tab (URL only - tab closed)' });
add('THW-CNT-005', 'Co-author Joshua Pollock: photo, role, biography and working "Follow" social links', { module: 'About the Author', feature: 'Joshua Pollock', spec: CT,
    steps: '1. Scroll to Joshua Pollock\n2. Check the Follow icons', expected: 'Photo loaded; role "Heartfulness Trainer & Practitioner, United States"; biography; every Follow icon is a link with a profile URL and a proper alt text (DEF-THW-AUTH-1)' });
add('THW-CNT-006', '"Other books" under the co-author are by the right author and open the right book pages', { module: 'About the Author', feature: 'Other books', spec: CT, type: 'Content',
    steps: '1. Read "Other books by ..." under Joshua Pollock\n2. Check each book link', expected: 'Author is Joshua Pollock; each link points to that book\'s page and the page exists (DEF-THW-AUTH-2)' });
add('THW-CNT-007', '"Three conversations, one journey inward": the five themes each with a description', { module: 'Content', feature: 'Three conversations', spec: CT, type: 'Content', priority: 'P3',
    steps: '1. Scroll to "Three conversations, one journey inward"', expected: `${TOPICS.join(', ')} - each with text` });
add('THW-CNT-008', 'The Heartfulness Way Book 2: cover, title, text, and Explore More opening the Book 2 page in a new tab (URL only)', { module: 'Content', feature: 'Book 2', spec: CT, type: 'Navigation', newTab: '/books/the-heartfulness-way-book',
    steps: '1. Scroll to "The Heartfulness Way Book 2"\n2. Click Explore More', expected: 'Cover loaded, title, tagline, 2 paragraphs; new tab .../books/the-heartfulness-way-book (tab closed)' });

// ---------- 03 Carousels (pagination) ----------
const CR = '03_Carousels.spec.js';
add('THW-END-001', 'Endorsement cards: photo, name, role and quote for every endorser', { module: 'Endorsement', feature: 'Cards', spec: CR, type: 'Content',
    steps: '1. Scroll to Endorsement\n2. Read every card (all slides)', expected: 'Every card: photo loaded, name, role, quote in quotation marks' });
add('THW-END-002', 'Endorsement paging: -> moves one card at a time to the last card, <- moves back, the active dot follows', { module: 'Endorsement', feature: 'Pagination - arrows', spec: CR, priority: 'P1',
    data: 'Desktop: 4 endorsers, 3 visible', steps: '1. Click -> until the last card is shown\n2. Click <-', expected: 'Each -> shows the next card; the last endorser becomes visible; every endorser is shown; <- returns to the previous position; the active dot matches the position' });
add('THW-END-003', 'Endorsement paging: every dot shows its slide and becomes the active dot', { module: 'Endorsement', feature: 'Pagination - dots', spec: CR, priority: 'P1',
    steps: '1. Click each dot', expected: 'Dot n shows slide n; only dot n is highlighted' });
add('THW-END-004', 'Endorsement arrows are disabled at the ends (like the book carousel)', { module: 'Endorsement', feature: 'Pagination - arrows', spec: CR, priority: 'P3',
    steps: '1. First slide: look at <-\n2. Last slide: look at -> and click it', expected: '<- disabled on the first slide, -> disabled on the last (DEF-THW-CAR-1: both stay enabled, -> does nothing)' });
add('THW-JRN-001', 'Continue your journey with Daaji paging: <- disabled on the first page, -> moves one book at a time to the last book, then disabled; <- moves back', { module: 'Continue your journey', feature: 'Pagination - arrows', spec: CR, priority: 'P1',
    data: 'Desktop: 9 books, 5 visible', steps: '1. Click -> until it is disabled\n2. Click <-', expected: '<- disabled at the start; each -> shows the next book; positions = books - visible + 1 = number of dots; -> disabled on the last; every book shown once at least; <- returns one position' });
add('THW-JRN-002', 'Continue your journey with Daaji paging: every dot shows its position, becomes the active dot and sets the arrows', { module: 'Continue your journey', feature: 'Pagination - dots', spec: CR, priority: 'P1',
    steps: '1. Click each dot (1 to last), then dot 1', expected: 'Dot n shows the books from position n; only dot n highlighted; <- disabled on dot 1, -> disabled on the last dot' });
add('THW-JRN-003', 'Every book card has a cover, a title and a star rating', { module: 'Continue your journey', feature: 'Book cards', spec: CR, type: 'Content',
    steps: '1. Read every card (all positions)', expected: 'Cover loaded; title; rating between 1 and 5 next to the star - no empty / 0 rating (DEF-THW-RAT-1)' });
add('THW-JRN-004', 'Every book cover opens its book page in a new tab (URL only - the book pages are not tested)', { module: 'Continue your journey', feature: 'Book links', spec: CR, type: 'Navigation', priority: 'P1', newTab: '.../books/<book> for each of the books',
    steps: '1. For each book: bring it into view with the arrows, click its cover\n2. Check the new tab URL, close it', expected: 'New tab .../books/<book-slug> matching the book title, on the same site as this page (DEF-THW-LINK-2: 6 books go to production heartfulness.org)' });
add('THW-JRN-005', 'Headphone (audiobook) icons open the audiobook on Audible in a new tab (URL only)', { module: 'Continue your journey', feature: 'Audiobook links', spec: CR, type: 'Navigation', newTab: 'audible.in/pd/<book>-Audiobook/...',
    steps: '1. Click each headphone icon', expected: 'New tab audible.in with the same book (tab closed)' });
add('THW-MOB-001', 'Phone (390 px): page fits the screen; both carousels show one card per slide and every arrow / dot works', { module: 'Phone', feature: 'Pagination - phone', spec: CR, type: 'Responsive', priority: 'P1',
    data: '390 x 844, touch', steps: '1. Open on a phone\n2. Endorsement: -> to the end, dots\n3. Continue your journey: -> to the end, dots', expected: 'No horizontal scroll; 1 card per slide; dots = cards; every card reachable; <- / -> disabled at the ends of the book carousel' });

// ---------- 04 SEO and health ----------
const SE = '04_SeoHealth.spec.js';
add('THW-SEO-001', 'Page title, description, canonical and Open Graph tags describe this book', { module: 'SEO', feature: 'Meta tags', spec: SE, type: 'SEO', priority: 'P3',
    steps: '1. Read <title>, meta description, canonical, og:*', expected: `Title "${BOOK.pageTitle}"; description about the book; canonical = page URL; og:title spelled correctly (DEF-THW-SEO-1 "Daajih")` });
add('THW-HLT-001', 'Page health: no failed request to the site and no JavaScript error while the page loads and is scrolled', { module: 'Health', feature: 'Network', spec: SE, type: 'Non-functional', priority: 'P2',
    steps: '1. Open the page\n2. Scroll to the end', expected: 'No 4xx / 5xx response from the site, no page error (DEF-THW-CFG-1: 404 _next chunk)' });
add('THW-HLT-002', 'All images of the page load (no broken image) and have a text alternative', { module: 'Health', feature: 'Images', spec: SE, type: 'Accessibility', priority: 'P3',
    steps: '1. Scroll to the end\n2. Check every image (header / footer excluded)', expected: 'Every image loaded; every content image has an alt text (social icons: the network name)' });

// ---------- Manual ----------
add('THW-MAN-001', 'Share on a real phone: the system share sheet opens with this book page', { module: 'Book details', feature: 'Share', manual: true, priority: 'P3',
    steps: '1. Open the page on Android / iPhone\n2. Tap share\n3. Choose "Copy" and paste', expected: 'The pasted link is the book page URL (see DEF-THW-SHARE-1)' });

const defects = [
    { id: 'DEF-THW-VID-1', severity: 'High', module: 'Content', url: PAGE, tc: 'THW-CNT-002', category: 'Functional',
        title: 'Video thumbnail ("Play video") does nothing when clicked - the book video cannot be watched',
        description: 'In "A teacher, a student, and a seeker\'s journey inward" the video thumbnail has a play button and aria-label "Play video", but clicking it neither plays a video in the page nor opens one: no iframe / video element appears and no tab opens.',
        steps: `1. Open ${PAGE}\n2. Scroll to "A teacher, a student, and a seeker's journey inward"\n3. Click the play button on the thumbnail`, expected: 'The video plays (embedded player or pop-up)', actual: 'Nothing happens', fix: 'Attach the video URL / player to the thumbnail click.' },
    { id: 'DEF-THW-LINK-1', severity: 'Medium', module: 'Book details', url: PAGE, tc: 'THW-BOOK-004', category: 'Functional',
        title: 'Get Your Copy Today: Flipkart and hfnlife logos are dead links (href "#", not clickable)',
        description: 'Only the Amazon logo opens a store. The Flipkart and hfnlife logos are links to "#" with pointer-events disabled, so the buyer cannot reach those stores although they are shown as places to buy the book.',
        steps: `1. Open ${PAGE}\n2. Click the Flipkart logo, then the hfnlife logo`, expected: 'Each opens the book on that store in a new tab', actual: 'Nothing happens (href="#")', fix: 'Add the Flipkart / hfnlife product links, or hide the logos until they exist.' },
    { id: 'DEF-THW-SHARE-1', severity: 'Medium', module: 'Book details', url: PAGE, tc: 'THW-BOOK-005', category: 'Functional',
        title: 'Share sends the Amazon order link instead of this book page',
        description: 'The share icon calls the Web Share API with title "The Heartfulness Way" and the book introduction, but url = https://www.amazon.in/Heartfulness-Way-.../dp/9393986304/... - the person receiving it never sees the Heartfulness book page.',
        steps: `1. Open ${PAGE} on a phone (or any browser with Web Share)\n2. Tap the share icon next to Order Now\n3. Copy the link`, expected: PAGE, actual: 'Amazon product URL', fix: 'Share window.location.href (or the canonical URL).' },
    { id: 'DEF-THW-SHARE-2', severity: 'Low', module: 'Book details', url: PAGE, tc: 'THW-BOOK-006', category: 'Functional',
        title: 'Share does nothing in browsers without the Web Share API (e.g. desktop Firefox) - no copy-link fallback',
        description: 'When navigator.share is not available, clicking the share icon gives no menu and no "link copied" message.',
        steps: `1. Open ${PAGE} in desktop Firefox\n2. Click the share icon`, expected: 'A share menu or the link copied with a message', actual: 'Nothing happens', fix: 'Fall back to copying the URL (navigator.clipboard) with a toast, or show social share links.' },
    { id: 'DEF-THW-AUTH-1', severity: 'Medium', module: 'About the Author', url: PAGE, tc: 'THW-CNT-005', category: 'Functional',
        title: 'Co-author Joshua Pollock: the 4 "Follow" social icons have no link and broken alt texts ("0undefined" ...)',
        description: 'Under "Follow:" the Facebook, X, LinkedIn and Instagram icons are <a target="_blank"> without href - clicking does nothing. Their alt texts are "0undefined", "1undefined", "2undefined", "3undefined".',
        steps: `1. Open ${PAGE}\n2. Scroll to Joshua Pollock\n3. Click each Follow icon`, expected: 'Each opens Joshua Pollock\'s profile in a new tab; alt = network name', actual: 'Nothing happens; alt "0undefined" ...', fix: 'Fill the co-author social URLs in the CMS (or hide "Follow:" when empty) and use the network name as alt.' },
    { id: 'DEF-THW-AUTH-2', severity: 'Medium', module: 'About the Author', url: PAGE, tc: 'THW-CNT-006', category: 'Content',
        title: '"Other books by B Rathinasabapathy" shown under co-author Joshua Pollock, with links to unrelated pages (2 of them 404)',
        description: 'Below Joshua Pollock\'s biography the page lists "Other books by B Rathinasabapathy: The Secret Crypt, Burton Park, A World of Creativity" - another author\'s data. "The Secret Crypt" links to heartfulness.org/global/the-heartfulness-way (this book), "Burton Park" and "A World of Creativity" both link to www.daaji.org/designing-destiny, which returns 404.',
        steps: `1. Open ${PAGE}\n2. Scroll below Joshua Pollock's biography`, expected: 'Other books by Joshua Pollock (or nothing), each linking to its own existing page', actual: 'Another author\'s name; wrong links; daaji.org/designing-destiny = 404', fix: 'Correct the co-author "other books" content in the CMS.' },
    { id: 'DEF-THW-LINK-2', severity: 'Medium', module: 'Continue your journey', url: PAGE, tc: 'THW-JRN-004', category: 'Configuration',
        title: 'Continue your journey with Daaji: 6 of the 9 book covers open PRODUCTION heartfulness.org from the QA page (3 open QA)',
        description: 'Dharma, Ashtavakra Mahagita, The Heart of Jainism, The Heartfulness Way Book 2, Holy Tirthankar and The Power of Paradox link to https://heartfulness.org/books/..., while Spiritual Anatomy, Wisdom Bridge and Designing Destiny link to awsstaging.heartfulness.org/books/.... "Explore More" (Book 2) also opens production. On QA the links should stay on QA (relative links), so the QA book pages are what gets tested.',
        steps: `1. Open ${PAGE}\n2. Continue your journey with Daaji: click each book cover\n3. Look at the new tab's host`, expected: 'Every book opens on awsstaging.heartfulness.org (same site as the page)', actual: '6 books + Explore More open heartfulness.org (production)', fix: 'Use relative /books/<slug> links (or the environment base URL) in the CMS.' },
    { id: 'DEF-THW-RAT-1', severity: 'Low', module: 'Continue your journey', url: PAGE, tc: 'THW-JRN-003', category: 'Content',
        title: 'Book ratings: Dharma shows a star with no rating and Ashtavakra Mahagita shows "0"',
        description: 'Every book card shows a star and a rating; Dharma\'s rating is empty and Ashtavakra Mahagita\'s is 0, which reads as a 0-star book.',
        steps: `1. Open ${PAGE}\n2. Continue your journey with Daaji: read the rating next to each star`, expected: 'A rating 1-5, or no star when there is no rating', actual: 'Dharma: "", Ashtavakra Mahagita: "0"', fix: 'Fill the ratings or hide the star when the rating is empty / 0.' },
    { id: 'DEF-THW-CAR-1', severity: 'Low', module: 'Endorsement', url: PAGE, tc: 'THW-END-004', category: 'UI',
        title: 'Endorsement carousel: <- and -> are never disabled - at the last card -> stays active but does nothing',
        description: 'The book carousel below disables <- on the first and -> on the last position; the Endorsement carousel keeps both enabled, so on the last card clicking -> does nothing (and <- on the first card does nothing).',
        steps: `1. Open ${PAGE}\n2. Endorsement: click -> until R. Menon is shown, click -> again`, expected: '-> disabled on the last card (as in Continue your journey)', actual: 'Enabled, no effect', fix: 'Bind the disabled state to canScrollPrev / canScrollNext as in the book carousel.' },
    { id: 'DEF-THW-TXT-1', severity: 'Low', module: 'Content', url: PAGE, tc: 'THW-CNT-001', category: 'Content',
        title: 'Practices: the fourth card is titled "SPrayer" instead of "Prayer"',
        description: 'In "A method, not a mystery" the cards read Relaxation, Meditation, Cleaning, SPrayer.',
        steps: `1. Open ${PAGE}\n2. Scroll to "A method, not a mystery"`, expected: 'Prayer', actual: 'SPrayer', fix: 'Correct the title in the CMS.' },
    { id: 'DEF-THW-TXT-2', severity: 'Low', module: 'Book details', url: PAGE, tc: 'THW-BOOK-003', category: 'Content',
        title: 'Formats line reads "Hardcover available, Kindle are available"',
        description: 'Grammar of the line under Order Now.',
        steps: `1. Open ${PAGE}\n2. Read the line under Order Now`, expected: '"Hardcover and Kindle editions available"', actual: '"Hardcover available, Kindle are available"', fix: 'Correct the text in the CMS.' },
    { id: 'DEF-THW-TXT-3', severity: 'Low', module: 'Content', url: PAGE, tc: 'THW-CNT-003', category: 'UI',
        title: 'Quote of Daaji ends with an opening quotation mark (“ ... “)',
        description: 'The quote "Meditation is not something we do - it is a state we allow the heart to reveal." is shown with the opening mark “ at both ends; the closing mark should be ”.',
        steps: `1. Open ${PAGE}\n2. Scroll to the quote`, expected: '“ ... ”', actual: '“ ... “', fix: 'Use ” (or the right glyph / CSS content) for the closing mark.' },
    { id: 'DEF-THW-SEO-1', severity: 'Low', module: 'SEO', url: PAGE, tc: 'THW-SEO-001', category: 'SEO',
        title: 'og:title spells the author "Daajih" ("The Heartfulness Way | Daajih & Joshua Pollock")',
        description: 'The title shown when the page is shared on social media / chat apps misspells Daaji.',
        steps: `1. Open ${PAGE}\n2. View source: meta property="og:title"`, expected: 'The Heartfulness Way | Daaji & Joshua Pollock', actual: 'The Heartfulness Way | Daajih & Joshua Pollock', fix: 'Correct og:title in the CMS / page metadata.' },
    { id: 'DEF-THW-CFG-1', severity: 'Low', module: 'Health', url: PAGE, tc: 'THW-HLT-001', category: 'Configuration',
        title: 'Every load requests 4 missing scripts: /books/_next/static/chunks/... (511-, 795-, 963-, app/page-<hash>.js) return 404',
        description: 'The page asks for JavaScript chunks that are not deployed (stale build reference): 511-0b4cb99dfb519619.js, 795-2deb890a42e10ccf.js, 963-628b40c981cada6e.js and app/page-276c002e7dfd280b.js. The page still renders, but whatever code those chunks hold is missing - possibly the reason the video and the share fallback do nothing.',
        steps: `1. Open ${PAGE} with DevTools > Network\n2. Filter 404`, expected: 'No 404', actual: '4 x 404 GET /books/_next/static/chunks/....js', fix: 'Redeploy so the HTML and the _next/static chunks come from the same build (and purge the CDN cache).' },
];

const observations = [
    { id: 'OBS-THW-1', type: 'Usability', module: 'Continue your journey', url: PAGE, title: 'Book cards show a pointer (hand) cursor over the whole card, but only the cover image is a link - clicking the title or rating does nothing.', tc: 'THW-JRN-004', owner: 'Dev team' },
    { id: 'OBS-THW-2', type: 'Content', module: 'Continue your journey', url: PAGE, title: 'The card title "Holy Tirthankar" differs from the cover "Holy Tirthankars".', tc: 'THW-JRN-003', owner: 'Content team' },
    { id: 'OBS-THW-3', type: 'Content', module: 'Endorsement', url: PAGE, title: 'The Endorsement heading has an empty paragraph under it (space reserved for an introduction that is not filled).', tc: 'THW-END-001', owner: 'Content team' },
    { id: 'OBS-THW-4', type: 'Content', module: 'SEO', url: PAGE, title: 'og:description ("Explore meditation, spiritual growth and inner peace.") differs from the meta description and does not name the book.', tc: 'THW-SEO-001', owner: 'Content team' },
    { id: 'OBS-THW-5', type: 'Scope', module: 'Header / footer', url: PAGE, title: 'Header and footer are not automated here (agreed with the tester) - they are covered by the Heartfulness.org suites.', tc: '-', owner: 'QA' },
];

// No input fields on this page.
const fieldValidations = [];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BASE, PAGE, HOST, BOOK, PRACTICES, TOPICS, DAAJI_SOCIAL, SEC, T, KD };
