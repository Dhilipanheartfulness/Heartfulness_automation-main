// World Meditation Day (https://staging.meditationday.global/en/) - ONE catalogue for the automation suite AND the QA workbooks.
//   * the specs take every scenario title (T(id)) and every known-defect text (KD(id)) from here
//   * scripts/Heartfulness.org/build_app_reports.py builds Test Scenarios / Manual Test Cases / Issue Log from it
// Verified against the live staging site on 08-Dec-2026.
//
// Tester's validation rules (08-Dec-2026):
//   * Either Email or Mobile (WhatsApp) Number is mandatory.
//   * Duplicate validation only when BOTH Name and Email match an existing registration.
//   * No duplicate validation on the Mobile number.
// WhatsApp OTP: agreed with the tester that the OTP itself is NOT automated (it is sent by WhatsApp to a real phone) -
// the send-OTP call is intercepted (nothing is sent) and the full WhatsApp registration is a manual test case.

const BASE = (process.env.WMD_URL || 'https://staging.meditationday.global').replace(/\/$/, '');
const u = (path = '/en/') => BASE + path;
const HOME = u('/en/');
const ACH = u('/en/achievement/');
const LANGS = [
    { code: 'hi', name: 'Hindi', h1: /विश्व ध्यान दिवस/ },
    { code: 'ta', name: 'Tamil', h1: /[஀-௿]/ },
    { code: 'fr', name: 'French', h1: /Journée mondiale de la méditation/i },
    { code: 'te', name: 'Telugu', h1: /[ఀ-౿]/ },
];
// The registration API (UEP) and the WhatsApp OTP API - intercepted in the validation scenarios.
const API = {
    register: /profile\.srcm\.net\/uep\/events\/[^/]+\/registrations/,
    sendOtp: /\/wmd\/api\/v1\/sendmobileotp/,
    verifyOtp: /\/wmd\/api\/v1\/verify\w*otp|verifymobileotp/i,
};
const MSG = {
    required: 'Please fill all required fields.',
    emailOrPhone: 'Please enter your email or WhatsApp number.',
    badEmail: 'Enter a valid email address.',
    badPhone: 'WhatsApp number is invalid',
    phone10: '10 Digit number is required.',
    hint: 'Provide your email or WhatsApp number (either one is enough).',
    success: /You have successfully registered to be a part of the event/i,
    duplicate: /has already registered for the event|You have already registered/i,
    serverError: /Something went wrong/i,
};
const FAQ = [
    ['When is the live session and how long is it?', /December 21, 2026 at 8:00 PM IST/],
    ['Do I need to register for December 21?', /Registration is free/],
    ['Why do I need to verify with an OTP?', /6-digit code.*30 seconds/],
    ['How do I watch on YouTube?', /livestream link/],
    ['How should I prepare?', /quiet space/],
    ['What is Global Kindness Season?', /November 1, 2026 to January 31, 2027/],
    ['Is my kindness pledge connected to my registration?', /separate form/],
    ['How is my data used?', /not sold or shared/],
    ['Is it suitable for beginners?', /no previous experience/],
];

const app = {
    code: 'wmd',
    name: 'World Meditation Day',
    prefix: 'World_Meditation_Day',
    docsDir: 'World_Meditation_Day',
    base: HOME,
    env: 'Staging',
    pre: 'Browser open; staging site reachable; new visitor (no earlier registration in this browser)',
    scope: 'World Meditation Day site (en + hi / ta / fr / te pages): home page content, countdown, kindness counter, FAQ, WMD Achievements page, ' +
        'registration form (main + pop-up) with full field validations, the Email-or-WhatsApp rule, Name+Email duplicate rule, real e-mail registrations ' +
        'with the confirmation e-mail (Mailinator), share buttons, footer, SEO, mobile layout. ' +
        'Out of scope (agreed 08-Dec-2026): receiving the WhatsApp OTP - the send-OTP call is intercepted, the WhatsApp registration is a manual test case.',
    run: 'npx playwright test tests/World_Meditation_Day --project=chromium --workers=2 --retries=1  -  or: npm run test:wmd',
    report: 'npm run report:wmd',
};

const cases = {};
/** Register a scenario. o: { module, feature, url, steps, data, expected, type, priority, newTab, spec } */
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || HOME, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '',
        manual: !!o.manual, pre: o.pre };
    if (!o.pre) delete cases[id].pre;
}

// ---------- 01 Home page, header, Achievements, footer, languages, SEO, mobile ----------
const HP = '01_HomePage.spec.js';
add('WMD-HOME-001', 'Home page loads: title, "World Meditation Day" heading, event date Dec 21, 2026 - 8:00 PM (GMT+05:30), Register for free, no broken image', { module: 'Home', feature: 'Hero', spec: HP, type: 'UI', priority: 'P1',
    steps: `1. Open ${HOME}`, expected: 'HTTP 200; title mentions World Meditation Day; heading, date and "Register for free" visible; every image loads' });
add('WMD-HOME-002', 'Countdown shows DAYS / HOURS / MIN / SEC, matches the time left to 21-Dec-2026 8:00 PM IST and ticks every second', { module: 'Home', feature: 'Countdown', spec: HP,
    steps: '1. Read the countdown\n2. Wait 3 seconds\n3. Read it again', expected: 'Days left = days to 21-Dec-2026 20:00 IST (+/- 1); the seconds change' });
add('WMD-HOME-003', 'Stats strip shows 80+ Years Of Transformation, 20M+ Practitioners, 160+ Countries', { module: 'Home', feature: 'Stats', spec: HP, type: 'UI',
    steps: '1. Read the stats under the hero', expected: 'The three stats are shown' });
add('WMD-HOME-004', 'All content sections are shown (Why December 21 Matters, Guinness World Record, Kindness in Action, Road to one billion, About Heartfulness, Event Details, FAQ, What Happens When You Register)', { module: 'Home', feature: 'Content', spec: HP, type: 'UI',
    steps: '1. Scroll through the home page', expected: 'Every section heading is visible' });
add('WMD-HOME-005', 'Kindness counter shows a number of ACTS PLEDGED, the season dates and the goal 1,000,000,000', { module: 'Home', feature: 'Kindness counter', spec: HP,
    steps: '1. Scroll to "Road to one billion acts of kindness"', expected: 'Counter > 0, "Season: Nov 1, 2026 – Jan 31, 2027", "Goal: 1,000,000,000"' });
add('WMD-HOME-006', 'Global Kindness Season section "Take the Pledge" opens the Global Kindness pledge site in a new tab', { module: 'Home', feature: 'Take the Pledge', spec: HP, type: 'Navigation', newTab: 'staging.df6nlxn40qi0v.amplifyapp.com (pledge site)',
    steps: '1. Click "Take the Pledge"\n2. Check the new tab, close it', expected: 'New tab opens the pledge site; the event page stays open' });
add('WMD-HOME-007', '"Pasalo Palante" opens pasalopalante.com in a new tab', { module: 'Home', feature: 'Partner link', spec: HP, type: 'Navigation', newTab: 'pasalopalante.com',
    steps: '1. Click "Pasalo Palante"\n2. Check the new tab, close it', expected: 'New tab opens pasalopalante.com' });
add('WMD-HOME-008', 'Event Details show When (Dec 21, 2026 - 8:00 PM), How Long (20 minutes), Total time (approx 30 mins) and Where (YouTube / Kanha Shanti Vanam)', { module: 'Home', feature: 'Event Details', spec: HP, type: 'UI',
    steps: '1. Scroll to Event Details', expected: 'All four details are shown' });
add('WMD-HOME-009', 'FAQ: each of the 9 questions opens its answer when clicked', { module: 'Home', feature: 'FAQ', spec: HP, priority: 'P1',
    steps: '1. Scroll to Frequently Asked Questions\n2. Click each question', expected: 'Each answer is shown with the right content (date / OTP / YouTube / data use ...)' });
add('WMD-HOME-010', 'Hero "Register for free" opens the registration form in a pop-up', { module: 'Home', feature: 'Pop-up form', spec: HP, priority: 'P1',
    steps: '1. Click "Register for free" in the hero', expected: 'Pop-up shows "Reserve your spot for FREE" with Name, Email, City, WhatsApp Number and Register For Free' });
add('WMD-HOME-011', 'The registration pop-up can be closed (close button, Escape or click outside)', { module: 'Home', feature: 'Pop-up form', spec: HP, type: 'Usability',
    steps: '1. Open the pop-up\n2. Press Escape\n3. Click outside the pop-up\n4. Look for a close (X) button', expected: 'The pop-up closes and the page is usable again' });
add('WMD-HOME-012', 'Home page loads without JavaScript errors or failed site API calls', { module: 'Home', feature: 'Health', spec: HP, type: 'Non-functional',
    steps: '1. Open the home page with the browser console open', expected: 'No JavaScript error; no failed request to the site\'s own APIs' });
add('WMD-HOME-013', 'Sticky bottom bar appears after scrolling past the hero: "World Meditation Day", "Join The Global Meditation For Peace On Dec 21, 2026", Register for free and Take the Pledge', { module: 'Home', feature: 'Sticky bar', spec: HP, type: 'UI',
    steps: '1. Open the home page (bar not shown)\n2. Scroll down', expected: 'The bar slides in with the title, the date line and both buttons' });
add('WMD-HOME-014', 'Sticky bar "Take the Pledge" opens the Global Kindness pledge site in a new tab (button only - the pledge site is not tested)', { module: 'Home', feature: 'Take the Pledge', spec: HP, type: 'Navigation', priority: 'P1', newTab: 'staging.df6nlxn40qi0v.amplifyapp.com (pledge site)',
    steps: '1. Scroll down until the sticky bar shows\n2. Click Take the Pledge\n3. Check the new tab URL and close it', expected: 'New tab on the pledge site; the home page stays open' });
add('WMD-HOME-015', 'Sticky bar "Register for free" opens the registration pop-up (which closes with its X button)', { module: 'Home', feature: 'Sticky bar', spec: HP, type: 'Navigation',
    steps: '1. Scroll down until the sticky bar shows\n2. Click Register for free\n3. Close the pop-up with X', expected: 'The registration pop-up with the form opens and closes' });
add('WMD-HDR-001', 'Header "WMD Achievements" menu lists "WMD 2025", which opens the Achievements page', { module: 'Header', feature: 'WMD Achievements', spec: HP, type: 'Navigation', priority: 'P1',
    steps: '1. Click "WMD Achievements"\n2. Click "WMD 2025"', expected: `Opens ${ACH} (same tab)` });
add('WMD-ACH-001', 'Achievements page: "One World, One Heart", Guinness record text, stats 20M+ / 174 Countries / 20 Min, media cards, no broken image', { module: 'Achievements', feature: 'Content', url: ACH, spec: HP, type: 'UI',
    steps: `1. Open ${ACH}`, expected: 'HTTP 200; headings and the 2025 numbers shown; every image loads' });
add('WMD-ACH-002', 'Achievements "Featured in Media" Read more links open in a new tab and respond', { module: 'Achievements', feature: 'Media links', url: ACH, spec: HP, type: 'Navigation', newTab: 'timesofindia / aninews / bwwellbeingworld / yahoo finance articles',
    steps: '1. Read every "Read more" link\n2. Request each', expected: 'Each opens in a new tab (target _blank) and the article responds (no 404)' });
add('WMD-ACH-003', 'Achievements page has a page title (browser tab / search result text)', { module: 'Achievements', feature: 'SEO', url: ACH, spec: HP, type: 'Non-functional',
    steps: `1. Open ${ACH}\n2. Read the browser tab title`, expected: 'A meaningful <title> such as "World Meditation Day 2025 Achievements"' });
add('WMD-FTR-001', 'Footer About, Privacy and Contact open the heartfulness.org pages in a new tab', { module: 'Footer', feature: 'Footer links', spec: HP, type: 'Navigation', newTab: 'heartfulness.org/in-en/about-heartfulness | privacy-policy | connect-with-us',
    steps: '1. Click About / Privacy / Contact in the footer\n2. Check each new tab, close it', expected: 'Each opens the right heartfulness.org page; the event page stays open' });
add('WMD-FTR-002', 'Footer social icons (X / Twitter, Facebook, Instagram, YouTube) open the Heartfulness pages in a new tab', { module: 'Footer', feature: 'Social icons', spec: HP, type: 'Navigation', newTab: 'twitter.com/heartfulness | facebook.com/practiceheartfulness | instagram.com/heartfulness | youtube.com/@heartfulness',
    steps: '1. Click each social icon\n2. Check each new tab, close it', expected: 'Each opens the Heartfulness page of that network' });
add('WMD-FTR-003', 'Footer "FAQ" takes the user to the FAQ section', { module: 'Footer', feature: 'FAQ link', spec: HP, type: 'Navigation',
    steps: '1. Click "FAQ" in the footer', expected: 'The page scrolls to Frequently Asked Questions' });
add('WMD-FTR-004', 'Footer shows "© 2026 Heartfulness Institute"', { module: 'Footer', feature: 'Copyright', spec: HP, type: 'UI',
    steps: '1. Read the footer', expected: '© 2026 Heartfulness Institute' });
LANGS.forEach((l, i) => {
    add(`WMD-LANG-00${i + 1}`, `${l.name} page (/${l.code}/) loads with the registration form and is shown in ${l.name}`, { module: 'Languages', feature: l.name, url: u(`/${l.code}/`), spec: HP, priority: 'P1',
        steps: `1. Open ${u(`/${l.code}/`)}`, expected: `HTTP 200; registration form present; <html lang="${l.code}">; heading and form in ${l.name}` });
});
add('WMD-SEO-001', 'Home page SEO: meta description, og:image (https) and a single H1', { module: 'SEO', feature: 'Meta / H1', spec: HP, type: 'Non-functional',
    steps: '1. View the page source', expected: 'Meta description present; og:image is an https image; exactly one <h1>' });
add('WMD-MOB-001', 'Mobile (390x844): home page fits the screen (no sideways scroll), Register for free and the form are usable', { module: 'Mobile', feature: 'Layout', spec: HP, type: 'Responsive', priority: 'P1',
    steps: '1. Open the home page on a 390x844 screen\n2. Scroll to the form, type a name', expected: 'No horizontal overflow; button visible; fields can be filled' });
add('WMD-MOB-002', 'Mobile (390x844): Achievements page fits the screen', { module: 'Mobile', feature: 'Layout', url: ACH, spec: HP, type: 'Responsive',
    steps: `1. Open ${ACH} on a 390x844 screen`, expected: 'No horizontal overflow; heading visible' });

// ---------- 02 Form validation (registration and OTP calls intercepted - nothing is registered, no WhatsApp is sent) ----------
const FV = '02_FormValidation.spec.js';
const fv = (id, scenario, o) => add(id, scenario, { module: 'Registration form', spec: FV, type: 'Validation', ...o });
fv('WMD-FRM-001', 'Form shows Name (required *), Email, City, WhatsApp Number with country code, Get OTP, the hint "Provide your email or WhatsApp number (either one is enough)" and Register For Free', { feature: 'Form layout', type: 'UI', priority: 'P1',
    steps: '1. Scroll to "Reserve your spot for FREE"', expected: 'All fields, the * on Name and the hint are shown' });
fv('WMD-FRM-002', 'City is pre-filled from the visitor\'s location and can be changed; the typed city is sent with the registration', { feature: 'City',
    steps: '1. Read City\n2. Replace it with "Chennai"\n3. Register (intercepted)', expected: 'City has a value; "Chennai" is sent' });
fv('WMD-FRM-003', 'Submit with every field empty shows "Please fill all required fields." and sends nothing', { feature: 'Required fields', priority: 'P1',
    steps: '1. Clear Name and City\n2. Click Register For Free', data: '(all empty)', expected: `"${MSG.required}"; no registration request` });
fv('WMD-FRM-004', 'Name without Email and WhatsApp shows "Please enter your email or WhatsApp number." (either one is mandatory)', { feature: 'Email or WhatsApp rule', priority: 'P1',
    steps: '1. Type a Name only\n2. Click Register For Free', data: 'Name: Qa Tester', expected: `"${MSG.emailOrPhone}"; no registration request` });
fv('WMD-FRM-005', 'Email without Name is refused (Name is required)', { feature: 'Name required', priority: 'P1',
    steps: '1. Leave Name empty, type a valid Email\n2. Click Register For Free', data: 'Email: valid', expected: 'A required-field message; no registration request' });
fv('WMD-FRM-006', 'Invalid e-mails are refused with "Enter a valid email address."', { feature: 'Email format', priority: 'P1',
    steps: '1. Type a Name and each invalid e-mail\n2. Click Register For Free', data: 'abc, abc@, @mail.com, abc@mail, abc@@mail.com, abc mail@x.com', expected: `"${MSG.badEmail}" for each; no registration request` });
fv('WMD-FRM-007', 'Name + valid Email (no WhatsApp) is accepted - Email alone satisfies the rule; name and e-mail are sent, mobile empty', { feature: 'Email or WhatsApp rule', priority: 'P1',
    steps: '1. Type Name + valid Email\n2. Register (intercepted)', expected: 'Registration request sent with the name, the e-mail and mobile null' });
fv('WMD-FRM-008', 'Name + valid WhatsApp number (no Email) satisfies the Email-or-WhatsApp rule; Register then waits for the OTP verification', { feature: 'Email or WhatsApp rule', priority: 'P1',
    steps: '1. Type Name + a 10-digit WhatsApp number\n2. Check Register For Free\n3. Click Get OTP (intercepted)', expected: `"${MSG.emailOrPhone}" is NOT shown; Register For Free disabled until the OTP is verified; Get OTP shows the OTP box with Verify OTP` });
fv('WMD-FRM-009', 'Name with digits or symbols is refused', { feature: 'Name format',
    steps: '1. Type Name "12345" (and "@@##") + valid Email\n2. Click Register For Free', data: '12345, @@##', expected: 'A "valid name" message; no registration request' });
fv('WMD-FRM-010', 'Name of only spaces counts as empty', { feature: 'Name format',
    steps: '1. Type "   " as Name + valid Email\n2. Click Register For Free', data: '3 spaces', expected: 'Required-field message; no registration request' });
fv('WMD-FRM-011', 'When the registration service fails the user sees "Something went wrong ... please try again"', { feature: 'Error handling',
    steps: '1. Fill Name + Email\n2. Register while the registration service is unreachable', expected: 'A clear error message; the form stays filled' });
fv('WMD-FRM-012', 'Pop-up form has the same validation (empty submit -> required message; Name only -> email-or-WhatsApp message)', { feature: 'Pop-up form',
    steps: '1. Open the pop-up from the hero\n2. Submit empty\n3. Submit with Name only', expected: `"${MSG.required}" then "${MSG.emailOrPhone}"` });
fv('WMD-OTP-001', 'WhatsApp Number keeps digits only and stops at 10 digits for India (formatted +91 98765-43210)', { feature: 'WhatsApp format',
    steps: '1. Type letters\n2. Type 11 digits', data: 'abcdefghij, 98765432101', expected: 'Letters are ignored; the number stops at 10 digits' });
fv('WMD-OTP-002', 'Short WhatsApp number: Register For Free stays disabled and Get OTP shows "10 Digit number is required."', { feature: 'WhatsApp format', priority: 'P1',
    steps: '1. Type "123"\n2. Check Register For Free\n3. Click Get OTP', data: '123', expected: `Register disabled; "${MSG.phone10}"; no OTP box; nothing sent` });
fv('WMD-OTP-003', 'Get OTP with an empty WhatsApp number tells the user to enter the number', { feature: 'Get OTP', type: 'Usability',
    steps: '1. Leave WhatsApp empty\n2. Click Get OTP', expected: 'A message such as "Enter your WhatsApp number"' });
fv('WMD-OTP-004', 'Get OTP with a valid number calls the send-OTP service with the full number and shows the OTP box with Verify OTP (call intercepted - no WhatsApp sent)', { feature: 'Get OTP', priority: 'P1',
    steps: '1. Type a 10-digit number\n2. Click Get OTP', data: '+91 90000 00001 (call intercepted)', expected: 'sendmobileotp called with 919000000001; OTP field and Verify OTP shown' });
fv('WMD-OTP-005', 'Register with a WhatsApp number that was NOT verified by OTP is blocked (also when an e-mail is added)', { feature: 'OTP verification', type: 'Security', priority: 'P1',
    steps: '1. Type Name + 10-digit WhatsApp number (no Get OTP)\n2. Check Register For Free\n3. Add a valid e-mail and check again', expected: 'Register For Free disabled in both cases; no registration request' });
fv('WMD-OTP-006', 'Country picker lists all countries (200+); choosing United States switches the code to +1 and a US number is accepted for the OTP', { feature: 'Country code',
    steps: '1. Open the country list\n2. Choose United States\n3. Type 2015550123\n4. Get OTP (intercepted)', expected: '200+ countries; value +1 ...; OTP box shown; no format message' });

// ---------- 03 Registration (REAL staging registrations - fake names, Mailinator inboxes) ----------
const RG = '03_Registration.spec.js';
const rg = (id, scenario, o) => add(id, scenario, { module: 'Registration', spec: RG, ...o });
rg('WMD-REG-001', 'Name + Email registration succeeds: "Thank you - You have successfully registered to be a part of the event"', { feature: 'Email registration', priority: 'P1',
    steps: '1. Type a new Name + Mailinator e-mail\n2. Click Register For Free', data: 'Qa Tester <random> / wmd-...@mailinator.com', expected: 'Thank-you message; registration saved (HTTP 201)' });
rg('WMD-REG-002', 'Same Name + same Email again is refused as a duplicate ("already registered")', { feature: 'Duplicate rule', priority: 'P1',
    steps: '1. Register Name A + Email E\n2. Register Name A + Email E again', expected: 'Second attempt: "already registered" message; nothing saved' });
rg('WMD-REG-003', 'Different Name + same Email registers (duplicate only when Name AND Email match)', { feature: 'Duplicate rule', priority: 'P1',
    steps: '1. Register Name A + Email E\n2. Register Name B + Email E', expected: 'Both registrations succeed' });
rg('WMD-REG-004', 'Same Name + different Email registers', { feature: 'Duplicate rule',
    steps: '1. Register Name A + Email E1\n2. Register Name A + Email E2', expected: 'Both registrations succeed' });
rg('WMD-REG-005', 'Same Name in different letter case + same Email is still a duplicate', { feature: 'Duplicate rule',
    steps: '1. Register "Qa Tester X" + Email E\n2. Register "qa tester x" + Email E', expected: 'Second attempt refused as a duplicate' });
rg('WMD-REG-006', 'E-mail typed with capital letters is accepted (treated like the lower-case address)', { feature: 'Email format',
    steps: '1. Register Name + "WMD-...@MAILINATOR.COM"', expected: 'Registration succeeds (or the duplicate rule applies) - no technical error' });
rg('WMD-REG-007', 'After registering, the share buttons (WhatsApp, Instagram, LinkedIn, X, Facebook) are shown and WhatsApp share opens WhatsApp with a message', { feature: 'Share', type: 'Navigation', newTab: 'api.whatsapp.com / wa.me (share text)',
    steps: '1. Register\n2. Click WhatsApp under Share Now', expected: 'Share buttons shown; WhatsApp share opens in a new tab' });
rg('WMD-REG-008', '"Already Registered? Share Now" shows the share options without registering again', { feature: 'Share',
    steps: '1. Click "Share Now" under the form', expected: '"You have already registered" text and the share buttons; no registration request' });
rg('WMD-REG-009', 'Registration from the pop-up form (hero button) succeeds', { feature: 'Pop-up form', priority: 'P1',
    steps: '1. Click hero "Register for free"\n2. Fill Name + Email in the pop-up\n3. Register For Free', expected: 'Thank-you message in the pop-up' });
rg('WMD-REG-010', 'Confirmation e-mail "You\'re Registered: Join Us for a Historic Meditation Event" reaches every successful registration with the event details; refused duplicates get no extra mail', { feature: 'Confirmation e-mail', priority: 'P1',
    steps: '1. Open each registration\'s Mailinator inbox', expected: 'Exactly one mail per successful registration (two when two names share the e-mail) with date December 21, 2026, 8:00 PM (GMT+05:30) and the YouTube details' });

// ---------- Manual test cases: WhatsApp OTP registration (OTP arrives on a real WhatsApp phone - not automated, OBS-WMD-1) ----------
const MAN_PRE = 'Staging site open; a test phone with WhatsApp in your hands (its number not registered for WMD 2026 yet)';
const man = (id, scenario, o) => add(id, scenario, { module: 'Registration (WhatsApp OTP)', feature: 'WhatsApp OTP', manual: true, pre: MAN_PRE, priority: 'P1', ...o });
man('WMD-MAN-001', 'WhatsApp-only registration with OTP: Name + WhatsApp number, Get OTP, enter the 6-digit OTP from WhatsApp, Verify OTP, Register succeeds', {
    data: 'Name: Qa Tester <your initials>; WhatsApp: the test phone number; Email: (empty)',
    steps: `1. Open ${HOME} and scroll to "Reserve your spot for FREE"\n2. Type the Name; leave Email empty\n3. Keep +91 (or pick the phone's country) and type the 10-digit number\n4. Click Get OTP\n5. Check the test phone: a WhatsApp message with a 6-digit OTP arrives\n6. Type the OTP in the OTP box and click Verify OTP\n7. Click Register For Free\n8. Check the phone for the confirmation / reminder message`,
    expected: 'Step 4: OTP box + Verify OTP shown. Step 5: WhatsApp OTP within ~1 minute. Step 6: number shown as verified. Step 7: "Thank you - You have successfully registered to be a part of the event". Step 8: WhatsApp confirmation received.' });
man('WMD-MAN-002', 'Wrong OTP is refused and the registration is not saved', {
    data: 'OTP: 000000 (or any 6 digits other than the one received)',
    steps: `1. Open ${HOME}\n2. Type Name + the test phone's WhatsApp number\n3. Click Get OTP and wait for the WhatsApp OTP\n4. Type a DIFFERENT 6-digit code and click Verify OTP\n5. Click Register For Free`,
    expected: 'Step 4: a clear "Invalid OTP" message; the number stays unverified. Step 5: registration blocked (see DEF-WMD-OTP-1 - today the site sends it anyway)' });
man('WMD-MAN-003', 'Resend OTP: a new OTP can be requested only after 30 seconds, and only the newest OTP is accepted', {
    steps: `1. Open ${HOME}\n2. Type Name + WhatsApp number, click Get OTP\n3. Try to request a new OTP at once\n4. Wait 30 seconds and request a new OTP\n5. Verify with the FIRST OTP\n6. Verify with the SECOND (newest) OTP`,
    expected: 'Step 3: resend disabled / countdown shown (FAQ: "you can request a new one after 30 seconds"). Step 4: a second WhatsApp OTP arrives. Step 5: refused. Step 6: verified.' });
man('WMD-MAN-004', 'The same WhatsApp number can register again with another Name (no duplicate check on the mobile number)', {
    data: 'Same WhatsApp number as WMD-MAN-001; Name: Qa Tester <other initials>',
    steps: `1. After WMD-MAN-001, open ${HOME} again (new browser / incognito)\n2. Type a DIFFERENT Name + the SAME WhatsApp number\n3. Get OTP, verify it, Register For Free`,
    expected: 'Registration succeeds - per the rules, duplicate validation applies only to Name + Email, never to the mobile number' });

// ---------- Known defects (verified on staging 08-Dec-2026) ----------
const defects = [
    { id: 'DEF-WMD-OTP-1', status: 'Fixed (retested 2026-12-09)', severity: 'High', module: 'Registration form', url: HOME, tc: 'WMD-OTP-005', category: 'Security / Validation',
        title: 'Registration with a WhatsApp number is sent WITHOUT the OTP being verified',
        description: 'The FAQ says the OTP "confirms that your WhatsApp number is yours ... fake sign-ups are avoided". But Name + a valid WhatsApp number (Get OTP never clicked) and Register For Free sends the registration (POST profile.srcm.net/uep/events/.../registrations with the mobile). The automation intercepts that request, so whether the server accepts it was not tried - please confirm on the server side too.',
        steps: `1. Open ${HOME}\n2. Name: Qa Tester, WhatsApp: any 10-digit number\n3. Do NOT click Get OTP\n4. Click Register For Free`, expected: 'Register is blocked with "Please verify your WhatsApp number" until the OTP is verified', actual: 'The registration request is sent with the unverified number', fix: 'Block submit (front end) and reject unverified numbers (server) until the OTP is verified.' },
    { id: 'DEF-WMD-EMAIL-1', status: 'Fixed (retested 2026-12-09)', severity: 'Medium', module: 'Registration', url: HOME, tc: 'WMD-REG-006', category: 'Functional',
        title: 'E-mail with capital letters fails with "Something went wrong, please try again."',
        description: 'An e-mail typed with capital letters (e.g. WMD-TEST@MAILINATOR.COM - common on phones with auto-capitalisation) passes the form check, but the server answers 400 {"email":["Enter a valid email address."]} and the user only sees "Something went wrong, please try again."',
        steps: `1. Open ${HOME}\n2. Name + "WMD-TEST@MAILINATOR.COM"\n3. Register For Free`, expected: 'Registration succeeds (e-mail lower-cased), or a clear message', actual: '"Something went wrong, please try again." - server rejects the upper-case e-mail', fix: 'Lower-case the e-mail before sending (front end) and accept any case on the server.' },
    { id: 'DEF-WMD-NAME-1', severity: 'Medium', module: 'Registration form', url: HOME, tc: 'WMD-FRM-009', category: 'Validation',
        title: 'Name accepts digits and symbols ("12345", "@@##")',
        description: 'The Name field accepts any characters - a registration named "12345" or "@@##" is sent. Confirmation mails and certificates would carry that name.',
        steps: `1. Open ${HOME}\n2. Name "12345", valid e-mail\n3. Register For Free`, expected: 'A "Please enter a valid name" message', actual: 'The registration is sent', fix: 'Allow letters, spaces, dots, apostrophes and hyphens (all scripts) only.' },
    { id: 'DEF-WMD-MODAL-1', status: 'Fixed (retested 2026-12-09)', severity: 'Medium', module: 'Home - pop-up form', url: HOME, tc: 'WMD-HOME-011', category: 'Usability',
        title: 'The registration pop-up cannot be closed - no close button, Escape and outside click do nothing',
        description: 'The hero "Register for free" opens the form in a full-screen pop-up. It has no close (X) button, and neither Escape nor clicking the dark background closes it - a visitor who only wanted to read the page has to reload it.',
        steps: `1. Open ${HOME}\n2. Click "Register for free" in the hero\n3. Press Escape / click outside`, expected: 'The pop-up closes', actual: 'The pop-up stays open', fix: 'Add a close button and close on Escape / background click.' },
    { id: 'DEF-WMD-LANG-1', severity: 'Medium', module: 'Languages', url: u('/hi/'), tc: 'WMD-LANG-001 WMD-LANG-002 WMD-LANG-003 WMD-LANG-004', category: 'Localisation',
        title: 'Hindi, Tamil, French and Telugu pages show the English page (<html lang="en">, English heading and form)',
        description: '/hi/, /ta/, /fr/ and /te/ answer 200 but the content is English: heading "World Meditation Day", English form labels and messages, <html lang="en">. Only the Hindi page title is translated.',
        steps: `1. Open ${u('/hi/')} (and /ta/, /fr/, /te/)`, expected: 'The page in that language', actual: 'English page', fix: 'Publish the translations or remove the language URLs.' },
    { id: 'DEF-WMD-JS-1', status: 'Fixed (retested 2026-12-09)', severity: 'Low', module: 'Home', url: HOME, tc: 'WMD-HOME-012', category: 'Technical',
        title: 'JavaScript error on load ("Invalid regular expression: /.*)?$/") and failing Google Apps Script calls (URL contains spaces)',
        description: 'Every load of the home page throws "Invalid regular expression: /.*)?$/: Unmatched \')\'" and two fetches to script.google.com/macros/s/AKfycbz...EYWb%20%20%20Fq2EE.../exe fail (CORS / ERR_FAILED) - the script URL has spaces pasted inside it.',
        steps: `1. Open ${HOME} with DevTools > Console`, expected: 'No errors', actual: 'Regex error + 2 failed script.google.com requests', fix: 'Fix the regular expression; correct the Apps Script URL (remove the spaces) or remove the call.' },
    { id: 'DEF-WMD-OTP-2', severity: 'Low', module: 'Registration form', url: HOME, tc: 'WMD-OTP-003', category: 'Usability',
        title: 'Get OTP with an empty WhatsApp number does nothing - no message',
        description: 'With the WhatsApp field empty (only "+91"), clicking Get OTP shows no message and nothing happens; with a short number it does say "10 Digit number is required."',
        steps: `1. Open ${HOME}\n2. Leave WhatsApp empty\n3. Click Get OTP`, expected: '"Please enter your WhatsApp number"', actual: 'Nothing happens', fix: 'Show the required message (or disable Get OTP while the number is empty).' },
    { id: 'DEF-WMD-FTR-1', severity: 'Low', module: 'Footer', url: HOME, tc: 'WMD-FTR-003', category: 'Navigation',
        title: 'Footer "FAQ" is plain text, not a link',
        description: 'The footer shows About, FAQ, Privacy, Contact. About / Privacy / Contact are links, "FAQ" is a plain <li> - clicking it does nothing.',
        steps: `1. Open ${HOME}\n2. Click "FAQ" in the footer`, expected: 'Scrolls to Frequently Asked Questions', actual: 'Nothing happens', fix: 'Make it a link to the FAQ section (#faq).' },
    { id: 'DEF-WMD-SEO-1', severity: 'Low', module: 'Achievements', url: ACH, tc: 'WMD-ACH-003', category: 'SEO',
        title: 'Achievements page has an empty <title>',
        description: 'The WMD Achievements page (/en/achievement/) has no page title - the browser tab and search results show only the address.',
        steps: `1. Open ${ACH}\n2. Look at the browser tab`, expected: 'A title such as "World Meditation Day 2025 Achievements"', actual: 'Empty title', fix: 'Set the page title / meta title.' },
    { id: 'DEF-WMD-SEO-2', severity: 'Low', module: 'SEO', url: HOME, tc: 'WMD-SEO-001', category: 'SEO / Accessibility',
        title: 'Home page has three <h1> headings (the form heading is an H1, twice)',
        description: '"World Meditation Day" is the H1, but "Reserve your spot for FREE" is also an <h1> in both copies of the form (main + pop-up) - 3 H1s; the two forms also repeat the same field ids (firstName, email, city).',
        steps: '1. Open the home page\n2. Count the <h1> elements', expected: 'One H1', actual: 'Three H1s', fix: 'Make the form heading an <h2>; give the pop-up form its own field ids.' },
];

const observations = [
    { id: 'OBS-WMD-1', type: 'Scope', module: 'Registration form', url: HOME, title: 'WhatsApp OTP is not automated: it is sent by WhatsApp to a real phone. To automate the full WhatsApp registration, staging needs a fixed OTP for test numbers or a QA API that returns the OTP. Manual test cases meanwhile: WMD-MAN-001 .. 004.', tc: 'WMD-OTP-004 WMD-OTP-005 WMD-MAN-001', owner: 'Dev team' },
    { id: 'OBS-WMD-2', type: 'Content', module: 'Registration', url: HOME, title: 'Duplicate message says "User with this email ... has already registered" although the duplicate rule is Name + Email (the same e-mail with another name registers fine) - the wording may confuse families sharing an e-mail', tc: 'WMD-REG-002 WMD-REG-003', owner: 'Content team' },
    { id: 'OBS-WMD-3', type: 'Usability', module: 'Registration form', url: HOME, title: 'City is pre-filled from the visitor\'s location (e.g. "Coimbatore") - wrong for VPN / travelling users; the city is stored in custom_field, the API\'s "city" field is always null', tc: 'WMD-FRM-002', owner: 'Dev team' },
    { id: 'OBS-WMD-4', type: 'Environment', module: 'Home', url: HOME, title: '"Take the Pledge" points to an AWS Amplify staging address (staging.df6nlxn40qi0v.amplifyapp.com) - make sure production uses the real pledge URL', tc: 'WMD-HOME-006', owner: 'Dev team' },
    { id: 'OBS-WMD-5', type: 'Content', module: 'Languages', url: u('/es/'), title: 'Only /en/, /hi/, /ta/, /fr/ and /te/ exist (/es/, /de/ ... give 404) and the page has no language switcher - visitors cannot find the other languages', tc: 'WMD-LANG-001', owner: 'Content team' },
    { id: 'OBS-WMD-7', type: 'Content', module: 'Confirmation e-mail', url: HOME, title: 'Confirmation e-mail is addressed "Dear Participant" - it does not use the registered name; when two family members share one e-mail they get two identical mails', tc: 'WMD-REG-010 WMD-REG-003', owner: 'Content team' },
    { id: 'OBS-WMD-8', type: 'UI', module: 'Registration - share', url: HOME, title: 'Share buttons: the Instagram button has no link at all (nothing to share to); on the others only the icon is a link (clicking the label text does nothing); at 1280 px the decorative "Meditation Frame" image covers part of the Facebook share button', tc: 'WMD-REG-007', owner: 'Dev team' },
    { id: 'OBS-WMD-6', type: 'Environment', module: 'SEO', url: HOME, title: 'Staging og:image points to the production domain (meditationday.global/og_banner_...jpg)', tc: 'WMD-SEO-001', owner: 'Dev team' },
];

// Field validation matrix (Test Scenarios workbook)
const fieldValidations = [
    ['Registration form', 'Name', 'Yes', 'Letters and spaces (any language)', '(empty), "   ", 12345, @@##', `${MSG.required} / valid-name message (missing - DEF-WMD-NAME-1)`, 'WMD-FRM-003 / 005 / 009 / 010'],
    ['Registration form', 'Email', 'Email OR WhatsApp', 'Valid e-mail; any letter case', 'abc, abc@, @mail.com, abc@mail, abc@@mail.com, abc mail@x.com, UPPER@CASE.COM', `${MSG.badEmail} (upper case fails - DEF-WMD-EMAIL-1)`, 'WMD-FRM-006 / WMD-REG-006'],
    ['Registration form', 'Email OR WhatsApp', 'One of them', 'At least one of Email / WhatsApp', 'Name only', MSG.emailOrPhone, 'WMD-FRM-004 / 007 / 008'],
    ['Registration form', 'WhatsApp Number', 'Email OR WhatsApp', 'Digits only, 10 digits for India (country rules), verified by OTP', 'abcdefghij, 123, 98765432101, (empty) + Get OTP', `${MSG.phone10}; Register disabled until the OTP is verified`, 'WMD-OTP-001 / 002 / 003 / 005'],
    ['Registration form', 'Country code', 'Yes', 'Value from the list (200+ countries)', 'United States', '-', 'WMD-OTP-006'],
    ['Registration form', 'OTP', 'When WhatsApp given', '6 digits, resend after 30 s', '(not automated - OBS-WMD-1)', 'Register blocked until verified (missing - DEF-WMD-OTP-1)', 'WMD-OTP-004 / 005'],
    ['Registration form', 'City', 'No', 'Free text, pre-filled from location', 'Chennai', '-', 'WMD-FRM-002'],
    ['Registration', 'Name + Email', '-', 'Duplicate only when BOTH match (case-insensitive name)', 'same / other name, same / other e-mail', 'User with this email ... has already registered', 'WMD-REG-002 .. 005'],
];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BASE, u, HOME, ACH, LANGS, API, MSG, FAQ, T, KD };
