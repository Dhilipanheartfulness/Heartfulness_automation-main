// Heartfulness International School - Kanha Campus (https://staging.hiskanha.org/)
// ONE catalogue for the automation suite AND the QA workbooks (scripts/Heartfulness.org/build_app_reports.py).
// Verified against the live QA/staging site on 09-Dec-2026.
//   * Every page, header, footer and form is covered. Links to other sites: new-tab URL only (tab closed, site not tested).
//   * The contact form is NEVER really submitted: its request is answered inside the page and only its content is checked.

const BASE = (process.env.HIS_KANHA_URL || 'https://staging.hiskanha.org').replace(/\/$/, '');
const HOST = new URL(BASE).host;
const u = (p = '/') => BASE + p;
const HOME = u('/');

const PAGES = [
    { path: '/', name: 'Home', title: /^Heartfulness International School Hyderabad/, marker: 'Our Motto' },
    { path: '/curriculum', name: 'Curriculum', title: /Curriculum/, marker: 'A snapshot of the curriculum.' },
    { path: '/photographs', name: 'Photographs', title: /./, marker: 'The Spirit of HIS - Photographs' },
    { path: '/faqs', name: 'FAQs', title: /FAQs/, marker: 'FAQs' },
    { path: '/contact', name: 'Contact Us', title: /Contact/, marker: 'What’s best for your child?' },
    { path: '/privacy', name: 'Privacy Policy', title: /^Privacy Policy/, marker: 'Privacy Policy' },
];
const NAV = ['Home', 'Curriculum', 'Photographs', 'FAQs', 'Contact Us'];
const EXT = {
    careersHeader: /careers\.hiskanha\.org/, careersFooter: /his\.zohorecruit\.in\/jobs\/Careers/,
    apply: /admissions\.hiskanha\.campus\.resolvehub\.app/, tour360: /turiya\.co\/360\/Kanha\/HIS/,
    maps: /google\.[a-z.]+\/maps/, instagram: /instagram\.com\/hiskanha/, youtube: /youtube\.com\/@hiskanha/, linkedin: /linkedin\.com\/company\/hiskanha/,
};
const CONTACT = { email: 'info@hiskanha.org', phone: '+91 9381032970', tel: 'tel:+919381032970', pincode: '509217' };
const GRADES = ['PRE-KG', 'LKG', 'UKG', '1ST', '2ND', '3RD', '4TH', '5TH'];
const SUBJECTS = ['Physical Education', 'English', 'French', 'Mathematics', 'Science', 'Sanskrit', 'Drama'];
/** French is taught from Grade 3: below that the page shows this message instead of a map. */
const FRENCH_FROM = '3RD';
const FAQS = ['When can I enroll my child in Heartfulness International School?', 'Which classes are currently open?',
    'Can the school support me to get accommodation in Kanha?', 'What is the fee structure for Heartfulness International School?',
    'Can I speak to a member of your team to get more details about the school?', "I'm applying to work at the school, How do I do that?",
    'Where exactly is the school located?'];
const FORM = {
    api: /\/api\/googlesheet/,
    msg: { first: 'First name is required', last: 'Last name is required', email: 'Email is required', message: 'Message is required', emailFormat: 'Invalid email format', letters: 'Only alphabets allowed', ok: 'Form submitted successfully!' },
};

const app = {
    code: 'hisk', name: 'HIS Kanha (Heartfulness International School, Kanha Campus)', prefix: 'HIS_Kanha', docsDir: 'HIS_Kanha', base: HOME, env: 'QA / Staging',
    pre: 'Browser open (desktop 1280 x 800 unless the scenario says phone); QA site reachable',
    scope: 'All pages (Home, Curriculum, Photographs, FAQs, Contact Us, Privacy Policy), header (menu, Careers, Apply now, 360 tour, phone menu), footer (menu, e-mail, phone, map, socials, privacy), ' +
        'home video and sections, curriculum explorer (every grade x subject), photo gallery with View More, FAQ accordion, contact form with full field validations (request answered in the page - nothing is sent), SEO, health, 404, phone layout. ' +
        'Out of scope: the sites opened in new tabs (URL checked, tab closed); really delivering a contact message (manual case).',
    run: 'npx playwright test tests/HIS_Kanha --project=chromium --workers=4 --retries=1  -  or: npm run test:his-kanha',
    report: 'npm run report:his-kanha',
};

const cases = {};
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || HOME, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '', manual: !!o.manual, pre: o.pre };
    if (!o.pre) delete cases[id].pre;
}

// ---------- 01 Header and footer ----------
const HF = '01_HeaderFooter.spec.js';
add('HISK-HDR-001', 'Header menu: Home, Curriculum, Photographs, FAQs and Contact Us open their pages in the same tab and the current page is highlighted', { module: 'Header', feature: 'Menu', spec: HF, priority: 'P1',
    steps: '1. Open /privacy\n2. Click each header menu item in turn', expected: 'Each item opens its page in the same tab (URL /, /curriculum, /photographs, /faqs, /contact) with its title and its own heading, and is shown as the active item' });
add('HISK-HDR-002', 'Logo opens the home page', { module: 'Header', feature: 'Logo', spec: HF, steps: '1. Open /faqs\n2. Click the logo', expected: 'Home page (/) opens' });
add('HISK-HDR-003', 'Header Careers, Apply now and the 360 icon open their sites in a new tab (URL only - tab closed)', { module: 'Header', feature: 'External links', spec: HF, type: 'Navigation', priority: 'P1',
    newTab: 'careers.hiskanha.org / admissions.hiskanha.campus.resolvehub.app / turiya.co/360/Kanha/HIS', steps: '1. Click Careers\n2. Click Apply now\n3. Click the 360 icon', expected: 'Each opens the right site in a new tab; the school site stays open' });
add('HISK-HDR-004', 'Phone header: logo, 360 icon and toggle; every phone-menu item (Home, Curriculum, Photographs, FAQs, Contact Us, Careers, Apply now) works and the menu closes', { module: 'Header', feature: 'Phone menu', spec: HF, type: 'Responsive', priority: 'P1',
    newTab: 'careers.hiskanha.org / resolvehub / turiya 360', data: '390 x 844 (phone)',
    steps: '1. Phone size\n2. For each page item: tap "Toggle menu", tap the item\n3. Tap Careers and Apply now from the menu\n4. Tap the 360 icon and the logo\n5. Open the menu and close it with the toggle',
    expected: 'Items hidden until the toggle is tapped; each page item opens its page (URL, title, heading) and the menu closes; Careers / Apply now / 360 open their sites in a new tab; the logo opens /; the toggle closes the menu' });
add('HISK-FTR-001', 'Footer menu links open the same pages as the header', { module: 'Footer', feature: 'Menu', spec: HF, steps: '1. Click each footer Menu link', expected: 'Home, Curriculum, Photographs, FAQs, Contact Us open their pages' });
add('HISK-FTR-002', 'Footer contact: e-mail and phone links, address with Google Maps link', { module: 'Footer', feature: 'Contact', spec: HF, type: 'Navigation', newTab: 'google.com/maps',
    steps: '1. Read the footer contact block\n2. Click the address', expected: `mailto:${CONTACT.email}; tel:+919381032970 shown as "${CONTACT.phone}"; address with Pincode ${CONTACT.pincode}; address opens Google Maps in a new tab` });
add('HISK-FTR-003', 'Footer socials: Instagram, YouTube and LinkedIn open the school profiles in a new tab', { module: 'Footer', feature: 'Socials', spec: HF, type: 'Navigation', newTab: 'instagram / youtube / linkedin hiskanha',
    steps: '1. Click each social link', expected: 'instagram.com/hiskanha, youtube.com/@hiskanha, linkedin.com/company/hiskanha in new tabs' });
add('HISK-FTR-004', 'Footer Careers and Privacy Policy links; copyright line with the current year', { module: 'Footer', feature: 'Careers / Privacy', spec: HF,
    steps: '1. Click footer Careers\n2. Click Privacy Policy\n3. Read the copyright line', expected: 'Careers opens the same careers site as the header (DEF-HISK-LINK-1); Privacy Policy opens /privacy; "© <current year> Heartfulness International School, Kanha Campus"' });

add('HISK-HDR-005', 'Header from every page: on each page (Home, Curriculum, Photographs, FAQs, Contact Us, Privacy Policy) every header menu item opens the right page and Back returns', { module: 'Header', feature: 'Menu - every page', spec: HF, priority: 'P1',
    data: '6 pages x 5 menu items', steps: '1. Open a page\n2. Click a header menu item\n3. Check the page opened\n4. Browser Back\n5. Repeat for every item on every page', expected: 'Every click opens the right page (URL, title, heading); Back returns to the page it came from' });

// ---------- 07 Flows (end-to-end visitor journeys) ----------
const FL = '07_Flows.spec.js';
add('HISK-FLOW-001', 'Parent journey (desktop): Home -> Curriculum (choose a grade and subject) -> Photographs (View More) -> FAQs (open an answer) -> Contact Us (send an enquiry, answered in the page) -> Apply now (new tab) -> logo back home', { module: 'Flow', feature: 'Admissions journey', spec: FL, type: 'End-to-end', priority: 'P1',
    data: 'Grade 1ST, Mathematics; Qa Tester, <mailinator address>', newTab: 'admissions.hiskanha.campus.resolvehub.app',
    steps: '1. Open the home page, watch the video\n2. Header Curriculum, click 1ST and Mathematics\n3. Header Photographs, click View More\n4. Header FAQs, open "Which classes are currently open?"\n5. Header Contact Us, fill the form and Send\n6. Header Apply now\n7. Click the logo',
    expected: 'Each step shows its page and content; the Mathematics map for 1ST; more photographs; the answer opens; "Form submitted successfully!" with the typed fields sent once; the application site opens in a new tab; the logo returns home' });
add('HISK-FLOW-002', 'Parent journey (phone): phone menu Curriculum -> FAQs -> Contact Us (send an enquiry, answered in the page) -> Apply now (new tab) -> Home', { module: 'Flow', feature: 'Phone journey', spec: FL, type: 'End-to-end', priority: 'P1',
    data: '390 x 844 (phone); grade UKG, English', newTab: 'admissions.hiskanha.campus.resolvehub.app',
    steps: '1. Phone size, home page\n2. Menu > Curriculum, tap UKG and English\n3. Menu > FAQs, open a question\n4. Menu > Contact Us, fill and Send\n5. Menu > Apply now\n6. Menu > Home', expected: 'The menu closes after each tap; every page and action works on the phone; success message after Send; Apply now in a new tab' });
add('HISK-FLOW-003', 'Browser Back / Forward after moving through the site with the header', { module: 'Flow', feature: 'History', spec: FL, type: 'Navigation',
    steps: '1. Home -> Curriculum -> Photographs -> FAQs -> Contact Us via the header\n2. Back four times\n3. Forward four times', expected: 'Back shows each previous page in order (URL, title, heading); Forward goes the same way again' });

// ---------- 02 Home ----------
const HM = '02_Home.spec.js';
add('HISK-HOME-001', 'Home hero video plays automatically, muted and looping', { module: 'Home', feature: 'Hero video', spec: HM, priority: 'P1',
    steps: '1. Open the home page', expected: 'The hero video loads and plays (time advances), muted, loop' });
add('HISK-HOME-002', 'Home sections: Our Motto (quote), Our Vision, Learning at HIS and The HIS Campus with their texts and images', { module: 'Home', feature: 'Sections', spec: HM, type: 'Content',
    steps: '1. Scroll through the home page', expected: 'The 4 section headings, the motto "All knowledge stems from the heart.", paragraphs and loaded images' });

// ---------- 03 Curriculum ----------
const CU = '03_Curriculum.spec.js';
add('HISK-CUR-001', 'Curriculum page: heading, introduction, campus / year line and the grade and subject buttons', { module: 'Curriculum', feature: 'Page', url: u('/curriculum'), spec: CU, type: 'Content',
    steps: '1. Open /curriculum', expected: `H1 "A snapshot of the curriculum."; "HIS KANHA CAMPUS · 2026 – 2027"; grades ${GRADES.join(', ')}; subjects ${SUBJECTS.join(', ')}` });
add('HISK-CUR-002', 'Curriculum opens on a selected grade and subject with its progression map', { module: 'Curriculum', feature: 'Default', url: u('/curriculum'), spec: CU,
    steps: '1. Open /curriculum', expected: 'One grade highlighted (5TH) and a progression map with "<n> LEARNING OUTCOMES" shown' });
add('HISK-CUR-003', 'Every grade x subject shows its progression map (n learning outcomes) - French only from Grade 3', { module: 'Curriculum', feature: 'Grade x subject', url: u('/curriculum'), spec: CU, priority: 'P1',
    data: `${GRADES.length} grades x ${SUBJECTS.length} subjects`, steps: '1. Click each grade\n2. For each grade click each subject', expected: `The selected grade is highlighted; the map title names the subject with "<n> LEARNING OUTCOMES" (n > 0) and skill rows; French below ${FRENCH_FROM}: "French starts from Grade 3"` });

// ---------- 04 Photographs and FAQs ----------
const PF = '04_PhotosFaqs.spec.js';
add('HISK-PHO-001', 'Photographs: the gallery images load and View More shows more photographs', { module: 'Photographs', feature: 'Gallery', url: u('/photographs'), spec: PF, priority: 'P1',
    steps: '1. Open /photographs\n2. Scroll\n3. Click View More', expected: 'Heading "The Spirit of HIS - Photographs"; images load (none broken); View More adds photographs and disappears when all are shown' });
add('HISK-FAQ-001', 'FAQs: every question opens its answer and closes again', { module: 'FAQs', feature: 'Accordion', url: u('/faqs'), spec: PF, priority: 'P1',
    steps: '1. Open /faqs\n2. Click each question twice', expected: `${FAQS.length} questions; first click shows the answer, second click hides it` });
add('HISK-FAQ-002', 'FAQ questions tell screen readers whether they are open (aria-expanded)', { module: 'FAQs', feature: 'Accessibility', url: u('/faqs'), spec: PF, type: 'Accessibility', priority: 'P3',
    steps: '1. Inspect a question button before / after opening', expected: 'aria-expanded="false" then "true" (DEF-HISK-A11Y-1)' });

// ---------- 05 Contact ----------
const CT = '05_Contact.spec.js';
add('HISK-CON-001', 'Contact page: heading, introduction, address, e-mail and social links', { module: 'Contact', feature: 'Page', url: u('/contact'), spec: CT, type: 'Content',
    steps: '1. Open /contact', expected: `"What’s best for your child?"; Address with Pincode ${CONTACT.pincode}; e-mail link exactly "mailto:${CONTACT.email}" (DEF-HISK-CON-1); Instagram / LinkedIn / YouTube links with a name (DEF-HISK-A11Y-2)` });
add('HISK-CON-002', 'Contact page social icons open the school profiles in a new tab (URL only)', { module: 'Contact', feature: 'Socials', url: u('/contact'), spec: CT, type: 'Navigation', newTab: 'instagram / linkedin / youtube hiskanha',
    steps: '1. Click each social icon', expected: 'Each opens the right profile in a new tab' });
add('HISK-CON-003', 'Contact form: Send with all fields empty shows the four required messages and sends nothing', { module: 'Contact', feature: 'Form - required', url: u('/contact'), spec: CT, priority: 'P1',
    steps: '1. Click Send with empty fields', expected: `"${FORM.msg.first}", "${FORM.msg.last}", "${FORM.msg.email}", "${FORM.msg.message}"; no request` });
add('HISK-CON-004', 'Contact form: fields with only spaces are treated as empty', { module: 'Contact', feature: 'Form - required', url: u('/contact'), spec: CT,
    data: '"   " in every field', steps: '1. Spaces in every field\n2. Send', expected: 'Required messages for First name, Last name, Message (and e-mail); nothing sent' });
add('HISK-CON-005', 'Contact form: invalid e-mail addresses are rejected', { module: 'Contact', feature: 'Form - e-mail', url: u('/contact'), spec: CT, priority: 'P1',
    data: 'abc, abc@, abc@mail, @mail.com, abc mail@x.com, abc@@mail.com', steps: '1. Valid other fields\n2. Each invalid e-mail + Send', expected: `Browser message (missing "@") or "${FORM.msg.emailFormat}"; nothing sent` });
add('HISK-CON-006', 'Contact form: names made of digits / symbols are rejected ("Only alphabets allowed"); real names with a space are accepted', { module: 'Contact', feature: 'Form - name', url: u('/contact'), spec: CT,
    data: 'First "12345", Last "@@##"; then "Anne Marie" / "De Souza"', steps: '1. Digits / symbols as names, valid e-mail and message\n2. Send\n3. Names with a space\n4. Send', expected: '"Only alphabets allowed" under both names, nothing sent; names with a space sent' });
add('HISK-CON-007', 'Contact form: very long input is limited', { module: 'Contact', feature: 'Form - length', url: u('/contact'), spec: CT, priority: 'P3',
    data: '300 characters in First name, 5000 in Message', steps: '1. Type the long values', expected: 'Field length limited (e.g. 50 for names) or a message (DEF-HISK-FORM-2)' });
add('HISK-CON-008', 'Contact form: a valid enquiry is sent with all four fields, the success message is shown and the form is cleared (request answered in the page)', { module: 'Contact', feature: 'Form - submit', url: u('/contact'), spec: CT, priority: 'P1',
    data: 'Qa Tester, <mailinator address>, "Automation test - please ignore"', steps: '1. Fill all fields\n2. Send', expected: `One request with firstName, lastName, email, message as typed; "${FORM.msg.ok}"; fields cleared` });
add('HISK-CON-009', 'Contact form request does not expose the storage configuration (Google Sheet id) to the browser', { module: 'Contact', feature: 'Form - security', url: u('/contact'), spec: CT, type: 'Security', priority: 'P1',
    steps: '1. Send a valid enquiry\n2. Inspect the request', expected: 'The browser only sends the form fields; the server decides where to store them (DEF-HISK-SEC-1)' });

// ---------- 06 Privacy, SEO and health ----------
const SE = '06_SeoHealth.spec.js';
add('HISK-PRV-001', 'Privacy Policy page: all sections present and the contact e-mail link', { module: 'Privacy', feature: 'Content', url: u('/privacy'), spec: SE, type: 'Content',
    steps: '1. Open /privacy', expected: 'H1 "Privacy Policy"; sections Introduction ... Contact Us; mailto:info@hiskanha.org' });
add('HISK-SEO-001', 'Every page has its own title and description', { module: 'SEO', feature: 'Titles', spec: SE, type: 'SEO', priority: 'P3',
    steps: '1. Open each page\n2. Read <title> and meta description', expected: 'Non-empty, different per page, no stray characters (DEF-HISK-SEO-2 / SEO-3), matching the school (DEF-HISK-SEO-4)' });
add('HISK-SEO-002', 'Every page has exactly one H1', { module: 'SEO', feature: 'Headings', spec: SE, type: 'SEO', priority: 'P3',
    steps: '1. Open each page\n2. Count the H1', expected: 'One H1 per page (DEF-HISK-SEO-1)' });
add('HISK-SEO-003', 'robots.txt, sitemap.xml and canonical links exist', { module: 'SEO', feature: 'Crawling', spec: SE, type: 'SEO', priority: 'P3',
    steps: '1. Open /robots.txt and /sitemap.xml\n2. Look for link rel=canonical', expected: 'Both answer 200; each page has a canonical link (DEF-HISK-SEO-5)' });
add('HISK-HLT-001', 'Page health: no failed request to the site, no JavaScript error, no broken image, every image has alt text - on every page', { module: 'Health', feature: 'Errors', spec: SE, type: 'Non-functional',
    steps: '1. Open and scroll each page', expected: 'No 4xx / 5xx, no page error (DEF-HISK-JS-1), images loaded with alt' });
add('HISK-HLT-002', 'Unknown address shows a "page not found" page', { module: 'Health', feature: '404', url: u('/no-such-page-qa'), spec: SE, priority: 'P2',
    steps: '1. Open /no-such-page-qa', expected: 'HTTP 404 with a "Page not found" message and a way back (DEF-HISK-404-1)' });
add('HISK-MOB-001', 'Phone (390 px): every page fits the screen without sideways scrolling', { module: 'Phone', feature: 'Layout', spec: SE, type: 'Responsive',
    data: '390 x 844', steps: '1. Open each page on a phone', expected: 'No horizontal scroll; content visible' });

// ---------- Manual ----------
add('HISK-MAN-001', 'A real contact enquiry reaches the school (Google Sheet "Contact-us" row / mail to the admissions team)', { module: 'Contact', feature: 'Delivery', url: u('/contact'), manual: true, priority: 'P2',
    steps: '1. With the school\'s agreement, send one enquiry with a Mailinator address\n2. Check the sheet / inbox', expected: 'The enquiry arrives once with all four fields' });

const defects = [
    { id: 'DEF-HISK-SEC-1', severity: 'High', module: 'Contact', url: u('/contact'), tc: 'HISK-CON-009', category: 'Security',
        title: 'Contact form: the browser sends the Google Sheet id and sheet name to /api/googlesheet - anyone can write to (any) sheet through the API',
        description: 'The Send request goes to https://awsstaging.heartfulness.org/api/googlesheet with body {formData:{...}, fields:[...], googleSheetConfig:{googleSheetId:"11Qi2n...", sheet:"Contact-us"}}. The storage target is chosen by the client, so the endpoint can be called directly (no captcha) to fill this or another sheet with spam, and the sheet id is public.',
        steps: `1. Open ${u('/contact')} with DevTools > Network\n2. Fill the form and Send\n3. Inspect the googlesheet request`, expected: 'Only the form fields are sent; the server maps the form to its sheet; spam protection', actual: 'googleSheetId and sheet name sent from the browser', fix: 'Keep the sheet id on the server (form key -> sheet), validate fields server-side, add rate limiting / captcha.' },
    { id: 'DEF-HISK-404-1', severity: 'Medium', module: 'Health', url: u('/no-such-page-qa'), tc: 'HISK-HLT-002', category: 'Functional',
        title: 'An unknown address shows the home page content (with HTTP 404) instead of a "page not found" message',
        description: 'Opening any wrong URL (e.g. a mistyped link) displays the complete home page under the wrong address - visitors do not know the page they wanted does not exist.',
        steps: `1. Open ${u('/no-such-page-qa')}`, expected: '"Page not found" page with a link home', actual: 'Home page content (status 404)', fix: 'Add a not-found page (Next.js not-found.js).' },
    { id: 'DEF-HISK-FORM-2', severity: 'Low', module: 'Contact', url: u('/contact'), tc: 'HISK-CON-007', category: 'Validation',
        title: 'Contact form fields have no length limit (300-character name, 5000-character message accepted)',
        description: 'No maxLength on any field; very long values go to the sheet.', steps: `1. Open ${u('/contact')}\n2. Paste 300 characters in First name`, expected: 'Limited (e.g. 50 / 2000)', actual: 'Accepted', fix: 'Add maxLength and server-side limits.' },
    { id: 'DEF-HISK-LINK-1', severity: 'Low', module: 'Footer', url: HOME, tc: 'HISK-FTR-004', category: 'Content',
        title: 'Header "Careers" opens careers.hiskanha.org, footer "Careers" opens his.zohorecruit.in - two different addresses for the same link',
        description: 'Both end on a Zoho careers portal, but the footer bypasses the school\'s own careers address.', steps: `1. Open ${HOME}\n2. Compare header Careers and footer Careers`, expected: 'Same URL (careers.hiskanha.org)', actual: 'Different', fix: 'Use careers.hiskanha.org in the footer.' },
    { id: 'DEF-HISK-CON-1', severity: 'Low', module: 'Contact', url: u('/contact'), tc: 'HISK-CON-001', category: 'Functional',
        title: 'Contact page e-mail link is "mailto: info@hiskanha.org" (space after mailto:)',
        description: 'Some mail clients put " info@hiskanha.org" with a leading space in the To field or reject it.', steps: `1. Open ${u('/contact')}\n2. Inspect the e-mail link`, expected: 'mailto:info@hiskanha.org', actual: 'mailto: info@hiskanha.org', fix: 'Remove the space.' },
    { id: 'DEF-HISK-A11Y-2', severity: 'Low', module: 'Contact', url: u('/contact'), tc: 'HISK-CON-001', category: 'Accessibility',
        title: 'Contact page YouTube link has no name (no text, no alt) - screen readers announce only "link"',
        description: 'Under Social Media the Instagram and LinkedIn icons have alt texts; the YouTube icon link has none.', steps: `1. Open ${u('/contact')}\n2. Inspect the third social icon`, expected: 'alt / aria-label "YouTube"', actual: 'Empty', fix: 'Add alt="YouTube".' },
    { id: 'DEF-HISK-A11Y-1', severity: 'Low', module: 'FAQs', url: u('/faqs'), tc: 'HISK-FAQ-002', category: 'Accessibility',
        title: 'FAQ questions have no aria-expanded - screen readers cannot tell if an answer is open',
        description: 'The question buttons toggle the answers but never set aria-expanded / aria-controls.', steps: `1. Open ${u('/faqs')}\n2. Inspect a question before and after clicking`, expected: 'aria-expanded false / true', actual: 'Attribute missing', fix: 'Set aria-expanded and aria-controls on the buttons.' },
    { id: 'DEF-HISK-SEO-1', severity: 'Low', module: 'SEO', url: HOME, tc: 'HISK-SEO-002', category: 'SEO',
        title: 'Home, Photographs, FAQs and Contact Us have no H1 heading',
        description: 'Only Curriculum and Privacy Policy have an H1; the other pages start with H2.', steps: '1. Open each page\n2. Count h1 elements', expected: 'One H1 per page', actual: '0 on 4 pages', fix: 'Make the main heading of each page an H1.' },
    { id: 'DEF-HISK-SEO-2', severity: 'Low', module: 'SEO', url: u('/contact'), tc: 'HISK-SEO-001', category: 'SEO',
        title: 'Contact page title starts with a stray quote: "\\"Contact Heartfulness International School Hyderabad | ..."',
        description: 'The browser tab and search results show a leading " character.', steps: `1. Open ${u('/contact')}\n2. Read the tab title`, expected: 'Contact Heartfulness International School Hyderabad | ...', actual: '"Contact Heartfulness ...', fix: 'Remove the quote in the CMS.' },
    { id: 'DEF-HISK-SEO-3', severity: 'Low', module: 'SEO', url: u('/photographs'), tc: 'HISK-SEO-001', category: 'SEO',
        title: 'Photographs page reuses the home page title and description',
        description: '"Heartfulness International School Hyderabad | Cambridge Curriculum & Holistic Learning" and the same description on / and /photographs.', steps: `1. Open ${u('/photographs')}\n2. Compare title / description with the home page`, expected: 'Own title, e.g. "Photographs | HIS Kanha"', actual: 'Same as home', fix: 'Add page metadata.' },
    { id: 'DEF-HISK-SEO-4', severity: 'Low', module: 'SEO', url: u('/curriculum'), tc: 'HISK-SEO-001', category: 'Content',
        title: 'Curriculum page title advertises "IGCSE, A Levels" - the school runs Pre-KG to Grade 5',
        description: 'Title "Cambridge Curriculum at HIS Hyderabad | Early Years, IGCSE, A Levels & Holistic Learning" while the page, the FAQs and the curriculum explorer cover Pre-KG to Grade 5 only.', steps: `1. Open ${u('/curriculum')}\n2. Read the title`, expected: 'Title matching the grades offered', actual: 'IGCSE, A Levels', fix: 'Correct the title.' },
    { id: 'DEF-HISK-SEO-5', severity: 'Low', module: 'SEO', url: HOME, tc: 'HISK-SEO-003', category: 'SEO',
        title: 'No robots.txt, no sitemap.xml (both 404) and no canonical links',
        description: 'Search engines get no sitemap and no canonical URL for the pages.', steps: `1. Open ${u('/robots.txt')} and ${u('/sitemap.xml')}`, expected: '200', actual: '404; no link rel=canonical', fix: 'Add robots.txt, sitemap.xml and canonical links (on production).' },
    { id: 'DEF-HISK-JS-1', severity: 'Low', module: 'Health', url: u('/curriculum'), tc: 'HISK-HLT-001', category: 'Technical',
        title: 'Curriculum page throws React error #418 (server / browser HTML mismatch) on load',
        description: '"Minified React error #418" - hydration mismatch: React re-renders the page in the browser, which costs time and may flash content.', steps: `1. Open ${u('/curriculum')} with the console open`, expected: 'No error', actual: 'React error #418', fix: 'Remove values that differ between server and browser render (dates, random ids, window checks).' },
];

const observations = [
    { id: 'OBS-HISK-1', type: 'Usability', module: 'Photographs', url: u('/photographs'), title: 'Clicking a photograph does nothing - a larger view (lightbox) would help.', tc: 'HISK-PHO-001', owner: 'Dev team' },
    { id: 'OBS-HISK-2', type: 'Scope', module: 'Contact', url: u('/contact'), title: 'The contact form is never really submitted by the automation (request answered in the page); real delivery is the manual case HISK-MAN-001.', tc: 'HISK-CON-008', owner: 'QA' },
    { id: 'OBS-HISK-3', type: 'Usability', module: 'Contact', url: u('/contact'), title: 'Invalid e-mails like "abc" are stopped by the browser bubble while "abc@mail" gets the site message "Invalid email format" - two different styles of message for the same field.', tc: 'HISK-CON-005', owner: 'Dev team' },
    { id: 'OBS-HISK-4', type: 'Content', module: 'Contact', url: u('/contact'), title: 'The contact page lists only an e-mail; the phone number shown in the footer is missing there.', tc: 'HISK-CON-001', owner: 'Content team' },
];

const fieldValidations = [
    ['Contact', 'First Name', 'Yes', 'Letters', '(empty), "   ", 12345, 300 chars', `${FORM.msg.first} / ${FORM.msg.letters} / 300 chars accepted (DEF-HISK-FORM-2)`, 'HISK-CON-003/004/006/007'],
    ['Contact', 'Last Name', 'Yes', 'Letters', '(empty), "   ", @@##, "De Souza" (accepted)', `${FORM.msg.last} / ${FORM.msg.letters}`, 'HISK-CON-003/004/006'],
    ['Contact', 'Email', 'Yes', 'Valid e-mail', '(empty), abc, abc@, abc@mail, @mail.com, abc mail@x.com, abc@@mail.com', `${FORM.msg.email} / browser message / ${FORM.msg.emailFormat}`, 'HISK-CON-003/005'],
    ['Contact', 'Message', 'Yes', 'Free text', '(empty), "   ", 5000 chars', `${FORM.msg.message} / accepted (DEF-HISK-FORM-2)`, 'HISK-CON-003/004/007'],
];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BASE, HOST, u, HOME, PAGES, NAV, EXT, CONTACT, GRADES, SUBJECTS, FRENCH_FROM, FAQS, FORM, T, KD };
