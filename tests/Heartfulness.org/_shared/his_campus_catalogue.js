// Catalogue builder for the HIS campus websites that share one template: Tiruppur (tests/HIS_Tiruppur) and
// Thumkunta (tests/HIS_Thumkunta). Each site's catalogue.js gives its data (S) and its own defects; the scenarios,
// steps and expected results are written here once. The shared specs are in his_campus.js.
//   * Every page, header, footer and form is covered. Links to other sites: new-tab URL only (tab closed, site not tested).
//   * Both forms are protected by Google reCAPTCHA: the automation never solves it and never sends a form. It checks every
//     field rule and that nothing leaves the page without the captcha. Real delivery is a manual case.
const H = require('./hfn');

function build(S) {
    const BASE = (process.env[S.env] || S.base).replace(/\/$/, '');
    const HOST = new URL(BASE).host;
    const u = (p = '/') => BASE + p;
    const HOME = u('/');
    const P = S.prefix; // scenario id prefix, e.g. HISTP
    const MSG = {
        first: 'First name is required', last: 'Last name is required', phone: 'Phone number is required', email: 'Email is required',
        child: 'Child name is required', grade: 'Grade is required', message: 'Message is required', emailFormat: 'Invalid email format',
        letters: 'Only alphabets allowed', phoneFormat: 'Enter valid 10–12 digit phone number', captcha: 'Please verify that you are not a robot.',
    };
    const ENQ_FIELDS = [['firstName', 'First Name', MSG.first], ['lastName', 'Last Name', MSG.last], ['phone', 'Phone', MSG.phone], ['email', 'Email', MSG.email],
        ['childName', 'Child name', MSG.child], ['grade', 'Grade looking for', MSG.grade], ['message', 'Message', MSG.message]];
    const CON_FIELDS = [['firstName', 'First Name', MSG.first], ['lastName', 'Last Name', MSG.last], ['email', 'Email', MSG.email], ['message', 'Message', MSG.message]];
    const navPages = S.pages.filter((p) => S.nav.includes(p.name));

    const app = {
        code: S.code, name: `HIS ${S.campus} (Heartfulness International School, ${S.campus} Campus)`, prefix: S.docsDir, docsDir: S.docsDir, base: HOME, env: 'QA / Staging',
        pre: 'Browser open (desktop 1280 x 800 unless the scenario says phone); QA site reachable',
        scope: `All pages (${S.pages.map((p) => p.name).join(', ')}), header (admissions banner, menu, Apply now, phone menu), footer (menu, e-mail, phone, map, socials, copyright), ` +
            'home video, sections and the 8 photo strips (◀ ▶), about page' + (S.teamSlider ? ' with the team slider' : '') + ', curriculum, campus' + (S.careers ? ', careers' : '') +
            ', FAQ accordion, the home enquiry form (7 fields) and the contact form (4 fields) with full field validations, SEO, accessibility, health, 404, phone layout. ' +
            'Out of scope: the sites opened in new tabs (URL checked, tab closed); the Apply now application form (external); sending a form - both are protected by Google reCAPTCHA, which the automation must not solve (manual cases).',
        run: `npx playwright test tests/${S.docsDir} --project=chromium --workers=4 --retries=1  -  or: npm run test:${S.npm}`,
        report: `npm run report:${S.npm}`,
    };

    const cases = {};
    function add(id, scenario, o) {
        id = `${P}-${id}`;
        if (cases[id]) throw new Error('duplicate scenario id ' + id);
        cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || HOME, steps: o.steps || '', data: o.data || '-',
            expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '', manual: !!o.manual };
    }
    const d = (key) => (S.kd[key] ? ` (${[].concat(S.kd[key]).join(', ')})` : '');
    const socialNames = Object.keys(S.socials);

    // ---------- 01 Header and footer ----------
    const HF = '01_HeaderFooter.spec.js';
    add('HDR-001', `Header menu: ${S.nav.join(', ')} open their pages in the same tab and the current page is highlighted`, { module: 'Header', feature: 'Menu', spec: HF, priority: 'P1',
        steps: '1. Open /faqs\n2. Click each header menu item in turn', expected: `Each item opens its page in the same tab (${navPages.map((p) => p.path).join(', ')}) with its title and its own heading; the current item is drawn highlighted (yellow, bold)` });
    add('HDR-002', 'Admissions banner and logo: the banner names the academic year and the logo opens the home page', { module: 'Header', feature: 'Banner / logo', spec: HF,
        steps: '1. Open /faqs\n2. Read the top banner\n3. Click the logo', expected: `"Admissions open for academic year <yyyy> - <yy>" at the top; clicking the logo opens /${d('logo')}` });
    add('HDR-003', 'Header "Apply now" opens the online application form in a new tab (URL only - tab closed)', { module: 'Header', feature: 'Apply now', spec: HF, type: 'Navigation', priority: 'P1',
        newTab: 'thlc.myclassboard.com/OnlineApplicationForm_New/...', steps: '1. Click Apply now', expected: 'The application form opens in a new tab; the school site stays open' });
    add('HDR-004', `Phone menu: every item (${S.nav.join(', ')}, Apply now) works and the menu closes`, { module: 'Header', feature: 'Phone menu', spec: HF, type: 'Responsive', priority: 'P1',
        newTab: 'Apply now (myclassboard)', data: '390 x 844 (phone)',
        steps: '1. Phone size\n2. For each page item: tap "Toggle menu", tap the item\n3. Tap Apply now from the menu\n4. Open the menu and close it with the toggle',
        expected: `Items hidden until the toggle is tapped; each page item opens its page (URL, title, heading) and the menu closes${d('phoneHome')}; Apply now opens the application form in a new tab; the toggle closes the menu` });
    add('FTR-001', `Footer menu links open their pages${S.careers ? ' (Careers only in the footer)' : ''}`, { module: 'Footer', feature: 'Menu', spec: HF,
        steps: '1. Click each footer Menu link\n2. Compare with the header menu', expected: `${S.footerMenu.join(', ')} open their pages; every header page is also in the footer menu${d('footerMenu')}` });
    add('FTR-002', 'Footer contact: e-mail and phone links, address and map link', { module: 'Footer', feature: 'Contact', spec: HF, type: 'Navigation', newTab: 'Google Maps',
        steps: '1. Read the footer contact block\n2. Click the map icon', expected: `mailto:${S.contact.email}; "${S.contact.phone}" calls ${S.contact.tel}${d('tel')}; address with ${S.contact.pin}; map icon opens Google Maps in a new tab${d('mapTab')}` });
    add('FTR-003', `Footer socials: ${socialNames.join(', ')} open the school profiles in a new tab`, { module: 'Footer', feature: 'Socials', spec: HF, type: 'Navigation', newTab: socialNames.join(' / '),
        steps: '1. Check each social icon link\n2. Click each', expected: `Each links straight to the school profile${d('socialLink')} and opens it in a new tab` });
    add('FTR-004', 'Footer motto and copyright line with the current year', { module: 'Footer', feature: 'Copyright', spec: HF, type: 'Content',
        steps: '1. Read the footer', expected: `"All knowledge stems from the heart." and "© Copyright <current year> Heartfulness International School, ${S.campus} Campus, all rights reserved."` });

    const allPages = S.pages.map((p) => p.name);
    add('HDR-005', `Header from every page: on each page (${allPages.join(', ')}) every header menu item opens the right page and Back returns`, { module: 'Header', feature: 'Menu - every page', spec: HF, priority: 'P1',
        data: `${S.pages.length} pages x ${S.nav.length} menu items`, steps: '1. Open a page\n2. Click a header menu item\n3. Check the page opened\n4. Browser Back\n5. Repeat for every item on every page', expected: 'Every click opens the right page (URL, title, heading); Back returns to the page it came from' });

    // ---------- 07 Flows (end-to-end visitor journeys) ----------
    const FL = '07_Flows.spec.js';
    add('FLOW-001', 'Parent journey (desktop): Home -> Know more (About) -> Curriculum -> Campus -> FAQs (open an answer) -> Contact Us (fill the form, Send stops at the captcha) -> Apply now (new tab) -> Home enquiry form (stops at the captcha)', { module: 'Flow', feature: 'Admissions journey', spec: FL, type: 'End-to-end', priority: 'P1',
        data: 'Qa Tester, <mailinator address>, 9876543210', newTab: 'thlc.myclassboard.com',
        steps: '1. Home page: read the banner and the admissions text\n2. Click Know more\n3. Header Curriculum, Campus, FAQs (open "Which classes are open for admission?")\n4. Header Contact Us, fill the form, Send\n5. Header Apply now\n6. Header Home, fill the enquiry form, Send',
        expected: 'Each step shows its page and content; both forms show only the captcha message and send nothing (captcha not ticked); Apply now opens the application form in a new tab' });
    add('FLOW-002', `Parent journey (phone): phone menu About -> Curriculum -> FAQs -> Contact Us (fill, Send) -> Apply now (new tab) -> Home`, { module: 'Flow', feature: 'Phone journey', spec: FL, type: 'End-to-end', priority: 'P1',
        data: '390 x 844 (phone)', newTab: 'thlc.myclassboard.com',
        steps: '1. Phone size, home page\n2. Menu > About, Curriculum, FAQs (open a question)\n3. Menu > Contact Us, fill and Send\n4. Menu > Apply now\n5. Menu > Home', expected: `The menu closes after each tap${d('phoneHome')}; every page and action works on the phone; captcha message, nothing sent; Apply now in a new tab` });
    add('FLOW-003', 'Browser Back / Forward after moving through the site with the header', { module: 'Flow', feature: 'History', spec: FL, type: 'Navigation',
        steps: `1. ${S.nav.join(' -> ')} via the header\n2. Back to the start\n3. Forward to the end`, expected: 'Back shows each previous page in order (URL, title, heading, highlighted menu item); Forward goes the same way again' });
    if (S.careers) {
        add('FLOW-004', 'Job seeker journey: Home -> footer Careers -> read how to apply -> e-mail link -> Join now -> header Contact Us', { module: 'Flow', feature: 'Careers journey', spec: FL, type: 'End-to-end',
            steps: '1. Home page, footer Careers\n2. Read "How to apply", check the e-mail link\n3. Click Join now\n4. Header Contact Us', expected: `Careers page opens; mailto:${S.contact.email}; Join now leads to a way to apply${d('joinNow')}; Contact Us opens` });
    }

    // ---------- 02 Home ----------
    const HM = '02_Home.spec.js';
    add('HOME-001', 'Home hero video plays automatically, muted and looping, with the admissions text', { module: 'Home', feature: 'Hero', spec: HM, priority: 'P1',
        steps: '1. Open the home page', expected: `Video loads and plays (time advances), muted, loop; "${S.admissions}"${d('admissions')}` });
    add('HOME-002', 'Home sections: Our Motto, Our Vision (Know more -> About), Four Tenets of Learning, Learning at HIS / Early Childhood Education approach', { module: 'Home', feature: 'Sections', spec: HM, type: 'Content',
        steps: '1. Scroll through the home page\n2. Click Know more', expected: 'Headings and texts shown; the 4 tenets with their two points each; Know more opens /about' });
    add('HOME-003', `"Why choose HIS ${S.campus}?": all ${S.carousels.length} photo strips load their photos; ▶ moves a strip forward, ◀ back, and it wraps round`, { module: 'Home', feature: 'Photo strips', spec: HM, priority: 'P1',
        data: S.carousels.join(' | '), steps: '1. For each strip: check its photos\n2. Click ▶ three times\n3. Click ◀ until it wraps', expected: 'Every photo loads (none broken); ▶ slides the strip left, ◀ right; ◀ at the start continues from the end' });
    add('HOME-004', 'Home "What’s best for your child?" block: e-mail link and social icons (new tab)', { module: 'Home', feature: 'Contact block', spec: HM, type: 'Navigation',
        steps: '1. Scroll to "What’s best for your child?"\n2. Check the e-mail link and click each social icon', expected: `mailto:${S.contact.email}; ${Object.keys(S.homeSocials).join(', ')} open in a new tab` });

    // ---------- 03 Pages ----------
    const PG = '03_Pages.spec.js';
    add('ABT-001', 'About: Our Story texts and images, Meet The Team with a name, role and profile', { module: 'About', feature: 'Content', url: u('/about'), spec: PG, type: 'Content',
        steps: '1. Open /about', expected: `H1 "Our Story", story paragraphs, images loaded; "Meet The Team" with a team member (name, role, profile points); no typos${d('aboutTypo')}` });
    if (S.teamSlider) {
        add('ABT-002', 'About: team slider - ▶ / ◀ and the dots switch between the team members', { module: 'About', feature: 'Team slider', url: u('/about'), spec: PG,
            steps: '1. Click ▶\n2. Click ◀\n3. Click each dot', expected: 'Each click shows another member (name, role); ◀ returns to the first; the dot of the shown member is active' });
    }
    add('CUR-001', 'Curriculum: CBSE snapshot, Early Years 10 key areas and the Learner Profile', { module: 'Curriculum', feature: 'Content', url: u('/curriculum'), spec: PG, type: 'Content',
        steps: '1. Open /curriculum', expected: `H1 "A snapshot of the CBSE curriculum"; introduction naming "${S.campus} Campus"${d('curriculumTypo')}; the 10 Early Years areas; Learner Profile 1-6; images loaded` });
    add('CMP-001', 'Campus: Our Campus texts, location block and images', { module: 'Campus', feature: 'Content', url: u('/campus'), spec: PG, type: 'Content',
        steps: '1. Open /campus', expected: `H1 "Our Campus", "Where Excellence Comes to Play", "Our Location:", "${S.location}", images loaded` });
    if (S.careers) {
        add('CAR-001', 'Careers: Join the team text, how to apply by e-mail and the Join now button', { module: 'Careers', feature: 'Content', url: u('/careers'), spec: PG,
            steps: '1. Open /careers\n2. Click Join now', expected: `"Join the team!", "How to apply" with mailto:${S.contact.email}; Join now leads to a way to apply${d('joinNow')}` });
    }

    // ---------- 04 FAQs ----------
    const FQ = '04_Faqs.spec.js';
    add('FAQ-001', 'FAQs: every question opens its answer and closes again (the first one is open on arrival)', { module: 'FAQs', feature: 'Accordion', url: u('/faqs'), spec: FQ, priority: 'P1',
        steps: '1. Open /faqs\n2. Click each question twice', expected: `${S.faqs.length} questions; a click toggles the answer, a second click restores it; every answer has text` });
    add('FAQ-002', 'FAQ answers agree with the rest of the site (classes open, academic year)', { module: 'FAQs', feature: 'Content', url: u('/faqs'), spec: FQ, type: 'Content',
        steps: '1. Read "Which classes are open for admission?"\n2. Compare with the banner and the home page', expected: `Same academic year as the banner and same classes as the home page${d('faqContent')}` });
    add('FAQ-003', 'FAQ questions tell screen readers whether they are open (aria-expanded)', { module: 'FAQs', feature: 'Accessibility', url: u('/faqs'), spec: FQ, type: 'Accessibility', priority: 'P3',
        steps: '1. Inspect a question button before / after opening', expected: `aria-expanded="false" then "true"${d('faqAria')}` });

    // ---------- 05 Forms ----------
    const FM = '05_Forms.spec.js';
    const enq = 'Home enquiry form';
    add('ENQ-001', `${enq}: Send with all fields empty shows the 7 required messages and the captcha message; nothing is sent`, { module: 'Enquiry form', feature: 'Required', spec: FM, priority: 'P1',
        steps: '1. Home page, enquiry form\n2. Send with empty fields', expected: `${ENQ_FIELDS.map((f) => `"${f[2]}"`).join(', ')}, "${MSG.captcha}"${d('captchaTypo')}; no request` });
    add('ENQ-002', `${enq}: fields with only spaces are treated as empty`, { module: 'Enquiry form', feature: 'Required', spec: FM,
        data: '"   " in every field except e-mail', steps: '1. Spaces in every field\n2. Send', expected: 'Required messages for the 6 fields; nothing sent' });
    add('ENQ-003', `${enq}: names with digits / symbols are rejected, names with a space accepted`, { module: 'Enquiry form', feature: 'Names', spec: FM,
        data: 'First "123", Last "@#", Child "99"; then "Anne Marie" / "De Souza"', steps: '1. Digits / symbols in the 3 name fields\n2. Send\n3. Names with a space\n4. Send',
        expected: `"${MSG.letters}" under First, Last and Child name${d('childName')}; names with a space: no name message` });
    add('ENQ-004', `${enq}: phone number must be 10-12 digits`, { module: 'Enquiry form', feature: 'Phone', spec: FM, priority: 'P1',
        data: 'abcdefghij, 12345, 98765432101234; 9876543210; +91 98765 43210', steps: '1. Each phone value + Send',
        expected: `"${MSG.phoneFormat}" for letters, too short, too long; 10 digits accepted; "+91 98765 43210" (12 digits) accepted${d('phonePlus')}` });
    add('ENQ-005', `${enq}: invalid e-mail addresses are rejected`, { module: 'Enquiry form', feature: 'E-mail', spec: FM, priority: 'P1',
        data: 'abc, abc@, abc@mail, @mail.com, a b@x.com, abc@@mail.com', steps: '1. Each invalid e-mail + Send', expected: `"${MSG.emailFormat}" for each (also with a space or two @${d('emailSpace')}); nothing sent` });
    add('ENQ-006', `${enq}: very long input is limited`, { module: 'Enquiry form', feature: 'Length', spec: FM, priority: 'P3',
        data: '300 characters in First name, 5000 in Message', steps: '1. Type the long values', expected: `Field length limited or a message${d('length')}` });
    add('ENQ-007', `${enq}: all fields valid but captcha not ticked - only the captcha message, nothing sent`, { module: 'Enquiry form', feature: 'Captcha', spec: FM, type: 'Security', priority: 'P1',
        data: 'Qa Tester, 9876543210, <mailinator address>, child Kid, grade UKG', steps: '1. Fill every field correctly\n2. Do not tick "I\'m not a robot"\n3. Send',
        expected: `No field message; "${MSG.captcha}"; no request leaves the page; the reCAPTCHA box is shown` });
    const con = 'Contact form';
    add('CON-001', 'Contact page: heading, introduction, address with map link, e-mail, phone and social links', { module: 'Contact', feature: 'Page', url: u('/contact'), spec: FM, type: 'Content',
        steps: '1. Open /contact', expected: `"What’s best for your child?"; address with ${S.contact.pin}; "Google map" link${d('mapTab')}; mailto:${S.contact.email}${d('mailto')}; tel link; social icons with names${d('socialAlt')}` });
    add('CON-002', 'Contact page social icons open the school profiles in a new tab (URL only)', { module: 'Contact', feature: 'Socials', url: u('/contact'), spec: FM, type: 'Navigation', newTab: Object.keys(S.homeSocials).join(' / '),
        steps: '1. Click each social icon', expected: 'Each opens the right profile in a new tab' });
    add('CON-003', `${con}: Send with all fields empty / only spaces shows the required messages and the captcha message; nothing is sent`, { module: 'Contact', feature: 'Form - required', url: u('/contact'), spec: FM, priority: 'P1',
        steps: '1. Send empty\n2. Spaces in every field + Send', expected: `${CON_FIELDS.map((f) => `"${f[2]}"`).join(', ')}, "${MSG.captcha}"; no request` });
    add('CON-004', `${con}: invalid e-mails and names with digits / symbols are rejected`, { module: 'Contact', feature: 'Form - fields', url: u('/contact'), spec: FM,
        data: 'abc, abc@, abc@mail, @mail.com, a b@x.com, abc@@mail.com; names 123 / @#', steps: '1. Each value + Send', expected: `Browser message (type=email) or "${MSG.emailFormat}"; "${MSG.letters}"; nothing sent` });
    add('CON-005', `${con}: all fields valid but captcha not ticked - only the captcha message, nothing sent`, { module: 'Contact', feature: 'Form - captcha', url: u('/contact'), spec: FM, type: 'Security', priority: 'P1',
        steps: '1. Fill every field correctly\n2. Send without the captcha', expected: `"${MSG.captcha}" only; no request leaves the page` });

    // ---------- 06 SEO, accessibility and health ----------
    const SE = '06_SeoHealth.spec.js';
    add('SEO-001', 'Every page has its own title and description that match the site', { module: 'SEO', feature: 'Titles', spec: SE, type: 'SEO', priority: 'P3',
        steps: '1. Open each page\n2. Read <title> and meta description', expected: `Non-empty and different per page; grades in the home title match the admissions text${d('titleGrades')}` });
    add('SEO-002', 'Every page has exactly one H1', { module: 'SEO', feature: 'Headings', spec: SE, type: 'SEO', priority: 'P3',
        steps: '1. Open each page\n2. Count the H1', expected: `One H1 per page${d('h1')}` });
    add('SEO-003', 'robots.txt, sitemap.xml and canonical links exist', { module: 'SEO', feature: 'Crawling', spec: SE, type: 'SEO', priority: 'P3',
        steps: '1. Open /robots.txt and /sitemap.xml\n2. Look for link rel=canonical', expected: `Both answer 200; each page has a canonical link${d('robots')}` });
    add('A11Y-001', 'Every link has a meaningful name (social icons, map icon)', { module: 'Accessibility', feature: 'Link names', spec: SE, type: 'Accessibility', priority: 'P3',
        steps: '1. Open each page\n2. Read the name (text / alt / aria-label) of every link', expected: `Social icons named after the network, the map icon named; no empty names${d('socialAlt')}` });
    add('HLT-001', 'Page health: no failed request to the site, no JavaScript error, no broken image, every image has alt text - on every page', { module: 'Health', feature: 'Errors', spec: SE, type: 'Non-functional',
        steps: '1. Open and scroll each page', expected: `No 4xx / 5xx, no page error${d('js')}, images loaded with alt` });
    add('HLT-002', 'Unknown address shows a "page not found" page', { module: 'Health', feature: '404', url: u('/no-such-page-qa'), spec: SE,
        steps: '1. Open /no-such-page-qa', expected: `HTTP 404 with a "Page not found" message and a way back${d('notFound')}` });
    add('MOB-001', 'Phone (390 px): every page fits the screen without sideways scrolling', { module: 'Phone', feature: 'Layout', spec: SE, type: 'Responsive',
        data: '390 x 844', steps: '1. Open each page on a phone', expected: `No horizontal scroll${d('mobile')}` });

    // ---------- Manual ----------
    add('MAN-001', 'Home enquiry form: tick the reCAPTCHA and send a real enquiry - it reaches the admissions team', { module: 'Enquiry form', feature: 'Delivery', manual: true, priority: 'P1',
        data: 'Qa Tester, Mailinator address', steps: '1. With the school\'s agreement fill the enquiry form\n2. Tick "I\'m not a robot"\n3. Send\n4. Check the confirmation and the admissions inbox / sheet', expected: 'Success message, form cleared; the enquiry arrives once with all 7 fields' });
    add('MAN-002', 'Contact form: tick the reCAPTCHA and send a real message - it reaches the school', { module: 'Contact', feature: 'Delivery', url: u('/contact'), manual: true, priority: 'P2',
        steps: '1. Fill the contact form\n2. Tick the captcha\n3. Send\n4. Check the inbox / sheet', expected: 'Success message; the message arrives once with all 4 fields' });
    add('MAN-003', 'Apply now: the online application form (external, myclassboard) accepts an application for this campus', { module: 'Header', feature: 'Apply now', manual: true, priority: 'P2',
        steps: '1. Click Apply now\n2. Check the campus / grades offered on the form (do not submit without agreement)', expected: `The form belongs to HIS ${S.campus} and offers the grades open for admission` });

    const defects = S.defects;
    const T = (id) => { const k = id.startsWith(P) ? id : `${P}-${id}`; if (!cases[k]) throw new Error('unknown scenario id ' + k); return `${k} | ${cases[k].scenario}`; };
    const KD = (id) => { const x = defects.find((y) => y.id === id); if (!x) throw new Error('unknown defect ' + id); return [id, x.title]; };
    /** Mark the rest of the scenario as a known defect when this site has the defect `key`. */
    const kd = (test, key) => { for (const id of [].concat(S.kd[key] || [])) H.knownDefect(test, ...KD(id)); };
    for (const [key, ids] of Object.entries(S.kd)) for (const id of [].concat(ids)) KD(id); // every mapped defect exists
    for (const x of defects) if (!cases[x.tc.split('/')[0].trim()]) throw new Error(`${x.id}: unknown scenario ${x.tc}`);

    const fieldValidations = [
        ...ENQ_FIELDS.map(([k, label, req]) => ['Home enquiry', label, 'Yes',
            { firstName: 'Letters', lastName: 'Letters', childName: 'Letters', phone: '10-12 digits', email: 'Valid e-mail', grade: 'Free text', message: 'Free text' }[k],
            { firstName: '(empty), "   ", 123, 300 chars', lastName: '(empty), "   ", @#', childName: '(empty), "   ", 99', phone: '(empty), "   ", abcdefghij, 12345, 98765432101234, +91 98765 43210', email: '(empty), abc, abc@, abc@mail, @mail.com, a b@x.com, abc@@mail.com', grade: '(empty), "   "', message: '(empty), "   ", 5000 chars' }[k],
            { firstName: `${req} / ${MSG.letters}`, lastName: `${req} / ${MSG.letters}`, childName: `${req} / ${MSG.letters}${d('childName')}`, phone: `${req} / ${MSG.phoneFormat}${d('phonePlus')}`, email: `${req} / ${MSG.emailFormat}${d('emailSpace')}`, grade: req, message: `${req}${d('length')}` }[k],
            { firstName: 'ENQ-001/002/003/006', lastName: 'ENQ-001/002/003', childName: 'ENQ-001/002/003', phone: 'ENQ-001/002/004', email: 'ENQ-001/005', grade: 'ENQ-001/002', message: 'ENQ-001/002/006' }[k].replace(/ENQ/g, `${P}-ENQ`)]),
        ['Home enquiry', 'reCAPTCHA', 'Yes', 'Ticked', '(not ticked)', MSG.captcha, `${P}-ENQ-007`],
        ...CON_FIELDS.map(([k, label, req]) => ['Contact', label, 'Yes', { firstName: 'Letters', lastName: 'Letters', email: 'Valid e-mail (type=email)', message: 'Free text' }[k],
            { firstName: '(empty), "   ", 123', lastName: '(empty), "   ", @#', email: '(empty), abc, abc@, abc@mail, @mail.com, a b@x.com, abc@@mail.com', message: '(empty), "   "' }[k],
            { firstName: `${req} / ${MSG.letters}`, lastName: `${req} / ${MSG.letters}`, email: `${req} / browser message / ${MSG.emailFormat}`, message: req }[k], `${P}-CON-003/004`]),
        ['Contact', 'reCAPTCHA', 'Yes', 'Ticked', '(not ticked)', MSG.captcha, `${P}-CON-005`],
    ];

    return { app, cases, defects, observations: S.observations, fieldValidations, S, BASE, HOST, u, HOME, P, MSG, ENQ_FIELDS, CON_FIELDS, T, KD, kd, has: (key) => !!S.kd[key] };
}

module.exports = { build };
