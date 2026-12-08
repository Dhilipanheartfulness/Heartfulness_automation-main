// HFN Schools - Heartfulness International School (https://staging.his.edu.in) - ONE catalogue for the automation
// suite AND the QA workbooks (scripts/Heartfulness.org/build_app_reports.py). Verified on staging 04-Dec-2026.

const BASE = (process.env.HIS_URL || 'https://staging.his.edu.in').replace(/\/$/, '');
const u = (p) => BASE + p;

// Header menus: [menu, item, path or URL pattern, kind] - kind: page (same tab) | pdf (new tab) | ext (new tab)
const MENUS = {
    'ABOUT US': [['Founder', '/new-about-the-founder-his/'], ['Vision & Mission', '/vision-and-mission/'], ['Kanha', '/kanha/'], ['Academic Team', '/academic-team/'], ['Practices at HIS', '/practices-at-his/']],
    ADMISSIONS: [['Admission Details', '/admission-details/'], ['Age Criteria', '/age-criteria/'], ['Fee Structure', 'pdf']],
    ACADEMICS: [['School Calendar', '/school-calendar/'], ['Primary School', '/primary-school/'], ['Admissions', 'myclassboard']],
    INFRASTRUCTURE: [['Classrooms', '/classrooms/'], ['Labs', '/labs/'], ['Library', '/library/'], ['Sports Facilities', '/sports-facilities/'], ['NCC', '/ncc/'], ['Arts', '/arts/'], ['Hostel', '/hostel/'], ['Food and Dining', '/food-dining/']],
    'MANDATORY DISCLOSURES': [['Mandatory Disclosure Details', '/mandatory-disclosure-details/'], ['Student Strength', '/student-strength/'], ['Teachers Training Details', '/teachers-training-details/']],
    CAREER: [['Work with Us', '/work-with-us/']],
};
// Inner pages: [code, path, H1, extra] - extra: carousel | faq | pdfs
const PAGES = [
    ['HOME', '/', 'Unique Educational Programs at HIS', 'carousel'],
    ['FND', '/new-about-the-founder-his/', 'About The Founder HIS'],
    ['VIS', '/vision-and-mission/', 'Heartfulness International School'],
    ['KAN', '/kanha/', 'Kanha Shanti Vanam'],
    ['ACT', '/academic-team/', /Teaching Staff Details/],
    ['PRA', '/practices-at-his/', 'Practices at Heartfulness International School'],
    ['ADM', '/admission-details/', 'Admission Details', 'faq'],
    ['AGE', '/age-criteria/', 'Age Criteria'],
    ['CAL', '/school-calendar/', 'School Calendar', 'pdfs'],
    ['PRI', '/primary-school/', 'Primary School'],
    ['CLS', '/classrooms/', 'Classrooms', 'carousel'],
    ['LAB', '/labs/', 'Labs', 'carousel'],
    ['LIB', '/library/', 'Library', 'carousel'],
    ['SPO', '/sports-facilities/', 'Sports Facilities', 'carousel'],
    ['NCC', '/ncc/', 'NCC', 'carousel'],
    ['ART', '/arts/', 'Arts', 'carousel'],
    ['HOS', '/hostel/', 'Hostel', 'faq'],
    ['FOD', '/food-dining/', 'Food & Dining', 'carousel'],
    ['GAL', '/gallery/', 'PHOTO GALLERY'],
    ['MDD', '/mandatory-disclosure-details/', null, 'pdfs'],
    ['STR', '/student-strength/', 'Student Strength'],
    ['TTD', '/teachers-training-details/', 'Teachers Training Details'],
    ['WWU', '/work-with-us/', 'Work with us'],
    ['TRM', '/terms/', 'Terms of Use'],
    ['PRV', '/privacy-policy/', 'Privacy and Cookie Policy', 'faq'],
].map(([code, path, h1, extra]) => ({ code, path, h1, extra, url: u(path), name: code === 'HOME' ? 'Home' : path.replace(/\//g, '').replace(/-/g, ' ') }));

const app = {
    code: 'his',
    name: 'HFN Schools - Heartfulness International School (HIS)',
    prefix: 'HFN_Schools',
    docsDir: 'HFN_Schools',
    base: BASE,
    env: 'Staging',
    pre: 'Browser open; staging site reachable; no login (the site has no sign-in)',
    scope: 'Home (pop-up, What\'s new, programs, contact), every header menu item, all 25 pages, footer, FAQ accordions, carousels, ' +
        'PDF documents (mandatory disclosures, calendar, fee structure), the 5-step "Work with Us" teacher application with full field validation ' +
        '(NEVER submitted - every non-GET request is blocked), link health, SEO, console errors, mobile layout. ' +
        'Out of scope: the external MyClassboard admission form (link only).',
    run: 'npm run test:hfn-schools   (= npx playwright test tests/HFN_Schools --project=chromium --workers=2 --retries=1)',
    report: 'npm run report:hfn-schools',
};

const cases = {};
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || u('/'), steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '' };
}

// ---------- 01 Header ----------
const HS = '01_Header.spec.js';
add('HIS-HDR-001', 'Header shows the school logo, CBSE affiliation line, Contact Us, social icons and the 7 menus', { module: 'Header', feature: 'Header layout', spec: HS, type: 'UI', priority: 'P1',
    steps: '1. Open the home page\n2. Close the admission pop-up\n3. Inspect the header', expected: 'Logo, "CBSE Affiliation Number – 3630424", Contact Us, Facebook / Instagram / Twitter / LinkedIn, ABOUT US, ADMISSIONS, ACADEMICS, INFRASTRUCTURE, GALLERY, MANDATORY DISCLOSURES, CAREER' });
add('HIS-HDR-002', 'Logo opens the home page from an inner page', { module: 'Header', feature: 'Logo', spec: HS, type: 'Navigation', priority: 'P1', url: u('/labs/'),
    steps: '1. Open /labs/\n2. Click the logo', expected: 'Home page opens' });
add('HIS-HDR-003', 'Contact Us scrolls to the contact section of the home page', { module: 'Header', feature: 'Contact Us', spec: HS, type: 'Navigation',
    steps: '1. Click Contact Us', expected: 'URL ends with #contact_us and the school e-mail addresses are in view' });
add('HIS-HDR-004', 'Header social icons point to the school\'s Facebook, Instagram, Twitter and LinkedIn and open in a new tab', { module: 'Header', feature: 'Social icons', spec: HS, newTab: 'facebook / instagram / twitter / linkedin',
    steps: '1. Check each header social icon', expected: 'Correct account URLs (no stray spaces), target _blank' });
let n = 5;
for (const [menu, items] of Object.entries(MENUS)) {
    add(`HIS-HDR-${String(n++).padStart(3, '0')}`, `${menu} menu (hover) lists ${items.map((i) => i[0]).join(', ')}`, { module: 'Header', feature: `${menu} menu`, spec: HS,
        steps: `1. Hover ${menu}`, expected: 'Dropdown shows every item' });
    for (const [item, target] of items) {
        const isPage = target.startsWith('/');
        add(`HIS-HDR-${String(n++).padStart(3, '0')}`, `${menu} > ${item} ${isPage ? `opens ${target}` : target === 'pdf' ? 'opens the PDF in a new tab' : 'opens the online admission form (MyClassboard) in a new tab'}`, {
            module: 'Header', feature: `${menu} menu`, spec: HS, type: 'Navigation', priority: 'P1', newTab: isPage ? '' : (target === 'pdf' ? 'Fee Structure PDF' : 'thlc.myclassboard.com'),
            steps: `1. Hover ${menu}\n2. Click "${item}"`, expected: isPage ? `Page ${target} opens with its heading` : 'New tab opens; the file / form responds' });
    }
}
const MDD_PDFS = n; // mandatory-disclosure PDFs in the header
add(`HIS-HDR-${String(n++).padStart(3, '0')}`, 'MANDATORY DISCLOSURES: every PDF item (Managing Committee, NOC, State Approval, Trust / Building / Fire / Sanitary / Land / Self certificates, CBSE annexure and affiliation, POSH/POCSO/PTA, text books, annual report) opens in a new tab and is a PDF', {
    module: 'Header', feature: 'MANDATORY DISCLOSURES menu', spec: HS, priority: 'P1', newTab: '14 disclosure PDFs', steps: '1. Open MANDATORY DISCLOSURES\n2. Click every PDF item (also any new PDF item the live menu shows)\n3. Check the new tab and the file', expected: 'Each click opens that PDF in a new tab; HTTP 200; file starts with %PDF' });
add(`HIS-HDR-${String(n++).padStart(3, '0')}`, 'GALLERY opens the photo gallery (same tab)', { module: 'Header', feature: 'GALLERY', spec: HS, type: 'Navigation', steps: '1. Click GALLERY', expected: '/gallery/ opens with "PHOTO GALLERY"' });

// ---------- 02 Home ----------
const HM = '02_Home.spec.js';
add('HIS-HOME-001', 'Home loads (HTTP 200) with the tab title "Heartfulness International School"', { module: 'Home', feature: 'Page load', spec: HM, type: 'Smoke', priority: 'P1', steps: '1. Open the home page', expected: 'HTTP 200; title "Heartfulness International School"' });
add('HIS-HOME-002', 'Admission pop-up appears on load and its banner links to Admission Details', { module: 'Home', feature: 'Admission pop-up', spec: HM, priority: 'P1', steps: '1. Open the home page\n2. Inspect the pop-up', expected: 'Pop-up "Click here to apply now" is shown; its link goes to /admission-details/' });
add('HIS-HOME-003', 'Admission pop-up closes with the X button and stays closed', { module: 'Home', feature: 'Admission pop-up', spec: HM, steps: '1. Click X on the pop-up', expected: 'Pop-up disappears; page is usable' });
add('HIS-HOME-004', 'School banner shows "Heartfulness International School", the motto quote and "A School of Inquiring Minds and Open Hearts"', { module: 'Home', feature: 'Banner', spec: HM, type: 'UI', steps: '1. Read the banner', expected: 'Texts are shown' });
add('HIS-HOME-005', 'What\'s new (calendar) cards each link to a real page', { module: 'Home', feature: 'What\'s new', spec: HM, priority: 'P1', steps: '1. Read every calendar card link', expected: 'No card links to "null" / "#"; each target responds' });
add('HIS-HOME-006', 'What\'s new cards show a date (day + month) and a title', { module: 'Home', feature: 'What\'s new', spec: HM, type: 'UI', steps: '1. Read the cards', expected: 'Every card has "DD Mon" and a heading' });
add('HIS-HOME-007', 'Unique Educational Programs: Brighter Minds / Active Farming / Gitopadesh Curriculum / Values Education each show their own content', { module: 'Home', feature: 'Programs', spec: HM, priority: 'P1', steps: '1. Click each program tab', expected: 'The program text changes to the selected program' });
add('HIS-HOME-008', 'Classrooms and Labs "Know More" open their pages', { module: 'Home', feature: 'Infrastructure teasers', spec: HM, type: 'Navigation', steps: '1. Click Know More (Classrooms)\n2. Back\n3. Click Know More (Labs)', expected: '/classrooms/ and /labs/ open' });
add('HIS-HOME-009', 'Contact section lists the 4 school e-mail addresses (mailto) and 3 phone numbers (tel)', { module: 'Home', feature: 'Contact', spec: HM, steps: '1. Scroll to Contact Us', expected: 'frontoffice / admissions / principal / school.admin @kan.his.edu.in as mailto links; 3 tel: links matching their text' });
add('HIS-HOME-010', 'Home carousel dots move between slides', { module: 'Home', feature: 'Carousel', spec: HM, type: 'UI', steps: '1. Click "Go to slide 2"', expected: 'Carousel moves' });
add('HIS-HOME-011', '"Click here to apply now" in the admission pop-up opens Admission Details in a new tab', { module: 'Home', feature: 'Admission pop-up', spec: HM, type: 'Navigation', steps: '1. Open the home page\n2. Click "Click here to apply now" in the pop-up', expected: '/admission-details/ opens in a new tab' });

// ---------- 03 Pages ----------
const PS = '03_Pages.spec.js';
for (const p of PAGES.filter((x) => x.code !== 'HOME')) {
    add(`HIS-${p.code}-001`, `${p.path} loads (HTTP 200) with ${p.h1 ? `the heading "${String(p.h1).replace(/^\/|\/$/g, '')}"` : 'its content'} and a browser-tab title`, { module: 'Pages', feature: p.path, url: p.url, spec: PS, type: 'Smoke', priority: 'P1',
        steps: `1. Open ${p.url}`, expected: 'HTTP 200; H1 shown; document title not empty' });
    add(`HIS-${p.code}-002`, `${p.path}: all images load`, { module: 'Pages', feature: p.path, url: p.url, spec: PS, type: 'UI', steps: '1. Scroll the page\n2. Check every image', expected: 'No broken image' });
    if (p.extra === 'carousel') add(`HIS-${p.code}-003`, `${p.path}: photo carousel dots move between slides`, { module: 'Pages', feature: p.path, url: p.url, spec: PS, type: 'UI', steps: '1. Click "Go to slide 2"', expected: 'Carousel moves' });
    if (p.extra === 'faq') add(`HIS-${p.code}-003`, `${p.path}: every FAQ / accordion question expands to show its answer`, { module: 'Pages', feature: p.path, url: p.url, spec: PS, steps: '1. Click each question', expected: 'The answer opens (aria-expanded true, text shown)' });
}
add('HIS-ADM-004', 'Admission Details: "Click Here to Apply now" opens the online application (MyClassboard) in a new tab', { module: 'Pages', feature: '/admission-details/', url: u('/admission-details/'), spec: PS, priority: 'P1', newTab: 'thlc.myclassboard.com/OnlineApplicationForm',
    steps: '1. Click "Click Here to Apply now"\n2. Check the new tab, close it', expected: 'New tab opens the MyClassboard application form' });
add('HIS-ADM-005', 'Admission Details: the FAQ category dropdown (Admission & Eligibility ... Documents & Compliance) switches the questions', { module: 'Pages', feature: '/admission-details/', url: u('/admission-details/'), spec: PS,
    data: 'Admission & Eligibility, Academics & Curriculum, Fees & Payments, Infrastructure Transport & Facilities, Communication & Support, Documents & Compliance', steps: '1. Pick each category', expected: 'The question list changes' });
add('HIS-CAL-003', 'School Calendar: "Cluster 1 and 2" and "Cluster 3 and 4" open their calendar PDFs in a new tab', { module: 'Pages', feature: '/school-calendar/', url: u('/school-calendar/'), spec: PS, newTab: 'calendar PDF',
    steps: '1. Click "Cluster 1 and 2"\n2. Click "Cluster 3 and 4"\n3. Check each new tab and file', expected: 'Each click opens the calendar PDF in a new tab; HTTP 200 PDF' });
add('HIS-KAN-003', 'Kanha: Get Directions opens Google Maps and every KNOW MORE / EXPERIENCE link opens the Kanha service page', { module: 'Pages', feature: '/kanha/', url: u('/kanha/'), spec: PS,
    steps: '1. Check Get Directions\n2. Check every KNOW MORE / EXPERIENCE link', expected: 'Real URLs (no "#"), target _blank' });
add('HIS-PRA-003', 'Practices at HIS: both "know more.." links open the Heartfulness pages in a new tab', { module: 'Pages', feature: '/practices-at-his/', url: u('/practices-at-his/'), spec: PS, newTab: 'heartfulnessmagazine.com / heartfulness.org',
    steps: '1. Check each know more link', expected: 'target _blank; HTTP 200' });
add('HIS-GAL-003', 'Gallery: event albums (e.g. Independence Day, Investiture Ceremony) and the Videos section are shown; previous / next buttons move the album', { module: 'Pages', feature: '/gallery/', url: u('/gallery/'), spec: PS,
    steps: '1. Read the album headings\n2. Click Go to next slide / previous slide', expected: 'At least 5 albums + Videos; the album moves' });
add('HIS-MDD-003', 'Mandatory Disclosure Details: every "View" document opens in a new tab and is a PDF', { module: 'Pages', feature: '/mandatory-disclosure-details/', url: u('/mandatory-disclosure-details/'), spec: PS, priority: 'P1', newTab: 'disclosure PDFs',
    steps: '1. Click every View link\n2. Check each new tab and file', expected: 'Every document opens in a new tab, HTTP 200, %PDF (TC = Drive folder, calendar = calendar page); no View link back to the same page' });
add('HIS-TRM-002b', 'Terms: the webmaster e-mail link opens the address that is shown', { module: 'Pages', feature: '/terms/', url: u('/terms/'), spec: PS,
    steps: '1. Read the "webmaster@heartfulness.org" link', expected: 'mailto:webmaster@heartfulness.org' });

// ---------- 04 Footer ----------
const FS = '04_Footer.spec.js';
add('HIS-FTR-001', 'Footer social links (LinkedIn, Facebook, Instagram, Twitter, YouTube) point to the school accounts and open in a new tab', { module: 'Footer', feature: 'Social', spec: FS, newTab: 'linkedin / facebook / instagram / twitter / youtube',
    steps: '1. Check every footer social link', expected: 'Correct URL, target _blank' });
add('HIS-FTR-002', 'Footer app badges open the Heartfulness app link in a new tab', { module: 'Footer', feature: 'App badges', spec: FS, newTab: 'heartfulness.app.link', steps: '1. Click an app badge', expected: 'New tab opens heartfulness.app.link' });
add('HIS-FTR-003', 'Footer Terms opens /terms/', { module: 'Footer', feature: 'Legal', spec: FS, type: 'Navigation', steps: '1. Click Terms', expected: '/terms/ with "Terms of Use"' });
add('HIS-FTR-004', 'Footer Privacy opens /privacy-policy/', { module: 'Footer', feature: 'Legal', spec: FS, type: 'Navigation', steps: '1. Click Privacy', expected: '/privacy-policy/ with "Privacy and Cookie Policy"' });

// ---------- 05 Work with Us (teacher application) ----------
const WS = '05_WorkWithUs.spec.js';
const W = { module: 'Work with Us', url: u('/work-with-us/'), spec: WS };
add('HIS-WWU-101', 'Work with Us shows the 5-step application: BASIC INFO, QUALIFICATION INFO, WORK EXPERIENCE, GENERAL INFO, TERMS & DECLARATION', { ...W, feature: 'Stepper', type: 'UI', priority: 'P1', steps: '1. Open /work-with-us/', expected: 'The 5 steps and NEXT are shown' });
add('HIS-WWU-102', 'Step 1: NEXT with every field empty shows "This field is required." under every mandatory field and "Please fill out all required fields before proceeding."', { ...W, feature: 'Step 1 - required', priority: 'P1', steps: '1. Click NEXT without filling anything', expected: '19 required messages + the summary message; the step does not change' });
add('HIS-WWU-103', 'Step 1: Name accepts letters only - "Test123", "12345", "@@##" show "Enter alphabets only"', { ...W, feature: 'Name', data: 'Test123, 12345, @@##', steps: '1. Type each value in Name\n2. Click NEXT', expected: '"Enter alphabets only"' });
add('HIS-WWU-104', 'Step 1: Name accepts real names with a space, hyphen, apostrophe or initial (Mary-Ann O\'Neil, K. Ramesh)', { ...W, feature: 'Name', data: "Testqa Kumar, Mary-Ann O'Neil, K. Ramesh", steps: '1. Type each name\n2. Click NEXT', expected: 'No error under Name' });
add('HIS-WWU-105', 'Step 1: Email rejects "abc", "abc@", "abc@x" with "Enter valid Email." and accepts qa.test@example.com', { ...W, feature: 'Email', data: 'abc, abc@, abc@x, qa.test@example.com', steps: '1. Type each value\n2. Click NEXT', expected: 'Invalid: "Enter valid Email."; valid: no e-mail error' });
add('HIS-WWU-106', 'Step 1: Phone rejects "123", "abcdefghij", 14 digits with "Enter valid Phone Number" and accepts 9876543210', { ...W, feature: 'Phone', data: '123, abcdefghij, 98765432101234, 9876543210', steps: '1. Type each value\n2. Click NEXT', expected: 'Invalid: "Enter valid Phone Number"; valid: no phone error' });
add('HIS-WWU-107', 'Step 1: Aadhaar rejects "1234", "abcd", 13 digits with "Enter valid Aadhaar Number" and accepts a 12-digit number', { ...W, feature: 'Aadhaar', data: '1234, abcd, 1234567890123, 234567890123', steps: '1. Type each value\n2. Click NEXT', expected: 'Invalid: "Enter valid Aadhaar Number"; valid: no error' });
add('HIS-WWU-108', 'Step 1: Nationality and Mother Tongue reject digits with "Enter alphabets only"', { ...W, feature: 'Nationality / Mother tongue', data: '1234, 99', steps: '1. Type digits\n2. Click NEXT', expected: '"Enter alphabets only" under both' });
add('HIS-WWU-109', 'Step 1: Zip / Postal code rejects letters ("abc")', { ...W, feature: 'Zip code', data: 'abc', steps: '1. Type abc in Zip\n2. Click NEXT', expected: 'An error under Zip / Postal code' });
add('HIS-WWU-110', 'Step 1: City rejects digits ("123")', { ...W, feature: 'City', data: '123', steps: '1. Type 123 in City\n2. Click NEXT', expected: 'An error under City' });
add('HIS-WWU-111', 'Step 1: Blood Group accepts only a real blood group (rejects "ZZ9")', { ...W, feature: 'Blood group', data: 'ZZ9', steps: '1. Type ZZ9\n2. Click NEXT', expected: 'An error under Blood Group (or a dropdown of A+ ... O-)' });
add('HIS-WWU-112', 'Step 1: Date of Birth opens a calendar and accepts a typed date (dd-mm-yyyy)', { ...W, feature: 'Date of Birth', data: '15-01-1990', steps: '1. Click Date of Birth\n2. Type 01/15/1990, Enter', expected: 'Calendar opens; field shows 15-01-1990' });
add('HIS-WWU-113', 'Step 1: Date of Birth rejects an applicant who is a child (age 5)', { ...W, feature: 'Date of Birth', data: '15-01-(this year - 5)', steps: '1. Type 01/15/<this year - 5>, Enter\n2. Click NEXT', expected: 'An error under Date of Birth (applicant must be an adult); recent dates not selectable' });
add('HIS-WWU-114', 'Step 1: dropdowns list their options (Post applied for, Work as, Work Type, Gender, Country)', { ...W, feature: 'Dropdowns', type: 'UI', data: 'K.G / Lower Primary / Upper Primary; Regular Teacher / Volunteer; Full Time / Part Time / Contract; MALE / FEMALE / OTHER; countries', steps: '1. Open each dropdown', expected: 'All options listed' });
add('HIS-WWU-115', 'Step 1: photo upload accepts an image file', { ...W, feature: 'Photo', data: '1x1 PNG', steps: '1. Upload a PNG', expected: 'File is accepted (no error)' });
add('HIS-WWU-116', 'Step 1 -> 2: with valid data NEXT opens QUALIFICATION INFO (subjects + Intermediate / Graduation / PG / Professional)', { ...W, feature: 'Step navigation', priority: 'P1', data: 'Valid teacher data (dummy)', steps: '1. Fill step 1 with valid data\n2. Click NEXT', expected: 'Step 2 shows 14 subject checkboxes and the 4 qualification rows' });
add('HIS-WWU-117', 'Step 2: PREVIOUS returns to step 1 with the entered data kept', { ...W, feature: 'Step navigation', steps: '1. On step 2 click PREVIOUS', expected: 'Step 1 shows the data typed before' });
add('HIS-WWU-118', 'Step 2: "Year of passing" accepts only a 4-digit year', { ...W, feature: 'Year of passing', data: 'abcd', steps: '1. Type abcd in Intermediate Year of passing\n2. Click NEXT', expected: 'An error under Year of passing; the form stays on step 2' });
add('HIS-WWU-119', 'Step 3 WORK EXPERIENCE shows total experience, 4 previous schools, achievements, languages and computer proficiency', { ...W, feature: 'Step 3', type: 'UI', steps: '1. Reach step 3', expected: 'All step-3 fields shown; "No of Languages" lists One - Four' });
add('HIS-WWU-120', 'Step 4 GENERAL INFO shows marital status and father / mother / spouse details', { ...W, feature: 'Step 4', type: 'UI', steps: '1. Reach step 4', expected: 'Marital status + 3 family blocks (name, qualification, occupation, designation, organisation, mobile, email)' });
add('HIS-WWU-121', 'Step 4: family e-mail and mobile fields reject invalid values', { ...W, feature: 'Step 4 - validation', data: 'father e-mail "abc", father mobile "12"', steps: '1. Type invalid values\n2. Click NEXT', expected: 'Errors under the e-mail and mobile fields' });
add('HIS-WWU-122', 'Step 5 TERMS & DECLARATION shows Date*, Place*, the declaration and the consent (Terms of use & privacy policy) checkboxes and SUBMIT', { ...W, feature: 'Step 5', type: 'UI', priority: 'P1', steps: '1. Reach step 5', expected: 'All shown; PREVIOUS and SUBMIT buttons' });
add('HIS-WWU-123', 'Step 5: SUBMIT with Date, Place, declaration and consent empty is blocked with required messages (nothing is sent)', { ...W, feature: 'Step 5 - required', priority: 'P1', steps: '1. On step 5 click SUBMIT with everything empty', expected: 'Required messages for Date, Place, declaration and consent; no request is sent' });
add('HIS-WWU-124', 'Work with Us loads without JavaScript errors', { ...W, feature: 'Console', type: 'Non-functional', steps: '1. Open /work-with-us/ and watch the console', expected: 'No page errors' });

// ---------- 06 Link health + SEO ----------
const LS = '06_LinkHealth_SEO.spec.js';
PAGES.forEach((p) => {
    const M = { module: 'Link Health / SEO', url: p.url, spec: LS, type: 'Non-functional' };
    add(`HIS-LNK-${p.code}`, `${p.path}: every link responds (no 4xx / 5xx)`, { ...M, feature: 'HTTP status', priority: 'P1', data: 'Bot-protected hosts (Facebook, LinkedIn, Instagram, Twitter) not counted', steps: '1. Request every link', expected: 'All < 400' });
    add(`HIS-PH-${p.code}`, `${p.path}: no placeholder links ("#", "null", empty)`, { ...M, feature: 'Placeholder links', steps: '1. Read every link href (menu toggles excluded)', expected: 'No "#", "null" or empty href' });
    add(`HIS-SEO-${p.code}`, `${p.path}: browser-tab title present, exactly one H1, canonical URL on this site`, { ...M, feature: 'Title / H1 / canonical', steps: '1. Read <title>, <h1>, <link rel=canonical>', expected: 'Title not empty; one H1; canonical = page URL on staging.his.edu.in' });
});

// ---------- 07 Mobile ----------
const MS = '07_Mobile.spec.js';
add('HIS-MOB-001', 'Mobile (390x844): the menu button opens the menu with every top-level item', { module: 'Mobile', feature: 'Mobile menu', spec: MS, type: 'Responsive', priority: 'P1', steps: '1. Open home on 390x844\n2. Close the pop-up\n3. Open the menu', expected: 'ABOUT US ... CAREER listed' });
add('HIS-MOB-002', 'Mobile: the admission pop-up fits the screen and closes', { module: 'Mobile', feature: 'Pop-up', spec: MS, type: 'Responsive', steps: '1. Open home on 390x844', expected: 'Pop-up within the viewport; X closes it' });
PAGES.filter((p) => ['HOME', 'ADM', 'CLS', 'GAL', 'MDD', 'WWU', 'HOS', 'KAN'].includes(p.code)).forEach((p) => {
    add(`HIS-MOB-${p.code}`, `Mobile: ${p.path} fits the screen (no sideways scrolling)`, { module: 'Mobile', feature: 'Layout', url: p.url, spec: MS, type: 'Responsive', steps: `1. Open ${p.url} on 390x844`, expected: 'No horizontal overflow; heading visible' });
});

// ---------- Known defects (filled from the live site; verified by the suite) ----------
const defects = [
    { id: 'DEF-HIS-MDD-1', severity: 'High', module: 'Mandatory disclosures', url: u('/mandatory-disclosure-details/'), tc: 'HIS-MDD-003', category: 'Missing document',
        title: 'Mandatory Disclosure: "LAST THREE-YEAR RESULT OF THE BOARD EXAMINATION" - its "View" link opens the same page again (no result document)',
        description: 'In the Mandatory Disclosure Details table (section "Documents and information"), row 5 "LAST THREE-YEAR RESULT OF THE BOARD EXAMINATION AS PER APPLICABILITY" has a "View" link whose href is /mandatory-disclosure-details/ itself. Clicking it only reloads the page - the board-result document that CBSE requires is not published. Every other row opens a PDF (or the TC Google Drive folder / the school calendar page).',
        steps: `1. Open ${u('/mandatory-disclosure-details/')}\n2. Find row "LAST THREE-YEAR RESULT OF THE BOARD EXAMINATION AS PER APPLICABILITY"\n3. Click "View"`, expected: 'The board examination result PDF opens in a new tab (or the row says "Not applicable")', actual: 'The same Mandatory Disclosure page reloads in the same tab', fix: 'Upload the board result document and link it, or mark the row "Not applicable"' },
    { id: 'DEF-HIS-HOME-1', severity: 'High', module: 'Home', url: u('/'), tc: 'HIS-HOME-005 HIS-PH-HOME', category: 'Broken link',
        title: 'Three "What\'s new" cards have no working link - "Start Your Journey at HIS" (enrol 2026–27) and both "Annual Day — Anandotsav 2025–26" cards go nowhere',
        description: 'On the home page calendar ("What\'s new"), the cards "Start Your Journey at HIS - Click here to enroll for 2026–27 Today!" and the two "Annual Day — Anandotsav 2025–26" cards are links with no target: earlier on 04-Dec-2026 they had href="null" and opened https://staging.his.edu.in/null (404); later the same day the <a> had no href at all, so clicking does nothing. The enrolment card is the main admission call-to-action.',
        steps: `1. Open ${u('/')}\n2. Close the pop-up\n3. Click "Start Your Journey at HIS"`, expected: 'Admission page / Annual Day gallery opens', actual: 'Nothing happens (the card has no href) - earlier the same cards opened /null (404)', fix: 'Set the card links in the CMS (admission-details / gallery) or make cards without a link non-clickable.' },
    { id: 'DEF-HIS-SEO-1', severity: 'Medium', module: 'SEO', url: u('/admission-details/'), tc: 'HIS-ADM-001 HIS-AGE-001 HIS-HOS-001 HIS-FOD-001 HIS-SEO-ADM HIS-SEO-AGE HIS-SEO-HOS HIS-SEO-FOD', category: 'SEO / Content',
        title: 'Admission Details, Age Criteria, Hostel and Food & Dining have NO browser-tab title',
        description: 'document.title is empty on /admission-details/, /age-criteria/, /hostel/ and /food-dining/ - the browser tab shows the bare URL and search results show no title (the other pages use "HFN Schools | <page>").',
        steps: '1. Open /admission-details/ (or /age-criteria/, /hostel/, /food-dining/)\n2. Look at the browser tab', expected: '"HFN Schools | Admission Details" etc.', actual: 'Empty title', fix: 'Add the page titles (meta title) in the CMS.' },
    { id: 'DEF-HIS-SEO-2', severity: 'Medium', module: 'SEO', url: u('/'), tc: PAGES.map((p) => 'HIS-SEO-' + p.code).filter((x) => !/ADM|AGE|HOS|FOD|MDD|HOME/.test(x)).join(' '), category: 'SEO / Environment',
        title: 'Every page\'s canonical URL points to another site: https://new.staging.hfnschools.org/...',
        description: 'The <link rel="canonical"> of every page names https://new.staging.hfnschools.org/<path> instead of the page itself (https://staging.his.edu.in/<path>). Search engines would credit a different (staging) domain.',
        steps: '1. Open any page\n2. View source, read <link rel="canonical">', expected: 'https://staging.his.edu.in/<path> (production: https://his.edu.in/<path>)', actual: 'https://new.staging.hfnschools.org/<path>', fix: 'Build the canonical from the site\'s own domain.' },
    { id: 'DEF-HIS-SEO-3', severity: 'Low', module: 'SEO', url: u('/mandatory-disclosure-details/'), tc: 'HIS-MDD-001 HIS-SEO-MDD', category: 'SEO / Content',
        title: 'Mandatory Disclosure Details page has no H1 heading and its tab title is "HFN Schools | Our Team"',
        description: 'The page /mandatory-disclosure-details/ has no <h1> (it starts straight with the disclosure table) and the browser tab reads "Our Team" - a copy of another page\'s title.',
        steps: `1. Open ${u('/mandatory-disclosure-details/')}`, expected: 'H1 "Mandatory Disclosure Details"; title "HFN Schools | Mandatory Disclosure Details"', actual: 'No H1; title "HFN Schools | Our Team"', fix: 'Add the H1 and correct the meta title.' },
    { id: 'DEF-HIS-SEO-4', severity: 'Low', module: 'SEO', url: u('/'), tc: 'HIS-SEO-HOME', category: 'SEO / Accessibility',
        title: 'Home page has two identical H1 "Unique Educational Programs at HIS"',
        description: 'The home page renders the H1 "Unique Educational Programs at HIS" twice (desktop + hidden copy). The page\'s main heading should be one H1 (and arguably the school name).',
        steps: '1. Open the home page\n2. Count <h1>', expected: 'One H1', actual: 'Two H1 with the same text', fix: 'Render one H1; make the duplicate a non-heading element.' },
    { id: 'DEF-HIS-WWU-1', severity: 'Medium', module: 'Work with Us', url: u('/work-with-us/'), tc: 'HIS-WWU-124', category: 'Functional / Console',
        title: 'Work with Us throws React errors #418 and #422 (hydration mismatch) on every load',
        description: 'Loading /work-with-us/ logs "Minified React error #418" and "#422": the server-rendered HTML does not match the client render, so React throws away the page and renders it again on the client. This can make the form flicker / lose early input and hides real errors.',
        steps: `1. Open ${u('/work-with-us/')} with the browser console open`, expected: 'No errors', actual: 'Minified React error #418 and #422', fix: 'Fix the server / client difference (e.g. dates, random ids, window-only values rendered on the server).' },
    { id: 'DEF-HIS-WWU-3', severity: 'Medium', module: 'Work with Us', url: u('/work-with-us/'), tc: 'HIS-WWU-109 HIS-WWU-110 HIS-WWU-111 HIS-WWU-118', category: 'Field validation',
        title: 'Work with Us: Zip code, City, Blood Group and Year of passing accept ANY text - Zip "abc", City "123", Blood Group "ZZ9" and Year "abcd" all pass',
        description: 'Step 1 validates Name, Nationality, Mother Tongue, Aadhaar, Phone and Email, but Zip / Postal Code, City and Blood Group have only a "required" check: "abc" as a Zip, "123" as a City and "ZZ9" as a Blood Group show no error. On step 2 the Year of passing fields accept "abcd" and NEXT moves straight on to step 3. Applications can therefore reach the school with unusable address / qualification data.',
        steps: `1. Open ${u('/work-with-us/')}\n2. Type abc in ZIP / Postal Code, 123 in City, ZZ9 in Blood Group\n3. Click NEXT and look under each field\n4. Fill step 1 correctly, NEXT; type abcd in Intermediate Year of passing, NEXT`, expected: 'An error under each field (Zip: digits, City: letters, Blood Group: A+ ... O- dropdown, Year: 4-digit year); step 2 does not move on', actual: 'No error under Zip, City or Blood Group; "abcd" as Year of passing is accepted and step 3 opens', fix: 'Add pattern validation (Zip ^[0-9]{6}$ for India, City letters, Blood Group dropdown, Year ^(19|20)[0-9]{2}$ not in the future)' },
    { id: 'DEF-HIS-WWU-4', severity: 'Medium', module: 'Work with Us', url: u('/work-with-us/'), tc: 'HIS-WWU-104', category: 'Field validation',
        title: 'Work with Us: Name rejects real names - "Mary-Ann O\'Neil" and "K. Ramesh" show "Enter alphabets only"',
        description: 'The Name field allows only letters (and spaces). Names with a hyphen, an apostrophe or an initial with a dot - very common in India ("K. Ramesh") - are rejected with "Enter alphabets only", so such applicants cannot apply with their real name.',
        steps: `1. Open ${u('/work-with-us/')}\n2. Type K. Ramesh (or Mary-Ann O'Neil) in Name\n3. Click NEXT`, expected: 'Name accepted', actual: '"Enter alphabets only" under Name', fix: 'Allow letters, spaces, dot, hyphen and apostrophe: ^[A-Za-z][A-Za-z .\'-]*$' },
    { id: 'DEF-HIS-WWU-5', severity: 'Medium', module: 'Work with Us', url: u('/work-with-us/'), tc: 'HIS-WWU-113', category: 'Field validation',
        title: 'Work with Us: Date of Birth has no age limit - a 5-year-old (or this month\'s date) is accepted for a teacher application',
        description: 'The Date of Birth picker has no maximum date and no age check: typing a date 5 years ago (or even a date earlier this month) is accepted and NEXT shows no error. Typing a future year is silently changed to another year instead of being rejected.',
        steps: `1. Open ${u('/work-with-us/')}\n2. Type 01/15/<this year - 5> in Date of Birth, press Enter\n3. Click NEXT`, expected: 'Error "Applicant must be at least 18" (and recent dates disabled in the calendar)', actual: 'Date accepted; no error under Date of Birth', fix: 'Set maxDate = today - 18 years on the date picker and validate the age on submit' },
    { id: 'DEF-HIS-WWU-6', severity: 'Medium', module: 'Work with Us', url: u('/work-with-us/'), tc: 'HIS-WWU-121', category: 'Field validation',
        title: 'Work with Us step 4: Father / Mother / Spouse e-mail and mobile are not validated - e-mail "abc" and mobile "12" are accepted',
        description: 'On step 4 (General info) the family e-mail and mobile fields accept any text. With father e-mail "abc" and father mobile "12", NEXT goes straight to step 5 with no error - although step 1 validates the applicant\'s own e-mail ("Enter valid Email.") and phone ("Enter valid Phone Number").',
        steps: `1. Open ${u('/work-with-us/')} and fill steps 1-3 with valid data\n2. On step 4 type abc in Father Email and 12 in Father Mobile\n3. Click NEXT`, expected: '"Enter valid Email." / "Enter valid Phone Number" under the fields; the form stays on step 4', actual: 'No error; step 5 (Terms & Declaration) opens', fix: 'Re-use the step 1 e-mail / phone validators for the optional family fields (validate only when filled)' },
    { id: 'DEF-HIS-WWU-2', severity: 'Low', module: 'Work with Us', url: u('/work-with-us/'), tc: 'HIS-PH-WWU', category: 'Placeholder link',
        title: 'Work with Us stepper items (1 BASIC INFO ... 5 TERMS & DECLARATION) are links with href="null"',
        description: 'The 5 step labels are <a href="null">; opening one in a new tab / middle-click goes to /work-with-us/null (404).',
        steps: '1. Open /work-with-us/\n2. Middle-click "2 QUALIFICATION INFO"', expected: 'Step labels are buttons (no href) or link to #step', actual: 'href="null" -> 404', fix: 'Render the step labels as buttons.' },
    { id: 'DEF-HIS-KAN-1', severity: 'Medium', module: 'Pages', url: u('/kanha/'), tc: 'HIS-KAN-003 HIS-PH-KAN', category: 'Placeholder link',
        title: 'Kanha page: one "KNOW MORE" button links to "#" (goes nowhere)',
        description: 'On /kanha/ the second "KNOW MORE" (between the meditation hall and wellness centre blocks) has href="#" - clicking it only jumps to the top of the page.',
        steps: `1. Open ${u('/kanha/')}\n2. Click the KNOW MORE that is not under "EXPERIENCE MEDITATION"`, expected: 'Opens the related Kanha service page', actual: 'href="#"', fix: 'Set the link (e.g. heartfulness.org/kanha/...) or remove the button.' },
    { id: 'DEF-HIS-TRM-1', severity: 'Medium', module: 'Pages', url: u('/terms/'), tc: 'HIS-TRM-002b', category: 'Content / Wrong link',
        title: 'Terms of Use: the link text says webmaster@heartfulness.org but it e-mails webmaster@sahajmarg.org',
        description: 'In "10. Contacting us" the link shows "webmaster@heartfulness.org" but its mailto is webmaster@sahajmarg.org - users write to a different address than the one they see.',
        steps: `1. Open ${u('/terms/')}\n2. Hover the webmaster e-mail link`, expected: 'mailto:webmaster@heartfulness.org', actual: 'mailto:webmaster@sahajmarg.org', fix: 'Correct the mailto.' },
];

const observations = [
    { id: 'OBS-HIS-1', type: 'Environment', module: 'Home', url: u('/'), title: '"Build Your Future With Us" card on STAGING links to PRODUCTION https://his.edu.in/work-with-us/ (new tab)', tc: 'HIS-HOME-005', owner: 'Content team' },
    { id: 'OBS-HIS-2', type: 'Usability', module: 'Home', url: u('/'), title: 'The Independence Day / Microsoft field-trip cards open the same site\'s /gallery/ in a NEW tab (internal pages normally open in the same tab)', tc: 'HIS-HOME-005', owner: 'Content team' },
    { id: 'OBS-HIS-3', type: 'Content', module: 'Pages', url: u('/school-calendar/'), title: '"Cluster 1 and 2" and "Cluster 3 and 4" both open the SAME file Annual_Calender_2026_27_e2643a0b8c.pdf - confirm whether the clusters really share one calendar ("Calender" is also misspelt in the file name)', tc: 'HIS-CAL-003', owner: 'School office' },
    { id: 'OBS-HIS-4', type: 'Environment', module: 'Mandatory disclosures', url: u('/mandatory-disclosure-details/'), title: 'Disclosure PDFs come from three places: cdn-stg, cdn-prod and the raw S3 bucket strapi-admin-api.s3.ap-south-1.amazonaws.com (Trust Deed) - the raw S3 link bypasses the CDN', tc: 'HIS-MDD-003', owner: 'Dev team' },
    { id: 'OBS-HIS-5', type: 'SEO', module: 'SEO', url: u('/'), title: 'No page has a <meta name="description"> - search results show random page text', tc: 'HIS-SEO-HOME', owner: 'Dev team' },
    { id: 'OBS-HIS-6', type: 'Content', module: 'Header', url: u('/'), title: 'Header / footer Facebook link points to ONE post (facebook.com/hiskanha/posts/pfbid...) instead of the school page facebook.com/hiskanha; the header social hrefs also start with line breaks / spaces', tc: 'HIS-HDR-004 HIS-FTR-001', owner: 'Content team' },
    { id: 'OBS-HIS-7', type: 'Usability', module: 'Work with Us', url: u('/work-with-us/'), title: 'Date of Birth calendar has only previous / next MONTH arrows (no year selector) - reaching a birth year like 1990 takes ~400 clicks; typing the date works', tc: 'HIS-WWU-112', owner: 'Dev team' },
    { id: 'OBS-HIS-9', type: 'Accessibility', module: 'Mobile', url: u('/'), title: 'Mobile menu (hamburger) button has no accessible name - it is an <a role="button"> with only an icon and no aria-label, so screen readers announce just "button"; the header social icons (Facebook, Instagram, Twitter, LinkedIn) also have no text / aria-label', tc: 'HIS-MOB-001 HIS-HDR-004', owner: 'Dev team' },
    { id: 'OBS-HIS-8', type: 'Content', module: 'Pages', url: u('/terms/'), title: 'Terms / Privacy tab titles say "The Heartfulness Learning Centre" and the Terms text links to www.hfnschools.org - confirm the legal entity / site name for HIS', tc: 'HIS-TRM-001', owner: 'Legal / Content' },
];

const fieldValidations = [
    ['Work with Us - Step 1', 'Post applied for / Work as / Work Type / Gender / Country', 'Yes', 'Select an option', '(none selected)', 'This field is required.', 'HIS-WWU-102 / 114'],
    ['Work with Us - Step 1', 'Upload Passport Size Photo', 'Yes', 'Image file', '(no file)', 'This field is required.', 'HIS-WWU-102 / 115'],
    ['Work with Us - Step 1', 'Name', 'Yes', 'Alphabets only', 'Test123, 12345, @@##', 'Enter alphabets only', 'HIS-WWU-103'],
    ['Work with Us - Step 1', 'Name', 'Yes', 'Allow space / hyphen / apostrophe', "Mary-Ann O'Neil", 'Accepted', 'HIS-WWU-104'],
    ['Work with Us - Step 1', 'Date of Birth', 'Yes', 'dd-mm-yyyy, adult applicant', 'empty, a date 5 years ago', 'This field is required. / age rejected', 'HIS-WWU-112 / 113'],
    ['Work with Us - Step 1', 'Nationality, Mother Tongue', 'Yes', 'Alphabets only', '1234, 99', 'Enter alphabets only', 'HIS-WWU-108'],
    ['Work with Us - Step 1', 'Blood Group', 'Yes', 'Real blood group', 'ZZ9', 'Error / dropdown', 'HIS-WWU-111'],
    ['Work with Us - Step 1', 'Aadhaar No', 'Yes', '12 digits', '1234, abcd, 13 digits', 'Enter valid Aadhaar Number', 'HIS-WWU-107'],
    ['Work with Us - Step 1', 'Phone No (Primary)', 'Yes', '10 digits', '123, abcdefghij, 14 digits', 'Enter valid Phone Number', 'HIS-WWU-106'],
    ['Work with Us - Step 1', 'Email Id (Primary)', 'Yes', 'Valid e-mail', 'abc, abc@, abc@x', 'Enter valid Email.', 'HIS-WWU-105'],
    ['Work with Us - Step 1', 'Address, Address line 2, City, State, Zip, Country', 'Yes', 'Not empty; City letters; Zip digits', 'empty, City 123, Zip abc', 'This field is required. / error', 'HIS-WWU-102 / 109 / 110'],
    ['Work with Us - Step 2', 'Year of passing (4 rows)', 'No', '4-digit year', 'abcd, 20255', 'Error', 'HIS-WWU-118'],
    ['Work with Us - Step 4', 'Father / Mother / Spouse e-mail and mobile', 'No', 'Valid e-mail / 10 digits', 'abc, 12', 'Error', 'HIS-WWU-121'],
    ['Work with Us - Step 5', 'Date, Place, Declaration, Consent', 'Yes', 'Filled / ticked', '(empty)', 'Required messages; nothing sent', 'HIS-WWU-123'],
];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BASE, u, MENUS, PAGES, MDD_PDFS, T, KD };
