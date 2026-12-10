// Heartfulness International School - Tiruppur Campus (https://tup.staging.his.edu.in/)
// ONE catalogue for the automation suite AND the QA workbooks (scripts/Heartfulness.org/build_app_reports.py).
// Scenarios are shared with HIS Thumkunta (same website template): tests/Heartfulness.org/_shared/his_campus_catalogue.js.
// Verified against the live QA/staging site on 09-Dec-2026. Staff names seen on the site are never written in the reports.
const { build } = require('../Heartfulness.org/_shared/his_campus_catalogue');

const BASE = (process.env.HIS_TIRUPPUR_URL || 'https://tup.staging.his.edu.in').replace(/\/$/, '');
const u = (p = '/') => BASE + p;
const D = 'DEF-HISTP-';

const S = {
    code: 'histp', prefix: 'HISTP', npm: 'his-tiruppur', docsDir: 'HIS_Tiruppur', campus: 'Tiruppur', base: 'https://tup.staging.his.edu.in', env: 'HIS_TIRUPPUR_URL',
    pages: [
        { path: '/', name: 'Home', title: /^Heartfulness International School Tiruppur/, marker: 'Our Motto' },
        { path: '/about', name: 'About', title: /Tiruppur \| Finnish-Model Holistic Learning/, marker: 'Our Story' },
        { path: '/curriculum', name: 'Curriculum', title: /^HIS Tiruppur Curriculum/, marker: 'A snapshot of the CBSE curriculum' },
        { path: '/campus', name: 'Campus', title: /^HIS Tiruppur Campus/, marker: 'Our Campus' },
        { path: '/contact', name: 'Contact Us', title: /^Contact HIS Tiruppur/, marker: 'What’s best for your child?' },
        { path: '/faqs', name: 'FAQs', title: /^HIS Tiruppur FAQs/, marker: 'FAQs' },
    ],
    nav: ['Home', 'About', 'Curriculum', 'Campus', 'Contact Us', 'FAQs'],
    footerMenu: ['Home', 'About', 'Curriculum', 'Campus', 'Contact Us', 'FAQs'],
    apply: /^https:\/\/thlc\.myclassboard\.com\/OnlineApplicationForm_New\/[0-9A-F-]{36}$/i,
    contact: { email: 'info@tup.his.edu.in', phone: '+91 84386 66567', tel: 'tel:+918438666567', pin: '641 604' },
    socials: {
        Instagram: { host: 'instagram.com', href: /^https:\/\/www\.instagram\.com\/his_tiruppur\/?$/, tab: /instagram\.com/ },
        Facebook: { host: 'facebook.com', href: /^https:\/\/www\.facebook\.com\/profile\.php\?id=61588367308760#?$/, tab: /facebook\.com/ },
        X: { host: 'x.com', href: /^https:\/\/x\.com\/his_tiruppur$/, tab: /x\.com|twitter\.com/ },
        YouTube: { host: 'youtube.com', href: /^https:\/\/www\.youtube\.com\/@HIS-Tiruppur$/, tab: /youtube\.com/ },
    },
    homeSocials: {
        YouTube: { host: 'youtube.com', tab: /youtube\.com/ },
        Facebook: { host: 'facebook.com', tab: /facebook\.com/ },
        Instagram: { host: 'instagram.com', tab: /instagram\.com/ },
    },
    admissions: 'AY 26-27 Admission is open for Playgroup to Preschool -3 (UKG)',
    heroExtra: ['Day care Service is also available'],
    carousels: ['Art, Craft, Music & Dance', 'Vibrant atmosphere & Innovative learning space', 'Activity based learning environment... Learn by doing', 'Sensory stimulation & Vestibular development',
        'Everyday Yoga, Relaxation techniques & ancient wisdom based value education', 'Bodhi classroom under a peepal tree', 'Movements & more', 'Active farming, Micro-green farming & Fireless cooking'],
    teamSlider: true,
    careers: false,
    location: 'Tiruppur - Heartfulness Meditation Centre',
    faqs: ['Which classes are open for admission?', 'I am interested in enrolling my child in Heartfulness International School, Tiruppur Campus. What are my next steps?',
        'Can I speak to a member of your team to get more details about the school?', 'I would like to apply to work at the school, how do I do that?', 'Where exactly is the school located?',
        'Once the child completes Preschool -3 (UKG), will he/she be able to continue her studies in the primary classes in your school?', 'Does the school have transport facilities?',
        'What is the age eligibility criteria for admission?'],
    /** The home title must not advertise grades beyond the admissions text (Playgroup to UKG). */
    titleWrong: /Grade\s*5|Nursery–Grade/i,
    /** check key -> this site's defect id(s): the check is reported as a known defect. */
    kd: {
        socialAlt: D + 'A11Y-1', mapTab: D + 'MAP-1', faqAria: D + 'A11Y-2', h1: D + 'SEO-1', robots: D + 'SEO-2', titleGrades: D + 'SEO-3',
        js: D + 'JS-1', notFound: D + '404-1', mobile: D + 'MOB-1', length: D + 'FORM-1', emailSpace: D + 'FORM-2', phonePlus: D + 'FORM-3', childName: D + 'FORM-4', aboutTypo: D + 'TXT-1', logo: D + 'NAV-1', phoneHome: D + 'NAV-3',
    },
    defects: [
        { id: D + 'FORM-2', severity: 'Medium', module: 'Enquiry form', url: u('/'), tc: 'HISTP-ENQ-005', category: 'Validation',
            title: 'Home enquiry form accepts invalid e-mail addresses with a space ("a b@x.com") or two @ ("abc@@mail.com")',
            description: 'The e-mail field of the enquiry form is a plain text field; its check lets "a b@x.com" through, so an admissions enquiry can arrive with an address nobody can reply to.',
            steps: `1. Open ${u('/')}\n2. Fill the enquiry form with e-mail "a b@x.com"\n3. Send`, expected: '"Invalid email format"', actual: 'No e-mail message (only the captcha message)', fix: 'Use type="email" and a stricter pattern (no spaces, one @), also on the server.' },
        { id: D + 'NAV-3', severity: 'Medium', module: 'Header', url: u('/faqs'), tc: 'HISTP-HDR-004/HISTP-FLOW-002', category: 'Responsive',
            title: 'Phone menu stays open after tapping "Home" - the open menu covers the home page',
            description: 'On a phone every other menu item closes the menu after opening its page; "Home" opens the home page but the menu stays open over it, so the visitor has to close it with the toggle.',
            steps: `1. Open ${u('/faqs')} on a phone (390 x 844)\n2. Tap the menu toggle\n3. Tap Home`, expected: 'Home page with the menu closed', actual: 'Home page under the open menu', fix: 'Close the menu on every menu click (not only on a route change).' },
        { id: D + 'NAV-1', severity: 'Low', module: 'Header', url: u('/faqs'), tc: 'HISTP-HDR-002', category: 'Usability',
            title: 'The header logo is not a link - clicking it does not return to the home page',
            description: 'The logo image and the "Heartfulness International School" text are plain elements; visitors expect the logo to lead home (as on HIS Kanha).', steps: `1. Open ${u('/faqs')}
2. Click the logo`, expected: 'Home page opens', actual: 'Nothing happens', fix: 'Wrap the logo in <a href="/">.' },
        { id: D + '404-1', severity: 'Medium', module: 'Health', url: u('/no-such-page-qa'), tc: 'HISTP-HLT-002', category: 'Functional',
            title: 'An unknown address shows the home page content (with HTTP 404) instead of a "page not found" message',
            description: 'Any wrong URL displays the complete home page, including the enquiry form, under the wrong address.', steps: `1. Open ${u('/no-such-page-qa')}`, expected: '"Page not found" page with a link home', actual: 'Home page content (status 404)', fix: 'Add a not-found page (Next.js not-found.js).' },
        { id: D + 'SEO-3', severity: 'Medium', module: 'SEO', url: u('/'), tc: 'HISTP-SEO-001', category: 'Content',
            title: 'Home page title advertises "Admissions Open Nursery–Grade 5" while the site says admission is open for Playgroup to Preschool-3 (UKG)',
            description: 'Title "Heartfulness International School Tiruppur | Admissions Open Nursery–Grade 5" (and the description "Nursery–Grade 5") contradict the home page text, the FAQ answer and the curriculum page (Early Years only in 2026).',
            steps: `1. Open ${u('/')}\n2. Compare the tab title with "AY 26-27 Admission is open for Playgroup to Preschool -3 (UKG)"`, expected: 'Title and description name the classes really open', actual: 'Nursery–Grade 5', fix: 'Correct the page metadata.' },
        { id: D + 'MOB-1', severity: 'Low', module: 'Phone', url: u('/'), tc: 'HISTP-MOB-001', category: 'Responsive',
            title: 'On a phone (390 px) pages scroll sideways - the ▶ arrows of the home photo strips stick out 16 px, the admissions banner text 2-19 px on other pages',
            description: 'The right arrow buttons of the "Why choose" photo strips are placed 40 px outside the 1100 px strip; on a phone they end beyond the screen, so the whole page moves sideways when swiped. On the other pages the top admissions banner line is wider than the screen (2-19 px depending on the page).', steps: `1. Open ${u('/')} on a phone (390 x 844)
2. Swipe left`, expected: 'No horizontal scroll', actual: 'Page 16 px wider than the screen', fix: 'Place the arrows inside the strip on small screens or clip the section (overflow-x: hidden).' },
        { id: D + 'A11Y-1', severity: 'Low', module: 'Accessibility', url: u('/contact'), tc: 'HISTP-A11Y-001', category: 'Accessibility',
            title: 'Social icons carry a staff member\'s name as their alt text and the footer map icon has no name',
            description: 'The Instagram / Facebook / X / YouTube icons in the footer (and the YouTube icon on the contact and home blocks) have the alt text of a person\'s name instead of the network; the footer map icon link has no text at all. Screen readers announce a person\'s name or just "link".',
            steps: `1. Open ${u('/contact')}\n2. Inspect the social icons and the footer map icon`, expected: 'alt "Instagram", "Facebook", "X", "YouTube"; map link "Google Maps"', actual: 'A person\'s name / empty', fix: 'Correct the alt texts in the CMS / component.' },
        { id: D + 'MAP-1', severity: 'Low', module: 'Footer', url: u('/contact'), tc: 'HISTP-FTR-002/HISTP-CON-001', category: 'Usability',
            title: 'Map links (footer icon and "Google map" on the contact page) open Google Maps in the same tab - the visitor leaves the school site',
            description: 'All other external links (socials, Apply now) open in a new tab.', steps: `1. Open ${u('/contact')}\n2. Click "Google map"`, expected: 'New tab', actual: 'Same tab', fix: 'Add target="_blank" rel="noopener".' },
        { id: D + 'FORM-1', severity: 'Low', module: 'Enquiry form', url: u('/'), tc: 'HISTP-ENQ-006', category: 'Validation',
            title: 'Enquiry and contact form fields have no length limit (300-character name, 5000-character message accepted)',
            description: 'No maxLength on any field.', steps: `1. Open ${u('/')}\n2. Paste 300 characters in First Name`, expected: 'Limited (e.g. 50 / 2000)', actual: 'Accepted', fix: 'Add maxLength and server-side limits.' },
        { id: D + 'FORM-3', severity: 'Low', module: 'Enquiry form', url: u('/'), tc: 'HISTP-ENQ-004', category: 'Validation',
            title: 'Phone "+91 98765 43210" (12 digits with country code and spaces) is rejected as "Enter valid 10–12 digit phone number"',
            description: 'Parents commonly type the number with +91 and spaces; the message says 10-12 digits are allowed but the field refuses any "+" or space.', steps: `1. Open ${u('/')}\n2. Phone "+91 98765 43210"\n3. Send`, expected: 'Accepted (or the message explains the format)', actual: 'Rejected', fix: 'Strip spaces / "+" before checking, or say "digits only".' },
        { id: D + 'FORM-4', severity: 'Low', module: 'Enquiry form', url: u('/'), tc: 'HISTP-ENQ-003', category: 'Validation',
            title: 'Child name accepts digits ("99") while First and Last name only allow letters',
            description: 'Inconsistent name rules in the same form.', steps: `1. Open ${u('/')}\n2. Child name "99", other fields valid\n3. Send`, expected: '"Only alphabets allowed"', actual: 'No message', fix: 'Apply the letters rule to Child name.' },
        { id: D + 'A11Y-2', severity: 'Low', module: 'FAQs', url: u('/faqs'), tc: 'HISTP-FAQ-003', category: 'Accessibility',
            title: 'FAQ questions have no aria-expanded - screen readers cannot tell if an answer is open',
            description: 'The question buttons toggle the answers but never set aria-expanded / aria-controls.', steps: `1. Open ${u('/faqs')}\n2. Inspect a question`, expected: 'aria-expanded false / true', actual: 'Missing', fix: 'Set aria-expanded and aria-controls.' },
        { id: D + 'SEO-1', severity: 'Low', module: 'SEO', url: u('/'), tc: 'HISTP-SEO-002', category: 'SEO',
            title: 'Home page has two H1 headings ("Why choose HIS Tiruppur?" and "What’s best for your child?")',
            description: 'The main page heading should be the only H1.', steps: `1. Open ${u('/')}\n2. Count h1`, expected: '1', actual: '2', fix: 'Make the section headings H2.' },
        { id: D + 'SEO-2', severity: 'Low', module: 'SEO', url: u('/'), tc: 'HISTP-SEO-003', category: 'SEO',
            title: 'No robots.txt, no sitemap.xml (both 404) and no canonical links', description: 'Search engines get no sitemap and no canonical URL.',
            steps: `1. Open ${u('/robots.txt')} and ${u('/sitemap.xml')}`, expected: '200', actual: '404; no canonical', fix: 'Add robots.txt, sitemap.xml and canonical links (on production).' },
        { id: D + 'JS-1', severity: 'Low', module: 'Health', url: u('/'), tc: 'HISTP-HLT-001', category: 'Technical',
            title: 'Every page throws React error #418 (server / browser HTML mismatch) on load',
            description: '"Minified React error #418" on all pages - React re-renders the page in the browser.', steps: `1. Open ${u('/')} with the console open`, expected: 'No error', actual: 'React error #418', fix: 'Remove values that differ between server and browser render.' },
        { id: D + 'TXT-1', severity: 'Low', module: 'About', url: u('/about'), tc: 'HISTP-ABT-001', category: 'Content',
            title: 'About page typos: "were about more than academics" (we\'re) and "They feel question, analyse"',
            description: 'Visible grammar mistakes in the Our Story text.', steps: `1. Open ${u('/about')}\n2. Read the bullet points`, expected: '"we\'re about more than academics"; "They feel, question, analyse"', actual: 'As shown', fix: 'Correct the text in the CMS.' },
    ],
    observations: [
        { id: 'OBS-HISTP-1', type: 'Scope', module: 'Forms', url: u('/'), title: 'Both forms are protected by Google reCAPTCHA; the automation never solves it, so a real enquiry is never sent. Delivery is covered by the manual cases HISTP-MAN-001 / 002.', tc: 'HISTP-ENQ-007', owner: 'QA' },
        { id: 'OBS-HISTP-2', type: 'Usability', module: 'Forms', url: u('/'), title: 'The enquiry form\'s e-mail is a text field (site message "Invalid email format") while the contact form\'s is type=email (browser bubble) - two styles of message for the same field.', tc: 'HISTP-CON-004', owner: 'Dev team' },
        { id: 'OBS-HISTP-3', type: 'Usability', module: 'Home', url: u('/'), title: 'Photos in the "Why choose" strips show a pointer cursor and a hover effect but clicking does nothing - a larger view would help.', tc: 'HISTP-HOME-003', owner: 'Dev team' },
        { id: 'OBS-HISTP-4', type: 'Content', module: 'Footer', url: u('/'), title: 'The footer Facebook link ends with a stray "#" (profile.php?id=...#); the contact page link does not.', tc: 'HISTP-FTR-003', owner: 'Content team' },
        { id: 'OBS-HISTP-5', type: 'Usability', module: 'Home', url: u('/'), title: '"Grade looking for" is a free-text field; a list of the classes open (Playgroup ... UKG) would avoid unusable answers.', tc: 'HISTP-ENQ-002', owner: 'Dev team' },
        { id: 'OBS-HISTP-6', type: 'Availability', module: 'Header', url: u('/'), title: 'The Apply now portal (thlc.myclassboard.com) did not answer during the 09-Dec-2026 runs (requests timed out). Apply now itself works - it opens the right address in a new tab; the external portal is outside this site and is checked manually (HISTP-MAN-003).', tc: 'HISTP-HDR-003', owner: 'Admissions / vendor' },
    ],
};

module.exports = build(S);
