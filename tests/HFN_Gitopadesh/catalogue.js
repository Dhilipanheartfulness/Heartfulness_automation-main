// HFN Gitopadesh - Gitopadesh courses on the Heartfulness Education Trust site (QA / staging) - ONE catalogue for the automation
// suite AND the QA workbooks (scripts/Heartfulness.org/build_app_reports.py). Verified on awsstaging 07-Dec-2026.
//
// Scope agreed with the tester (07-Dec-2026):
//  * Courses Viśva-sākṣī, Sthitaprajña, Prajña, Vidyārthi: full form validation, price per option, every language.
//  * Payments (Razorpay TEST mode only): ONE course covers every payment mode (netbanking, card, UPI); the others use netbanking.
//    Per course one language is the FAILURE scenario, every other language a SUCCESS scenario.
//  * Practitioner "Yes" -> ID Number must be 6 letters + 3 digits (e.g. CVCVCV111) and Years of Practice.
//  * Confirmation e-mail checked in a public Mailinator inbox (unique per registration).
//  * Vidyārthi Plus is "Out of Stock" (no Register button). The "Gitopadesh Summit" banner button is NEVER clicked.
//  * Header / footer links: redirection checks only - the focus is the course flow.

const BASE = (process.env.GITO_URL || 'https://awsstaging.heartfulness.org').replace(/\/$/, '');
const u = (p) => BASE + p;
const COURSES_PAGE = u('/education/gitopadesh-courses/');

// One entry per course. ages = <option> values; levels = course options with their prices.
const COURSES = [
    { code: 'VS', name: 'Viśva-sākṣī', ascii: 'Visvasakshi', path: '/education/visvasakshi/', parent: true, languages: null, langText: 'Available in English only',
        audience: '10-21 Years', levels: [{ id: 'level-0', label: /Viśva-sākṣī \(Module 1 & 2\)\s*–\s*INR 1500 \/ USD 30/, inr: 1500, usd: 30 }],
        ages: ['10 - 14', '15 - 21'], batch: true, schedule: true, pnr: 'vsakshi_', success: '/education/visvasakshi-payment-success/', failure: '/education/visvasakshi-payment-failure/',
        mailCourse: /Visvasakshi|Vi[sś]va/i, failLang: null },
    { code: 'SP', name: 'Sthitaprajña', ascii: 'Sthitaprajna', path: '/education/sthitaprajna/', parent: false, languages: ['English', 'Telugu', 'Hindi', 'Malayalam', 'Kannada'],
        langText: 'Available in English, Hindi, Telugu, Malayalam and Kannada', audience: '22 Years & above', levels: [{ id: 'level-0', label: /Sthitaprajña\s*–\s*INR 3000 \/ USD 40/, inr: 3000, usd: 40 }],
        ages: ['22 - 30', '31 - 40', '41 - 50', '51 - 60', '61 - 70', '70 & above'], batch: true, schedule: true, pnr: 'sprajna_', success: '/education/sthitaprajna-payment-success/',
        failure: '/education/sthitaprajna-payment-failure/', mailCourse: /Sthitapraj/i, failLang: 'Kannada' },
    { code: 'PR', name: 'Prajña', ascii: 'Prajna', path: '/education/prajna-2026/', parent: true, languages: null, langText: 'Available in English', audience: '5-15 Years',
        levels: [{ id: 'level-0', label: /Prajña \(Module 1 & 2\)\s*–\s*Free/, free: true }, { id: 'level-1', label: /Prajña \(Module 3 & 4\)\s*–\s*INR 1000 \/ USD 15/, inr: 1000, usd: 15 }],
        ages: ['5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'], batch: false, schedule: false, pnr: 'prajna_', success: '/education/prajna-2026-payment-success/',
        failure: '/education/prajna-2026-payment-failure/', mailCourse: /Praj/i, failLang: null },
    { code: 'VD', name: 'Vidyārthi', ascii: 'Vidyarthi', path: '/education/vidyarthi-1/', parent: true,
        languages: ['English', 'Hindi', 'Telugu', 'Tamil', 'Gujarati', 'Malayalam', 'Kannada', 'Bengali', 'Marathi'],
        langText: 'Available in English, Hindi, Telugu, Tamil, Gujarati, Malayalam, Kannada, Bengali, Marathi', audience: '5 to 15 years',
        levels: [{ id: 'level-0', label: /Vidyārthi\s*–\s*Modules 1, 2, 3 & 4 \(20 Themes\)\s*INR 2500 \/ USD 30/, inr: 2500, usd: 30 }],
        // Tamil replaces the full course by two halves (SKU 2209 / 2210)
        langLevels: { Tamil: [{ id: 'level-1', label: /Vidyārthi\s*–\s*Modules 1, 2, 3 & 4 \(1 to 10 Themes\)\s*INR 1250 \/ USD 15/, inr: 1250, usd: 15 },
            { id: 'level-2', label: /Vidyārthi\s*–\s*Modules 1, 2, 3 & 4 \(11 to 20 Themes\)\s*INR 1250 \/ USD 15/, inr: 1250, usd: 15 }] },
        ages: ['5 - 9', '10 - 15'], batch: true, schedule: true, pnr: 'vidhya_', success: '/education/vidyarthi-payment-success/', failure: '/education/vidyarthi-payment-failure/',
        mailCourse: /Vidy/i, failLang: 'Marathi' },
].map((c) => ({ ...c, url: u(c.path), paid: c.levels.find((l) => !l.free) }));
/** The paid option used for a payment in a language (Vidyārthi Tamil: the 11-20 themes half). */
const paidLevel = (c, lang) => (c.langLevels && c.langLevels[lang] ? c.langLevels[lang][c.langLevels[lang].length - 1] : c.paid);
const course = (code) => COURSES.find((c) => c.code === code);

// ID Number rule given by the tester: 6 letters followed by 3 digits (e.g. CVCVCV111)
const HFN_ID_RULE = /^[A-Za-z]{6}[0-9]{3}$/;
const HFN_ID_VALID = ['CVCVCV111', 'ABCDEF123'];
const HFN_ID_INVALID = ['ABC', '12345', 'ABCDEF12', 'ABCDE1234', 'ABCDEF1234', '111CVCVCV', 'ABCD12345', 'ABC DEF111', 'ABC@EF111'];

const app = {
    code: 'gito',
    name: 'HFN Gitopadesh - Gitopadesh courses (Heartfulness Education Trust)',
    prefix: 'HFN_Gitopadesh',
    docsDir: 'HFN_Gitopadesh',
    base: COURSES_PAGE,
    env: 'QA / Staging (awsstaging.heartfulness.org) - Razorpay TEST mode',
    pre: 'Browser open; staging site reachable; Razorpay checkout in Test Mode (key rzp_test_...); mailinator.com reachable for the confirmation e-mails',
    scope: 'Gitopadesh courses page (course cards, Register Now in a new tab, Vidyārthi Plus out of stock, header / footer redirections), the registration forms of ' +
        'Viśva-sākṣī, Sthitaprajña, Prajña and Vidyārthi (every field validation, practitioner ID / years, price per option, INR / USD by country, language translations, ' +
        'age / batch / schedule / time combinations), and the payment flow in Razorpay TEST mode: netbanking success / failure for every language, card and UPI on ' +
        'Viśva-sākṣī, success / failure pages, amount and currency, the confirmation e-mail (Mailinator) and duplicate e-mail protection. ' +
        'Validation scenarios never submit the form (the submit request is blocked); only payment scenarios create QA registrations. ' +
        'Out of scope: the Gitopadesh Summit banner button (never clicked), real (live) payments, donations.heartfulness.org (Prajña free module - redirect only).',
    run: 'npm run test:hfn-gitopadesh   (= npx playwright test tests/HFN_Gitopadesh --project=chromium --workers=4 --retries=1)',
    report: 'npm run report:hfn-gitopadesh',
};

const cases = {};
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || COURSES_PAGE, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '' };
}

// ---------- 01 Courses page + links ----------
const CP = '01_CoursesPage.spec.js';
add('GITO-CRS-001', 'Gitopadesh courses page loads (HTTP 200) with the title, "Individual Courses" and all 5 courses with their descriptions', { module: 'Courses page', feature: 'Page load', spec: CP, type: 'Smoke', priority: 'P1',
    steps: '1. Open the Gitopadesh courses page', expected: 'HTTP 200; tab title "GITOPADESH COURSES"; Viśva-sākṣī, Sthitaprajña, Prajña, Vidyārthi, Vidyārthi Plus each with its description' });
COURSES.forEach((c, i) => add(`GITO-CRS-00${i + 2}`, `${c.name}: "Register Now" opens the ${c.name} registration form in a new tab`, { module: 'Courses page', feature: 'Register Now', spec: CP, type: 'Navigation', priority: 'P1',
    newTab: c.path, steps: `1. Click "Register Now" under ${c.name}\n2. Check the new tab\n3. Close it`, expected: `New tab opens ${c.url} with the registration form; the courses page stays open` }));
add('GITO-CRS-006', 'Vidyārthi Plus shows "Out of Stock" and has no Register Now link (cannot be registered)', { module: 'Courses page', feature: 'Vidyārthi Plus', spec: CP, priority: 'P1',
    steps: '1. Find the Vidyārthi Plus card', expected: '"Out of Stock" shown; no clickable registration link' });
add('GITO-CRS-007', '"Our Courses" moves to the courses section', { module: 'Courses page', feature: 'Our Courses', spec: CP, type: 'Navigation', steps: '1. Click "Our Courses"', expected: 'URL #know-more; "Individual Courses" in view' });
add('GITO-CRS-008', '"Gitopadesh Summit" banner button points to the summit page in a new tab (NOT clicked, as agreed)', { module: 'Courses page', feature: 'Gitopadesh Summit', spec: CP, newTab: 'gitopadesh-summit',
    steps: '1. Read the button link (do not click)', expected: 'href .../education/gitopadesh-summit/, target _blank, the page responds' });
add('GITO-CRS-009', 'Contact line shows the WhatsApp numbers and a working gitopadesh@heartfulness.org mail link', { module: 'Courses page', feature: 'Contact', spec: CP,
    steps: '1. Read "For questions and clarifications"', expected: '+91 9840294781, +91 9704463483; mailto:gitopadesh@heartfulness.org' });
add('GITO-CRS-010', 'Header logo opens the Education home page', { module: 'Header', feature: 'Logo', spec: CP, type: 'Navigation', steps: '1. Click the logo', expected: '/education/ opens' });
[['Education', '/education/training-and-curriculum/'], ['Fellowship', '/education/fellowship/'], ['Essay Event', '/education/essay-event/']].forEach(([m, p], i) =>
    add(`GITO-HDR-00${i + 1}`, `Header menu "${m}" opens ${p}`, { module: 'Header', feature: `${m} menu`, spec: CP, type: 'Navigation', steps: `1. Click "${m}" in the header\n2. Back`, expected: `${p} opens in the same tab` }));
add('GITO-HDR-004', 'Header menu "Heartfulness Research Centre" opens the research centre page in a new tab', { module: 'Header', feature: 'Research Centre menu', spec: CP, type: 'Navigation', newTab: '/education/heartfulness-research-centre/',
    steps: '1. Click "Heartfulness Research Centre"\n2. Check the new tab, close it', expected: 'New tab opens /education/heartfulness-research-centre/' });
add('GITO-HDR-005', 'Header menu "Yoga" and "Donate" point to working pages', { module: 'Header', feature: 'Yoga / Donate', spec: CP, type: 'Navigation',
    steps: '1. Read the Yoga and Donate links\n2. Request each', expected: 'heartfulness.org/yoga and donations.heartfulness.org/help respond' });
// Footer: every visible link is REALLY clicked; a new tab is checked for its address and closed (landing pages verified 07-Dec-2026).
// "Heartfulness Institute" (heartfulnessinstitute.org) is in the footer HTML but hidden (display:none) - a user cannot click it.
const FOOTER = [
    { id: 'GITO-FTR-001', column: 'Institute', links: [
        ['Education', /^https:\/\/heartfulness\.org\/education\//], // lands on .../heartfulness-research-centre/ - OBS-GITO-10
        ['Continual Medical Education', /heartfulnessinstitute\.org\/healthcare/],
        ['Yoga Teachers Training Certification', /yogaacademy\.heartfulness\.org/],
        ['Heartfulness Research', /heartfulnessinstitute\.org\/research/]] },
    { id: 'GITO-FTR-002', column: 'Quick Links', links: [
        ['Daaji', /daaji\.org/],
        ['Sahaj Marg', /sahajmarg\.org/],
        ['Kanha Shanti Vanam', /heartfulness\.org\/kanha|kanha\.sahajmarg\.org/],
        ['Green Kanha', /heartfulness\.org\/kanha\/green-initiatives/],
        ['Gurugram Meditation Center', /heartfulness\.org\/(meditation-center-in-gurugram|gurugram)/],
        ['Shri Ram Chandra Mission', /srcm\.org/],
        ['Spirituality Foundation', /spiritualityfoundation\.org/]] },
    { id: 'GITO-FTR-003', column: 'Related Links + Heartfulness Magazine', links: [
        ['Publications', /hfnlife\.com/],
        ['Digital Store', /hfnlife\.com/],
        ['HFNLife online store', /hfnlife\.com/],
        ['Newsletter', /heartfulness\.org\/subscriptions/],
        ['Magazine Issue', /heartfulness\.org\/magazine|heartfulnessmagazine\.com/]] },
    { id: 'GITO-FTR-004', column: 'Social icons', social: true, links: [
        ['Facebook', /facebook\.com\/.*practiceheartfulness/i],
        ['Twitter', /(twitter|x)\.com\/.*heartful_ness/i],
        ['YouTube', /youtube\.com\/channel\/UCoG2o8WtvYh8sCS40pUFtCg|accounts\.google\.com\/.*youtube/i],
        ['Linkedin', /linkedin\.com\/.*heartfulness/i],
        ['Instagram', /instagram\.com\/.*heartfulness/i],
        ['Telegram', /t\.me\/heartfulness/]] },
    { id: 'GITO-FTR-005', column: 'Legal', sameTab: true, links: [
        ['Terms of Use', /heartfulness\.org\/(global|en)\/terms/],
        ['Privacy & Cookie Policy', /heartfulness\.org\/(global|en)\/privacy-policy/]] },
];
for (const f of FOOTER) {
    const names = f.links.map(([n]) => n).join(', ');
    add(f.id, f.sameTab ? `Footer ${f.column}: ${names} open in the same tab` : `Footer ${f.column}: clicking ${names} opens each page in a new tab`, { module: 'Footer', feature: f.column, spec: CP, type: 'Navigation',
        newTab: f.sameTab ? '' : f.links.map(([, re]) => re.source.replace(/\\/g, '')).join(' | '),
        steps: f.sameTab ? '1. Click each link\n2. Check the page\n3. Back' : `1. Accept the cookie bar\n2. Click each link${f.social ? ' (icon)' : ''}\n3. Check the new tab's address\n4. Close it`,
        expected: f.sameTab ? 'Each page opens in the same tab; Back returns to the courses page' : 'Each click opens a new tab with the expected site; the courses page stays open' });
}

// ---------- 02 Registration forms (validation - nothing is submitted) ----------
const FS = '02_Forms.spec.js';
for (const c of COURSES) {
    const F = (n) => `GITO-${c.code}-F${String(n).padStart(2, '0')}`;
    const M = { module: `${c.name} form`, url: c.url, spec: FS };
    add(F(1), `${c.name}: registration page loads with the course details (${c.audience}, ${c.langText}) and the registration form`, { ...M, feature: 'Page load', type: 'Smoke', priority: 'P1',
        steps: `1. Open ${c.url}`, expected: `HTTP 200; course facts shown; "${c.name} – Registration" form with SUBMIT` });
    add(F(2), `${c.name}: submitting the empty form shows "required" under every mandatory field and is not sent`, { ...M, feature: 'Mandatory fields', priority: 'P1',
        steps: '1. Click the submit button without filling anything', expected: 'A required message for every mandatory field; "Please correct errors before submitting this form."; no registration is sent' });
    add(F(3), `${c.name}: names are turned to UPPER case and digits / symbols are rejected ("Please enter a valid name.")`, { ...M, feature: 'Name fields', data: 'ram -> RAM; RAM1, R@M',
        steps: '1. Type "ram" in each name field\n2. Type "RAM1" / "R@M"', expected: 'Shown as RAM; "Please enter a valid name." for digits / symbols' });
    add(F(4), `${c.name}: WhatsApp number - letters, too short and too long numbers are rejected; a valid number is accepted with the "cannot be changed" note`, { ...M, feature: 'WhatsApp number',
        data: 'abcdefghij, 123, 98765432101234, 9876543210', steps: '1. Country code +91 (India)\n2. Enter each number', expected: '"Please enter a valid mobile number" for invalid; valid: no error + "This WhatsApp Number can not be changed after registration"' });
    add(F(5), `${c.name}: e-mail - invalid formats rejected, typed capitals turned to lower case, a new e-mail accepted with the "cannot be changed" note`, { ...M, feature: 'Email ID',
        data: 'abc, abc@, abc@mail.c, abc@@mail.com, abc@mail (no domain ending), QA.TEST@MAILINATOR.COM', steps: '1. Enter each e-mail', expected: '"Please enter a valid email id" for invalid; capitals lower-cased; valid: no error + "This email can not be changed after registration"' });
    add(F(6), `${c.name}: State and City reject digits / symbols ("Please enter a valid state / city")`, { ...M, feature: 'State / City', data: 'State 123, City @@',
        steps: '1. Enter digits / symbols\n2. Enter "Telangana" / "Hyderabad"', expected: 'Error for invalid; no error for letters' });
    add(F(7), `${c.name}: Country and Country Code accept only list values ("Invalid country" / "Invalid country code")`, { ...M, feature: 'Country / Country Code', data: 'Abcdxyz',
        steps: '1. Type a value that is not in the list into Country and Country Code', expected: '"Invalid country" / "Invalid country code"' });
    add(F(8), `${c.name}: Country India selects INR, any other country selects USD (price ${c.paid.inr ? `INR ${c.paid.inr} / USD ${c.paid.usd}` : ''})`, { ...M, feature: 'Currency', priority: 'P1', data: 'India, United States',
        steps: '1. Select country India\n2. Select United States', expected: 'India: only INR shown and selected; United States: only USD shown and selected' });
    add(F(9), `${c.name}: "Are you a Heartfulness practitioner" Yes shows ID Number* and Years of Practice*; No hides and clears them`, { ...M, feature: 'Practitioner', priority: 'P1',
        steps: '1. Click Yes\n2. Enter values\n3. Click No', expected: 'Yes: both fields with *; No: fields hidden and emptied' });
    add(F(10), `${c.name}: practitioner ID Number in the format 6 letters + 3 digits (CVCVCV111) is accepted`, { ...M, feature: 'Practitioner ID', priority: 'P1', data: HFN_ID_VALID.join(', '),
        steps: '1. Yes\n2. Enter each valid ID', expected: 'No error' });
    add(F(11), `${c.name}: practitioner ID Number NOT in the format 6 letters + 3 digits is rejected`, { ...M, feature: 'Practitioner ID', priority: 'P1', data: HFN_ID_INVALID.join(', '),
        steps: '1. Yes\n2. Enter each invalid ID', expected: '"Enter a valid HFN id" for every value' });
    add(F(12), `${c.name}: Years of Practice accepts 0-99 and rejects letters, negative, decimal and 3-digit values`, { ...M, feature: 'Years of Practice', data: '0, 5, 10 valid; ab, -5, 1.5, 100 invalid',
        steps: '1. Yes\n2. Enter each value', expected: 'Valid: no error; invalid: "Enter a valid year"' });
    add(F(13), `${c.name}: practitioner Yes with ID Number and Years of Practice empty - both are required on submit`, { ...M, feature: 'Practitioner', priority: 'P1',
        steps: '1. Fill the form validly\n2. Yes, leave ID / Years empty\n3. Submit', expected: '"This is a required field" under ID Number and Years of Practice; not sent' });
    add(F(14), `${c.name}: course option${c.levels.length > 1 ? 's' : ''} and price shown (${c.levels.map((l) => (l.free ? 'Module 1 & 2 Free' : `INR ${l.inr} / USD ${l.usd}`)).join(' | ')}${c.langLevels ? '; Tamil: 2 × INR 1250 / USD 15' : ''})`, { ...M, feature: 'Course & price', priority: 'P1',
        steps: '1. Read "Please select your course"', expected: c.levels.length > 1 ? 'Module 1 & 2 Free ("Register & Donate"); Module 3 & 4 INR 1000 / USD 15 ("Register & Pay")' 
            : c.langLevels ? 'Full course INR 2500 / USD 30 preselected; for Tamil the two halves (1 to 10 / 11 to 20 Themes) INR 1250 / USD 15 each' : 'The course with its INR / USD price, preselected' });
    add(F(15), `${c.name}: Age offers ${c.ages.join(', ')}`, { ...M, feature: 'Age', type: 'UI', steps: '1. Open the Age list', expected: c.ages.join(', ') });
    if (c.batch) add(F(16), `${c.name}: every ${c.languages ? 'language × ' : ''}age × batch combination offers a class schedule and a time (no dead end)`, { ...M, feature: 'Batch / schedule / time', priority: 'P1',
        steps: `1. For every ${c.languages ? 'language, ' : ''}age and visible batch\n2. Read the schedule and time options`, expected: 'At least one schedule and one time are shown and can be selected' });
    if (c.languages) add(F(17), `${c.name}: English is preselected; choosing each language (${c.languages.join(', ')}) shows the form labels in that language and resets age / batch`, { ...M, feature: 'Language', priority: 'P1',
        steps: '1. Check the preselected language\n2. Choose age / batch\n3. Select each language\n4. Read the labels', expected: 'English preselected; translated labels for non-English languages; age / batch cleared after a language change' });
    add(F(18), `${c.name}: all 4 consent check-boxes are mandatory`, { ...M, feature: 'Consent', steps: '1. Fill the form validly, leave the check-boxes unticked\n2. Submit', expected: 'Required message under each check-box; not sent' });
    add(F(19), `${c.name}: a completely valid form passes validation and is sent (request blocked in this test)`, { ...M, feature: 'Valid form', priority: 'P1',
        steps: '1. Fill every field validly\n2. Submit', expected: 'No error; the registration request is sent (blocked by the test, so nothing is created)' });
}

// ---------- 03 Payments (Razorpay TEST mode) ----------
// Each payment scenario pays and checks the result page; the confirmation e-mails of a group are checked TOGETHER by the
// group's last scenario (GITO-<course>-MAIL-n) - by then the mails have arrived, so no scenario waits for its own mail.
const PS = '03_Payments.spec.js';
const VS = course('VS');
const RESULT_OK = (inr) => `Razorpay (test key) with ₹${inr.toLocaleString('en-IN')}; "Payment Successful", status PAYMENT_COMPLETED, amount ${inr}.00 INR, registration number <prefix><number> (e-mail: see the group's MAIL scenario)`;
const RESULT_FAIL = 'Razorpay shows "Payment could not be completed"; after "Yes, exit" the site shows "Payment Failed - Please do the registration again" (no e-mail: see the group\'s MAIL scenario)';
add('GITO-VS-PAY-NB-S', 'Viśva-sākṣī (English) - NETBANKING payment SUCCESS (practitioner Yes, CVCVCV111): success page, amount INR 1500, the paid e-mail is then blocked for a second registration',
    { module: 'Payments', feature: 'All payment modes - Netbanking', url: VS.url, spec: PS, type: 'E2E', priority: 'P1', data: 'Netbanking > State Bank of India > Success',
        steps: '1. Fill the form (India, practitioner Yes CVCVCV111 / 5 years)\n2. Register & Pay\n3. Razorpay: mobile, Netbanking, State Bank of India\n4. Demo bank: Success\n5. Check the success page\n6. Enter the same e-mail on a new form',
        expected: RESULT_OK(1500) + '; "Email id already registered" on the new form' });
add('GITO-VS-PAY-CARD-S', 'Viśva-sākṣī (English) - CARD payment SUCCESS: success page, amount INR 1500', { module: 'Payments', feature: 'All payment modes - Card', url: VS.url, spec: PS, type: 'E2E', priority: 'P1',
    data: 'Test card 4111 1111 1111 1111, 12/30, CVV 123', steps: '1. Fill and submit the form\n2. Razorpay: Cards, enter the test card, Continue, "Maybe later"\n3. Demo bank: Success\n4. Check the success page', expected: RESULT_OK(1500) });
add('GITO-VS-PAY-UPI', 'Viśva-sākṣī - UPI payment option is offered (UPI QR shown)', { module: 'Payments', feature: 'All payment modes - UPI', url: VS.url, spec: PS, type: 'E2E',
    steps: '1. Fill and submit the form\n2. Razorpay: UPI', expected: 'UPI option with the UPI QR code is shown (a test-mode QR cannot be paid automatically - see OBS-GITO-2)' });
for (const c of COURSES) {
    const langs = c.languages || ['English'];
    const M = { module: 'Payments', url: c.url, spec: PS, type: 'E2E', priority: 'P1' };
    for (const lang of langs) {
        const lvl = paidLevel(c, lang);
        const fail = c.failLang ? lang === c.failLang : false;
        if (c.code === 'VS') continue; // VS success = GITO-VS-PAY-NB-S; VS failure below
        add(`GITO-${c.code}-PAY-${lang.slice(0, 3).toUpperCase()}-${fail ? 'F' : 'S'}`, `${c.name} (${lang}${c.code === 'PR' ? ', Module 3 & 4' : lvl !== c.paid ? ', 11 to 20 Themes' : ''}) - netbanking payment ${fail ? 'FAILURE: Razorpay "Payment could not be completed", exit to the failure page' : `SUCCESS: success page, amount INR ${lvl.inr}`}`,
            { ...M, feature: fail ? 'Payment failure' : 'Payment success', data: `Language ${lang}; Netbanking > State Bank of India > ${fail ? 'Failure' : 'Success'}`,
                steps: `1. Fill the form in ${lang} (India)\n2. Register & Pay\n3. Razorpay: Netbanking > State Bank of India\n4. Demo bank: ${fail ? 'Failure\n5. Close the checkout, "Yes, exit"\n6' : 'Success\n5'}. Check the result page`,
                expected: fail ? RESULT_FAIL : RESULT_OK(lvl.inr) });
    }
    if (!c.failLang) add(`GITO-${c.code}-PAY-ENG-F`, `${c.name} (English${c.code === 'PR' ? ', Module 3 & 4' : ''}) - netbanking payment FAILURE: Razorpay "Payment could not be completed", exit to the failure page`,
        { ...M, feature: 'Payment failure', data: 'Netbanking > State Bank of India > Failure', steps: '1. Fill and submit\n2. Netbanking > State Bank of India\n3. Demo bank: Failure\n4. Close the checkout, "Yes, exit"\n5. Check the result page',
            expected: RESULT_FAIL });
    add(`GITO-${c.code}-PAY-USD`, `${c.name}: a registration from outside India (United States) is charged in USD ${c.paid.usd} on the payment page`, { ...M, feature: 'Amount by currency', data: 'Country United States, +1 2015550123',
        steps: '1. Fill the form with country United States\n2. Register & Pay\n3. Read the payment page (no payment)', expected: `Payment page amount ${c.paid.usd}.00 USD (currency_code USD); Razorpay shows $${c.paid.usd}` });
}
add('GITO-PR-PAY-FREE', 'Prajña Module 1 & 2 (Free): the button reads "Register & Donate" and registering opens the Gitopadesh donation page (no payment, not donated)', { module: 'Payments', feature: 'Free module', url: course('PR').url, spec: PS, type: 'E2E',
    steps: '1. Select Prajña (Module 1 & 2) – Free\n2. Fill and submit', expected: 'Button "Register & Donate"; donations.heartfulness.org/gitopadesh/ opens (nothing donated)' });

// Payment groups = parallel parts of 03_Payments (each runs in order in one browser); `mail` = the group's e-mail check, run last.
const PAY_GROUPS = [
    { name: 'Viśva-sākṣī payments (1)', code: 'VS', ids: ['GITO-VS-PAY-NB-S', 'GITO-VS-PAY-CARD-S', 'GITO-VS-PAY-ENG-F'], mail: 'GITO-VS-MAIL-1' },
    { name: 'Viśva-sākṣī payments (2)', code: 'VS', ids: ['GITO-VS-PAY-UPI', 'GITO-VS-PAY-USD'] },
    { name: 'Sthitaprajña payments (1)', code: 'SP', ids: ['GITO-SP-PAY-ENG-S', 'GITO-SP-PAY-TEL-S', 'GITO-SP-PAY-HIN-S'], mail: 'GITO-SP-MAIL-1' },
    { name: 'Sthitaprajña payments (2)', code: 'SP', ids: ['GITO-SP-PAY-MAL-S', 'GITO-SP-PAY-KAN-F', 'GITO-SP-PAY-USD'], mail: 'GITO-SP-MAIL-2' },
    { name: 'Prajña payments', code: 'PR', ids: ['GITO-PR-PAY-ENG-S', 'GITO-PR-PAY-ENG-F', 'GITO-PR-PAY-USD', 'GITO-PR-PAY-FREE'], mail: 'GITO-PR-MAIL-1' },
    { name: 'Vidyārthi payments (1)', code: 'VD', ids: ['GITO-VD-PAY-ENG-S', 'GITO-VD-PAY-HIN-S', 'GITO-VD-PAY-TEL-S'], mail: 'GITO-VD-MAIL-1' },
    { name: 'Vidyārthi payments (2)', code: 'VD', ids: ['GITO-VD-PAY-TAM-S', 'GITO-VD-PAY-GUJ-S', 'GITO-VD-PAY-MAL-S'], mail: 'GITO-VD-MAIL-2' },
    { name: 'Vidyārthi payments (3)', code: 'VD', ids: ['GITO-VD-PAY-KAN-S', 'GITO-VD-PAY-BEN-S', 'GITO-VD-PAY-MAR-F', 'GITO-VD-PAY-USD'], mail: 'GITO-VD-MAIL-3' },
];
for (const g of PAY_GROUPS) {
    for (const id of g.ids) if (!cases[id]) throw new Error(`PAY_GROUPS: unknown scenario ${id}`);
    if (!g.mail) continue;
    const c = course(g.code);
    const paid = g.ids.filter((id) => /-S$/.test(id));
    const failed = g.ids.filter((id) => /-F$/.test(id));
    add(g.mail, `${c.name}: confirmation e-mails (Mailinator) for ${paid.join(', ')}${failed.length ? ` and NO e-mail for the failed payment ${failed.join(', ')}` : ''}`,
        { module: 'Confirmation e-mail', feature: 'Confirmation e-mail', url: c.url, spec: PS, type: 'E2E', priority: 'P1', data: 'One public Mailinator inbox per registration (fake names)',
            steps: '1. After the payments of the group, open each registration\'s Mailinator inbox\n2. Open "Registration Confirmation for Gitopadesh course"\n3. Check the failed payment\'s inbox (at least 60 s after the failure)',
            expected: 'Every successful payment: e-mail "Registration Confirmation for Gitopadesh course" with the registration number of its success page and the parent / student names. Failed payment: no confirmation e-mail' });
}

// ---------- Known defects (verified on staging 07-Dec-2026) ----------
const defects = [
    { id: 'DEF-GITO-HFN-1', severity: 'High', module: 'Registration forms', url: VS.url, tc: COURSES.map((c) => `GITO-${c.code}-F11`).join(' '), category: 'Validation',
        title: 'Practitioner "ID Number" accepts any letters / digits - the rule "6 letters + 3 digits" (e.g. CVCVCV111) is not enforced',
        description: 'When "Are you a Heartfulness practitioner" is Yes, the ID Number field only rejects spaces and symbols (regex /^[A-Za-z0-9]+$/). IDs such as ABC, 12345, ABCDEF12 (2 digits), ABCDE1234 (5 letters), ABCDEF1234 (4 digits) and 111CVCVCV (digits first) are accepted, so wrong practitioner IDs reach the registration. Same on all four course forms.',
        steps: `1. Open ${VS.url}\n2. Are you a Heartfulness practitioner: Yes\n3. ID Number: ABC (or 12345, ABCDEF12) and leave the field`, expected: '"Enter a valid HFN id" - only 6 letters followed by 3 digits (e.g. CVCVCV111) are accepted', actual: 'No error; the value is accepted', fix: 'Validate with /^[A-Za-z]{6}[0-9]{3}$/ (client and server) and limit the field to 9 characters.' },
    { id: 'DEF-GITO-HFN-2', severity: 'Medium', module: 'Registration forms', url: VS.url, tc: COURSES.map((c) => `GITO-${c.code}-F12`).join(' '), category: 'Validation',
        title: 'Practitioner "Years of Practice" accepts a negative value ("-5") - only non-numbers and values longer than 2 characters are rejected',
        description: 'With practitioner Yes, "Years of Practice (If yes)*" is checked with isNaN(value) || length > 2. "-5" (and e.g. "+5" or ".5") is a number of 2 characters and is accepted, so a negative number of years reaches the registration. Letters, "1.5" and "100" are rejected correctly. Same on all four course forms.',
        steps: `1. Open ${VS.url}\n2. Practitioner: Yes\n3. Years of Practice: type -5 and leave the field`, expected: '"Enter a valid year" - only whole numbers 0-99', actual: 'No error; -5 is accepted', fix: 'Validate with /^[0-9]{1,2}$/ (client and server).' },
];

defects.push({ id: 'DEF-GITO-JS-1', severity: 'Low', module: 'Vidyārthi form', url: course('VD').url, tc: 'GITO-VD-F01', category: 'Functional',
    title: 'Vidyārthi registration page throws a JavaScript error on load ("Syntax error, unrecognized expression: #class_schedule-0, #class_schedule-1, #class_schedule-2,")',
    description: 'The start-up code of the form (setTimeout in jQuery ready) uses the selector "#class_schedule-0, #class_schedule-1, #class_schedule-2," with a trailing comma. jQuery throws, so the rest of that start-up block (hiding schedules 3 / 4, showing the time slots, updateCourseOptionsByLanguage("English")) never runs. Today the language click handler repeats most of it, so the form still works, but any later change there will silently break.',
    steps: `1. Open ${course('VD').url}\n2. Open the browser console (F12)`, expected: 'No JavaScript error', actual: 'Uncaught Error: Syntax error, unrecognized expression: #class_schedule-0, #class_schedule-1, #class_schedule-2,',
    fix: "Remove the trailing comma: jQuery('#class_schedule-0, #class_schedule-1, #class_schedule-2')" });

defects.push(
    { id: 'DEF-GITO-IMG-1', severity: 'Medium', module: 'All pages', url: COURSES_PAGE, tc: 'GITO-CRS-001 ' + COURSES.map((c) => `GITO-${c.code}-F01`).join(' '), category: 'UI / Environment',
        title: 'Images loaded from prodeduwritenode.heartfulness.org do not load (HTTP 503) - the footer magazine cover on every page, and the time icons and Heartfulness logo on Sthitaprajña',
        description: 'The staging pages point some images to https://prodeduwritenode.heartfulness.org/education/wp-content/uploads/..., a host that answers 503. Broken: 2021/11/HFNmag-NOV2020_Cover.jpg (footer, all pages); 2022/04/icon_ionic-md-time.png and 2022/04/hfn_logo__2_.png (Sthitaprajña course details).',
        steps: `1. Open ${COURSES_PAGE}\n2. Scroll to the footer magazine cover\n3. Open ${course('SP').url} and look at the course details icons`, expected: 'All images load', actual: 'Broken image placeholders; the image URLs answer 503',
        fix: 'Serve the images from the site\'s own uploads (awsstaging / production) instead of the write node host.' },
    { id: 'DEF-GITO-VD-1', severity: 'High', module: 'Vidyārthi form', url: course('VD').url, tc: 'GITO-VD-F02', category: 'Validation',
        title: 'Vidyārthi: when Gender is not selected, SUBMIT silently does nothing - no "required" message is shown, so the parent cannot see why the registration does not go through',
        description: 'The submit check of the Vidyārthi form computes the error box with error_div.replace(/-d+$/, \'\') (the backslash of \\d is missing), so for "gender-0" it writes "This is a required field" into #gender-0_error, which does not exist. The form is blocked (nothing is sent) but no message appears anywhere - not even the summary "Please correct errors before submitting this form." under the button (also empty after submitting a completely empty form). The other forms show "This is a required field" under Gender.',
        steps: `1. Open ${course('VD').url}\n2. Fill every field validly but leave Gender unselected\n3. Click Register & Pay`, expected: '"This is a required field" under Gender', actual: 'Nothing happens - no message, no registration', fix: "Use error_div.replace(/-\\d+$/, '') (lines with replace(/-d+$/))." },
    { id: 'DEF-GITO-EMAIL-1', severity: 'Medium', module: 'Registration forms', url: VS.url, tc: COURSES.map((c) => `GITO-${c.code}-F05`).join(' '), category: 'Validation',
        title: 'Email ID accepts an address without a domain ending (e.g. "abc@mail") - the dot in the e-mail pattern is not escaped',
        description: 'The e-mail check uses /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+.[a-zA-Z0-9-.]+$/: the "." matches any character, so "abc@mail" (m + any + il) passes and a registration can be made with an address that cannot receive the confirmation e-mail. "abc", "abc@" and "abc@mail.c" are rejected. Same on all four course forms.',
        steps: `1. Open ${VS.url}\n2. Email ID: abc@mail and leave the field`, expected: '"Please enter a valid email id"', actual: 'No error', fix: 'Escape the dot: /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]{2,}$/' },
    { id: 'DEF-GITO-LANG-1', severity: 'Medium', module: 'Sthitaprajña form', url: course('SP').url, tc: 'GITO-SP-F17', category: 'Localisation',
        title: 'Sthitaprajña: choosing Malayalam keeps every form label in English although a Malayalam translation exists (Telugu, Hindi and Kannada are translated)',
        description: 'The language handler calls reset_translate() for "English" or "Malayalam", so the Malayalam labels defined in the page script (e.g. batch_label "ബാച്ച്") are never shown. Telugu, Hindi and Kannada show their labels.',
        steps: `1. Open ${course('SP').url}\n2. Select your language: Malayalam`, expected: 'Form labels in Malayalam (as for Telugu / Hindi / Kannada)', actual: 'All labels stay in English', fix: 'Call create_translate(malayalam) for Malayalam instead of reset_translate().' },
    { id: 'DEF-GITO-UI-1', severity: 'Low', module: 'Registration forms', url: VS.url, tc: 'GITO-VS-F04 GITO-PR-F04', category: 'UI',
        title: 'Viśva-sākṣī and Prajña: the note "This WhatsApp Number can not be changed after registration" is never shown (Sthitaprajña and Vidyārthi show it)',
        description: 'After a valid WhatsApp number the script adds the note after #whatsapp_container, but the Viśva-sākṣī and Prajña forms have no element with that id, so the note is never shown. The e-mail note is shown on all forms.',
        steps: `1. Open ${VS.url}\n2. Country code +91, WhatsApp Number 9876543210, leave the field`, expected: 'Green note "This WhatsApp Number can not be changed after registration"', actual: 'No note', fix: 'Add id="whatsapp_container" to the WhatsApp field wrapper (as on Sthitaprajña / Vidyārthi).' },
);

const observations = [
    { id: 'OBS-GITO-1', type: 'Functional', module: 'Payments', url: VS.url, title: 'After a failed / cancelled Razorpay payment the failure page URL says status=PAYMENT_PENDING (not FAILED) - confirm how the order is closed in the order management service', tc: 'GITO-VS-PAY-ENG-F', owner: 'Dev team' },
    { id: 'OBS-GITO-2', type: 'Test limitation', module: 'Payments', url: VS.url, title: 'Razorpay checkout offers UPI only as a QR code (no "UPI ID" entry), so a UPI payment cannot be completed automatically in test mode - the suite checks that UPI and its QR are offered; netbanking and card are paid end to end', tc: 'GITO-VS-PAY-UPI', owner: 'QA' },
    { id: 'OBS-GITO-3', type: 'Environment', module: 'Prajña', url: course('PR').url, title: 'Prajña Module 1 & 2 (Free) "Register & Donate" sends the STAGING registration to the PRODUCTION donation site donations.heartfulness.org/gitopadesh/', tc: 'GITO-PR-PAY-FREE', owner: 'Dev team' },
    { id: 'OBS-GITO-4', type: 'Usability', module: 'Payments', url: VS.url, title: 'Razorpay asks for the mobile number again although the form already sent the WhatsApp number (phone) to the payment page', tc: 'GITO-VS-PAY-NB-S', owner: 'Dev team' },
    { id: 'OBS-GITO-5', type: 'Content', module: 'Courses page', url: COURSES_PAGE, title: 'Vidyārthi Plus is shown as "Out of Stock" (no Register button) - confirm whether the course is closed on purpose', tc: 'GITO-CRS-006', owner: 'Gitopadesh team' },
    { id: 'OBS-GITO-7', type: 'Content', module: 'Registration forms', url: course('VD').url, title: 'Every batch offered is already in the past on QA (Viśva-sākṣī October 2025; Sthitaprajña January / February / March / August 2026; Vidyārthi April / June / July / October 2026) - confirm the batch list before release', tc: COURSES.filter((c) => c.batch).map((c) => `GITO-${c.code}-F16`).join(' '), owner: 'Gitopadesh team' },
    { id: 'OBS-GITO-8', type: 'Usability', module: 'Registration forms', url: course('SP').url, title: 'Only some forms show the summary "Please correct errors before submitting this form." under the button (Sthitaprajña and Prajña have no such message area) - the user must scroll to find the field in error', tc: 'GITO-SP-F02 GITO-PR-F02', owner: 'Dev team' },
    { id: 'OBS-GITO-9', type: 'Content', module: 'Registration forms', url: course('VD').url, title: 'Form headings are written differently: "Viśva-sākṣī – Registration", "Sthitaprajña Registration", "Vidyārthi- Registration"', tc: 'GITO-SP-F01 GITO-VD-F01', owner: 'Content team' },
    { id: 'OBS-GITO-10', type: 'Content', module: 'Footer', url: COURSES_PAGE, title: 'Footer "Education" (https://heartfulness.org/education) opens the Heartfulness Research Centre page (heartfulness.org/education/heartfulness-research-centre/) instead of the Education home page - confirm the redirect', tc: 'GITO-FTR-001', owner: 'Web team' },
    { id: 'OBS-GITO-11', type: 'UI', module: 'Footer', url: COURSES_PAGE, title: 'Footer contains a hidden "Heartfulness Institute" link (display:none) - remove it or show it', tc: 'GITO-FTR-001', owner: 'Web team' },
    { id: 'OBS-GITO-6', type: 'Functional', module: 'Registration forms', url: VS.url, title: 'The duplicate-e-mail check ("Email id already registered") only blocks e-mails with a PAID registration - an unpaid attempt can be repeated with the same e-mail (looks intended)', tc: 'GITO-VS-PAY-NB-S', owner: 'Dev team' },
];

const fieldValidations = [
    ['All forms', 'First / Last name (parent and student)', 'Yes', 'Letters and spaces, shown in UPPER case', 'RAM1, R@M, (empty)', 'Please enter a valid name. / This is a required field', 'GITO-*-F02 / F03'],
    ['All forms', 'Country Code', 'Yes', 'Value from the list', 'Abcdxyz, (empty)', 'Invalid country code / This is a required field', 'GITO-*-F07'],
    ['All forms', 'WhatsApp Number', 'Yes', 'Valid mobile number for the country code (libphonenumber)', 'abcdefghij, 123, 98765432101234', 'Please enter a valid mobile number', 'GITO-*-F04'],
    ['All forms', 'Email ID', 'Yes', 'Valid e-mail, lower case, not already registered (paid)', 'abc, abc@, abc@mail, abc@mail.c, a paid e-mail', 'Please enter a valid email id / Email id already registered', 'GITO-*-F05 / GITO-VS-PAY-NB-S'],
    ['All forms', 'Country', 'Yes', 'Value from the list; India -> INR, other -> USD', 'Abcdxyz', 'Invalid country', 'GITO-*-F07 / F08'],
    ['All forms', 'State, City', 'Yes', 'Letters and spaces', '123, @@', 'Please enter a valid state / city', 'GITO-*-F06'],
    ['All forms', 'Are you a Heartfulness practitioner', 'Yes', 'Yes / No', '(none)', 'This field is required', 'GITO-*-F02 / F09'],
    ['All forms', 'ID Number (If yes)', 'If Yes', '6 letters + 3 digits (CVCVCV111)', HFN_ID_INVALID.join(', '), 'Enter a valid HFN id / This is a required field (only spaces / symbols rejected today - DEF-GITO-HFN-1)', 'GITO-*-F10 / F11 / F13'],
    ['All forms', 'Years of Practice (If yes)', 'If Yes', '0-99, digits only', 'ab, -5, 100, 1.5, (empty)', 'Enter a valid year / This is a required field (-5 accepted today - DEF-GITO-HFN-2)', 'GITO-*-F12 / F13'],
    ['All forms', 'Gender', 'Yes', 'Male / Female / Prefer Not to Say', '(none)', 'This is a required field', 'GITO-*-F02'],
    ['All forms', 'Please select your course', 'Yes', 'One course option', '(none)', 'This is a required field', 'GITO-*-F02 / F14'],
    ['All forms', 'Age', 'Yes', 'One option of the list', 'Choose', 'This is a required field', 'GITO-*-F02 / F15'],
    ['Viśva-sākṣī, Sthitaprajña, Vidyārthi', 'Batch, Course Schedule, Time', 'Yes', 'Options depend on language / age / batch', 'Choose', 'This is a required field', 'GITO-*-F02 / F16'],
    ['Sthitaprajña, Vidyārthi', 'Select your language', 'Yes', 'One language (English preselected); labels translated', '-', '-', 'GITO-*-F17'],
    ['All forms', '4 consent check-boxes', 'Yes', 'All ticked', '(unticked)', 'This is a required field', 'GITO-*-F18'],
];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BASE, u, COURSES_PAGE, COURSES, course, paidLevel, PAY_GROUPS, FOOTER, HFN_ID_RULE, HFN_ID_VALID, HFN_ID_INVALID, T, KD };
