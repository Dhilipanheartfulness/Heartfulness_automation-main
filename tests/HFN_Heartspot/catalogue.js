// HFN HeartSpots (https://heartspots.staging.heartfulness.org/) - ONE catalogue for the automation suite AND the QA workbooks.
//   * the specs take every scenario title (T(id)) and every known-defect text (KD(id)) from here
//   * scripts/Heartfulness.org/build_app_reports.py builds Test Scenarios / Manual Test Cases / Issue Log from it
// Verified against the live QA/staging site on 09-Dec-2026.
//
// Agreed with the tester (09-Dec-2026):
//   * trainer / centre photos are dummy images on QA - not checked, not logged.
//   * "Take the pledge"-style rule: links to other sites are checked by their new-tab URL only (tab closed, site not tested).
//   * Send a message: the request is INTERCEPTED (nothing reaches the HeartSpots verification team). The site uses
//     reCAPTCHA; when it refuses the automated browser the submit scenario is reported as skipped, not failed.
//   * Results are live QA data (trainers, centres, counts change): never hard-coded - read from the page.

const BASE = (process.env.HEARTSPOT_URL || 'https://heartspots.staging.heartfulness.org').replace(/\/$/, '');
const u = (path = '/') => BASE + path;
const HOME = u('/');
// The suite does NOT use the browser location (agreed with the tester 09-Dec-2026: location access is blocked on the
// test PCs). Results always come from a place typed in Search Location and chosen from the suggestions.
/** Base place: Kanha Shanti Vanam (5 KM: trainers and 20 centres on QA). */
const BASE_PLACE = { query: 'Kanha Shanti Vanam', label: 'Kanha Shanti Vanam, Vivekanand Marg, Kanha Village, Telangana, India' };
/** A place with no trainer or centre nearby. */
const NO_PLACE = { query: 'McMurdo', label: 'McMurdo Station, Antarctica' };
const API = {
    search: /location-service-grpc\.[^/]+\/(trainers|centers)\?/,
    trainers: /location-service-grpc\.[^/]+\/trainers\?/,
    centers: /location-service-grpc\.[^/]+\/centers\?/,
    contact: /location-service-grpc\.[^/]+\/contact-us/,
};
const MSG = {
    locationAccess: "Please enable the 'Location Access' to see the list of Certified Trainers and Meditation centre's near you.",
    noResults: 'No Trainers or Centers available for this location',
    nameEmpty: 'Name should not be empty',
    nameInvalid: 'Entered name has invalid characters',
    emailEmpty: 'Email should not be empty',
    emailInvalid: 'Invalid Email',
    phoneInvalid: 'Enter a valid phone number',
    terms: 'Please agree to the terms and conditions',
    recaptcha: 'Please complete the reCAPTCHA verification.',
    sent: 'Your message has been sent. After verification by heartspots team you will be notified.',
};
/** Header menus (PrimeReact menubar - sub-menus open on click). */
const MENUS = {
    ABOUT: [['Who we are', /new\.staging\.heartfulness\.org\/global\/about-heartfulness$/], ['Connect with us', /\/global\/connect-with-us$/]],
    EXPLORE: [['Individual Practice', /\/global\/heartfulness-practices$/], ['Personal Trainer', /\/global\/meditate-online$/],
        ['Group Sessions', /\/global\/heartspots$/], ['Heartfulness Initiatives', /\/global\/heartfulness-initiatives$/]],
    INSIGHTS: [['Simple Heartfulness Practices', /\/global\/simple-heartfulness-practices$/], ['Heartfulness Research', /awsstaging\.heartfulness\.org\/research$/],
        ['Heartfulness Magazine', /heartfulness\.org\/magazine$/], ["Daaji's messages", /daaji\.org\/daaji-messages$/]],
};

const app = {
    code: 'hs',
    name: 'HFN HeartSpots',
    prefix: 'HFN_Heartspot',
    docsDir: 'HFN_Heartspot',
    base: HOME,
    env: 'QA / Staging',
    pre: 'Browser open; QA site reachable; browser location NOT used (blocked on the test PCs) - results come from searching "Kanha Shanti Vanam" (5 KM) unless the scenario says otherwise',
    scope: 'HeartSpots finder: location access message, place search with suggestions, distance (number + slider) and KM / MILES, ' +
        'Trainers and Meditation Centers results with paging, centre contact links, Get Directions and Visit Website (new-tab URL only), ' +
        'Send a message pop-up with full field validations (request intercepted), header menus, GLOBAL, Sign in (QA Keycloak), footer, SEO, mobile. ' +
        'Out of scope (agreed 09-Dec-2026): the automatic search from the browser\'s current location (location access is blocked on the test PCs), trainer / centre photos (dummy on QA), the sites opened in new tabs, delivering a real message (reCAPTCHA + verification team).',
    run: 'npx playwright test tests/HFN_Heartspot --project=chromium --workers=4 --retries=1  -  or: npm run test:hfn-heartspot',
    report: 'npm run report:hfn-heartspot',
};

const cases = {};
/** Register a scenario. o: { module, feature, url, steps, data, expected, type, priority, newTab, spec, manual } */
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || HOME, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '',
        manual: !!o.manual, pre: o.pre };
    if (!o.pre) delete cases[id].pre;
}

// ---------- 01 Search ----------
const SR = '01_Search.spec.js';
add('HS-HOME-001', 'HeartSpots page loads: QA/STAGING banner, heading "Find Certified Trainers or Meditation Centre nearby", "What is Heartspots?" text, "Relax – Meditate – Rejuvenate – Connect" and the search bar', { module: 'Home', feature: 'Page', spec: SR, type: 'UI', priority: 'P1',
    steps: `1. Open ${HOME}`, expected: 'HTTP 200; heading, intro text and tagline shown; search bar with Search Location, KM / MILES, distance 5, slider and SEARCH' });
add('HS-HOME-002', 'Without location access the page asks for it ("Please enable the \'Location Access\' ...") and lists no results; the message can be closed', { module: 'Home', feature: 'Location access', spec: SR, priority: 'P1',
    pre: 'Browser location not allowed (as on the test PCs)', steps: '1. Open the page with location access blocked\n2. Read the message\n3. Close it', expected: `"${MSG.locationAccess}"; no TRAINERS / MEDITATION CENTERS tabs; the message closes` });
add('HS-SRCH-002', 'Search Location suggests places while typing ("Chennai" -> "Chennai, Tamil Nadu, India" ...); choosing one fills the box', { module: 'Search', feature: 'Place suggestions', spec: SR, priority: 'P1',
    data: 'Chennai', steps: '1. Type "Chennai" in Search Location\n2. Choose "Chennai, Tamil Nadu, India"', expected: 'Up to 5 Chennai suggestions; the box shows the chosen place' });
add('HS-SRCH-003', 'Searching a chosen place with 50 KM lists the trainers and centres around THAT place, nearest first, all within 50 KM', { module: 'Search', feature: 'Place search', spec: SR, priority: 'P1',
    data: 'Chennai, Tamil Nadu, India; 50 KM', steps: '1. Choose Chennai\n2. Distance 50\n3. SEARCH', expected: 'Search called with Chennai coordinates (lat ~13.0, lon ~80.2) and distance=50; trainer distances <= 50 KM, ascending' });
add('HS-SRCH-004', 'Typed text without choosing a suggestion does not start a search for that text', { module: 'Search', feature: 'Place search', spec: SR, type: 'Negative',
    data: 'Chennai (not chosen)', steps: '1. Type "Chennai" without choosing a suggestion\n2. SEARCH', expected: 'No search request for the typed text (a hint to choose a place from the list would help - OBS-HS-2)' });
add('HS-SRCH-005', 'MILES: the search is sent with distanceUnit=MILES and the trainer distances are shown in miles', { module: 'Search', feature: 'Distance unit', spec: SR,
    data: 'Chennai; 30 MILES', steps: '1. Choose Chennai\n2. Distance 30, unit MILES\n3. SEARCH', expected: 'Request distanceUnit=MILES&distance=30; trainer cards show "... MILES" (not KM)' });
add('HS-SRCH-006', 'Distance number box and slider stay in sync (typing 50 moves the slider to 50; moving the slider changes the number)', { module: 'Search', feature: 'Distance', spec: SR, type: 'UI',
    steps: '1. Type 50 in the distance box\n2. Move the slider', expected: 'Slider value 50; then the box shows the slider value' });
add('HS-SRCH-007', 'Distance outside 5 - 100 (0, -5, 4 below the minimum; 5000 above the slider maximum) is refused or corrected before searching', { module: 'Search', feature: 'Distance', spec: SR, type: 'Validation', priority: 'P1',
    data: '0, -5, 4, 5000', steps: '1. Choose Chennai\n2. Enter 0 / -5 / 4 / 5000\n3. SEARCH', expected: 'Slider stops at 100; a message or the value corrected to 5 - 100; never a search with distance 0, negative or above 100' });
add('HS-SRCH-009', 'Searching a place with no trainer or centre nearby (McMurdo Station, Antarctica) shows "No Trainers or Centers available for this location"', { module: 'Search', feature: 'No results', spec: SR,
    data: 'McMurdo Station, Antarctica; 5 KM', steps: '1. Choose "McMurdo Station, Antarctica"\n2. SEARCH', expected: `"${MSG.noResults}"; no result tabs` });

// ---------- 02 Results ----------
const RS = '02_Results.spec.js';
add('HS-RES-001', 'TRAINERS tab: each trainer card shows a name, the distance ("x KM") and SEND A MESSAGE; at most 9 cards per page', { module: 'Results', feature: 'Trainers', spec: RS, type: 'UI', priority: 'P1',
    steps: '1. Search "Kanha Shanti Vanam", 5 KM\n2. Click TRAINERS\n3. Read the trainer cards', expected: 'Cards with name, distance and SEND A MESSAGE; card count = min(TRAINERS count, 9); distances ascending' });
add('HS-RES-002', 'MEDITATION CENTERS tab: each centre card shows the name, session days and times (when the centre has sessions), phone, e-mail, address, GET DIRECTIONS, SEND A MESSAGE and VISIT WEBSITE; at most 6 per page', { module: 'Results', feature: 'Centres', spec: RS, type: 'UI', priority: 'P1',
    steps: '1. Click MEDITATION CENTERS\n2. Read the cards', expected: 'All parts present on every card; card count = min(centres count, 6)' });
add('HS-RES-003', 'Centre paging through to the last page: 6 centres per page, <- disabled on the first page, -> disabled on the last page (only the remaining centres), no centre twice, <- goes back', { module: 'Results', feature: 'Paging', spec: RS,
    data: 'Kanha Shanti Vanam; 5 KM (20 centres on QA)', steps: '1. MEDITATION CENTERS (more than 6)\n2. Click -> until the last page\n3. Click <-',
    expected: '<- disabled on page 1; each -> loads the next page (page=1, 2 ...) with 6 other centres; pages = ceil(count / 6); last page shows count - 6 x (pages - 1) centres and -> is disabled; no centre on two pages (by centre id); total = MEDITATION CENTERS(n); <- returns to the previous page' });
add('HS-RES-004', 'Trainer paging through to the last page (Chennai, 50 KM): 9 trainers per page, nearest first across pages, -> disabled on the last page, no trainer twice, <- goes back', { module: 'Results', feature: 'Paging', spec: RS,
    data: 'Chennai; 50 KM', steps: '1. Search Chennai 50 KM\n2. TRAINERS: click -> until the last page\n3. Click <-',
    expected: '<- disabled on page 1; each -> loads the next page with 9 other trainers; distances never go down from one page to the next; last page shows count - 9 x (pages - 1) trainers and -> is disabled; no trainer on two pages (by trainer id - many QA trainers share the name "Heartfulness Trainer", OBS-HS-8); total = TRAINERS(n); <- returns to the previous page' });
add('HS-RES-005', 'Centre phone and e-mail are tel: / mailto: links that match the text shown', { module: 'Results', feature: 'Centre contact', spec: RS,
    steps: '1. MEDITATION CENTERS\n2. Check the phone and e-mail links', expected: 'href="tel:<number shown>" and href="mailto:<e-mail shown>"; no empty "tel:undefined" link (DEF-HS-RES-1)' });
add('HS-RES-006', 'GET DIRECTIONS opens Google Maps directions to the centre in a new tab (URL only - tab closed)', { module: 'Results', feature: 'Get Directions', spec: RS, type: 'Navigation', newTab: 'google.com/maps/dir (destination = centre coordinates)',
    steps: '1. MEDITATION CENTERS\n2. GET DIRECTIONS on the first centre', expected: 'New tab google.com/maps/dir/?api=1&destination=<lat>,<lng>; HeartSpots stays open' });
add('HS-RES-007', 'VISIT WEBSITE opens the centre page (heartfulness.org meditation-places) in a new tab (URL only - tab closed)', { module: 'Results', feature: 'Visit Website', spec: RS, type: 'Navigation', newTab: '.../meditation-places/<country>/.../<centre>/',
    steps: '1. MEDITATION CENTERS\n2. VISIT WEBSITE on the first centre', expected: 'New tab on .../meditation-places/...; HeartSpots stays open' });

// ---------- 03 Send a message ----------
const SM = '03_SendMessage.spec.js';
const MV = (id, scenario, o) => add(id, scenario, { module: 'Send a message', spec: SM, ...o });
MV('HS-MSG-001', 'SEND A MESSAGE on a trainer opens the pop-up: title, verification note, Name*, Email address*, Phone Number (+91), Location, Your Message, Terms & Conditions checkbox and SUBMIT', { feature: 'Pop-up', type: 'UI', priority: 'P1',
    steps: '1. TRAINERS: SEND A MESSAGE on the first card', expected: 'All fields shown; phone starts with +91; note "Your message will be sent after verification by Heartspots team."' });
MV('HS-MSG-002', 'The pop-up closes with its X button and opens empty again', { feature: 'Pop-up', type: 'UI',
    steps: '1. Open the pop-up, type a name\n2. Click X\n3. Open it again', expected: 'Pop-up closes; reopened form is empty' });
MV('HS-MSG-003', 'Empty SUBMIT shows the required messages for Name, Email and Terms and sends nothing', { feature: 'Required fields', type: 'Validation', priority: 'P1',
    steps: '1. Open the pop-up\n2. SUBMIT', expected: `"${MSG.nameEmpty}", "${MSG.emailEmpty}", "${MSG.terms}"; no request` });
MV('HS-MSG-004', 'Name with digits, symbols or only spaces is refused ("Entered name has invalid characters")', { feature: 'Name', type: 'Validation',
    data: '12345, @@##, 3 spaces', steps: '1. Enter each name\n2. SUBMIT', expected: `"${MSG.nameInvalid}"; no request` });
MV('HS-MSG-005', 'Invalid e-mails are refused ("Invalid Email")', { feature: 'Email', type: 'Validation', priority: 'P1',
    data: 'abc, abc@, abc@mail, @mail.com, abc mail@x.com', steps: '1. Enter each e-mail\n2. SUBMIT', expected: `"${MSG.emailInvalid}"; no request` });
MV('HS-MSG-006', 'The phone is optional (a message without a phone is sent); a too-short phone number is refused ("Enter a valid phone number")', { feature: 'Phone', type: 'Validation',
    data: '+91 123', steps: '1. Submit a valid form with the phone left at +91\n2. Enter 123 after +91\n3. SUBMIT', expected: `Sent without a phone; "${MSG.phoneInvalid}" and no request for 123` });
MV('HS-MSG-007', 'The phone country picker lists all countries (200+); choosing United States switches the code to +1', { feature: 'Phone', type: 'UI',
    steps: '1. Open the flag list\n2. Choose United States', expected: '200+ countries; the phone shows +1' });
MV('HS-MSG-008', 'Terms & Conditions link opens the Heartfulness terms page in a new tab (URL only)', { feature: 'Terms', type: 'Navigation', newTab: 'heartfulness.org/global/terms',
    steps: '1. Click "Terms & Conditions" in the pop-up', expected: 'New tab heartfulness.org/global/terms' });
MV('HS-MSG-009', 'Valid message to a TRAINER (request intercepted): sent with the name, e-mail, phone, message, the trainer (assignedPartner) and a reCAPTCHA token; "Your message has been sent ..." is shown', { feature: 'Submit', priority: 'P1',
    data: 'Qa Tester, hs-...@mailinator.com, +91 98765 43210, message', steps: '1. TRAINERS: SEND A MESSAGE\n2. Fill all fields, tick Terms\n3. SUBMIT (request intercepted)',
    expected: `POST contact-us {contactType: ENQUIRY, name, email, mobile, message, assignedPartner = trainer id, reCaptcha}; "${MSG.sent}"` });
MV('HS-MSG-010', 'Valid message to a MEDITATION CENTRE (request intercepted): sent with the centre (meditationCenter) instead of a trainer', { feature: 'Submit', priority: 'P1',
    steps: '1. MEDITATION CENTERS: SEND A MESSAGE\n2. Fill, tick Terms, SUBMIT (intercepted)', expected: 'meditationCenter = centre id; success message' });
MV('HS-MSG-011', 'The Location typed in the message is sent with it', { feature: 'Location',
    data: 'Location: Hyderabad', steps: '1. Fill the form with Location "Hyderabad"\n2. SUBMIT (intercepted)', expected: 'The request carries the typed location "Hyderabad" - it carries the place searched in the finder instead (DEF-HS-MSG-1)' });
MV('HS-MSG-012', 'Real delivery of a message to the trainer after verification by the HeartSpots team', { feature: 'Delivery', manual: true,
    steps: '1. Send a real message (reCAPTCHA by hand)\n2. Ask the HeartSpots team to verify it\n3. Check the trainer receives it', expected: 'The trainer receives the message after verification' });

// ---------- 04 Header, footer, sign in, SEO, mobile ----------
const HF = '04_HeaderFooter.spec.js';
add('HS-HDR-001', 'Heartfulness logo links to the Heartfulness home page (new.staging.heartfulness.org/en)', { module: 'Header', feature: 'Logo', spec: HF, type: 'Navigation',
    steps: '1. Check the logo link', expected: 'href new.staging.heartfulness.org/en and the page opens (host does not exist - DEF-HS-LINK-3)' });
add('HS-HDR-002', 'ABOUT menu (click) lists Who we are and Connect with us with the right Heartfulness pages', { module: 'Header', feature: 'ABOUT', spec: HF, type: 'Navigation',
    steps: '1. Click ABOUT\n2. Check each item', expected: 'Both items shown, links to /global/about-heartfulness and /global/connect-with-us, pages open (host does not exist - DEF-HS-LINK-3)' });
add('HS-HDR-003', 'EXPLORE menu lists Individual Practice, Personal Trainer, Group Sessions and Heartfulness Initiatives with the right pages', { module: 'Header', feature: 'EXPLORE', spec: HF, type: 'Navigation',
    steps: '1. Click EXPLORE\n2. Check each item', expected: 'Four items with the right links; pages open (DEF-HS-LINK-3)' });
add('HS-HDR-004', 'INSIGHTS menu lists Simple Heartfulness Practices, Research, Magazine, Daaji\'s messages (new tabs) and Books', { module: 'Header', feature: 'INSIGHTS', spec: HF, type: 'Navigation',
    steps: '1. Click INSIGHTS\n2. Check each item', expected: 'Items with the right links, Research / Magazine / Daaji in new tabs; pages open (DEF-HS-LINK-3); Books opens the Books page (it links to "#" - DEF-HS-LINK-1)' });
add('HS-HDR-005', 'EVENTS opens the Heartfulness events page; DONATE opens the Heartfulness donation site in a new tab (URL only - nothing donated)', { module: 'Header', feature: 'EVENTS / DONATE', spec: HF, type: 'Navigation', newTab: 'donations.heartfulness.org -> contributions.heartfulness.org/in-en',
    steps: '1. Check EVENTS\n2. Click DONATE', expected: 'EVENTS -> /global/events and opens (DEF-HS-LINK-3); DONATE new tab donations.heartfulness.org (redirects to contributions.heartfulness.org)' });
add('HS-HDR-006', 'GLOBAL opens the region / language list (ENGLISH, UK, US, हिंदी, తెలుగు, FR ...)', { module: 'Header', feature: 'GLOBAL', spec: HF, type: 'UI',
    steps: '1. Click GLOBAL', expected: 'The list of regions and languages (QA shows test entries - OBS-HS-3)' });
add('HS-HDR-008', 'SIGN IN opens the Heartfulness login (QA Keycloak: phone, e-mail, Google, Apple, Sign up); signing in with e-mail returns to HeartSpots signed in and the finder still works', { module: 'Sign in', feature: 'Sign in', spec: HF, priority: 'P1',
    data: 'QA test account (.env HFN_EMAIL)', steps: '1. Click SIGN IN\n2. Check the login options\n3. Sign in with Email\n4. Log in', expected: 'hfnauth.qa.heartfulness.org with the four options and Sign up; back on HeartSpots; SIGN IN gone; results still listed' });
add('HS-FTR-001', 'Footer social links (LinkedIn, Facebook, Twitter, Instagram, Whatsapp) open the Heartfulness pages in new tabs', { module: 'Footer', feature: 'Social', spec: HF, type: 'Navigation', newTab: 'linkedin / facebook / x / instagram / whatsapp',
    steps: '1. Check each social link', expected: 'Links to the Heartfulness pages, target _blank' });
add('HS-FTR-002', 'Google Play and App Store badges open the Heartfulness app link in a new tab', { module: 'Footer', feature: 'App badges', spec: HF, type: 'Navigation', newTab: 'heartfulness.app.link/appwebsite',
    steps: '1. Check both badges', expected: 'Both link to heartfulness.app.link, target _blank' });
add('HS-FTR-003', 'Useful Links (Daaji, Kanha, Trainers, Donate) and Insights (Research, Magazine, Celebrations, Vraj Vaibhav Abhiyan) point to the right sites', { module: 'Footer', feature: 'Links', spec: HF, type: 'Navigation',
    steps: '1. Check every footer link', expected: 'Right destinations; pages open (Trainers -> new.staging.heartfulness.org - DEF-HS-LINK-3)' });
add('HS-FTR-004', 'Footer Terms and Privacy open the terms and privacy pages', { module: 'Footer', feature: 'Terms / Privacy', spec: HF, type: 'Navigation', priority: 'P1',
    steps: '1. Click Terms\n2. Click Privacy', expected: 'The Terms / Privacy pages (404 on HeartSpots - DEF-HS-LINK-2)' });
add('HS-FTR-005', 'Footer shows "© 2026 Heartfulness - All rights reserved"', { module: 'Footer', feature: 'Copyright', spec: HF, type: 'UI',
    steps: '1. Read the footer', expected: 'Copyright with the current year' });
add('HS-TECH-001', 'The page loads without failing requests to its own site (configuration, prefetched pages)', { module: 'Home', feature: 'Health', spec: HF, type: 'Non-functional',
    steps: '1. Open the page and watch the network', expected: 'No 4xx / 5xx from heartspots.staging.heartfulness.org (config "undefined/conf/.../projects.json" 404 - DEF-HS-CFG-1)' });
add('HS-SEO-001', 'Page title and meta description describe HeartSpots (find a trainer / meditation centre)', { module: 'SEO', feature: 'Title', spec: HF, type: 'SEO',
    steps: '1. Read <title> and the meta description', expected: 'Title mentions HeartSpots / trainers; description about finding a trainer or centre (title is just "Heartfulness" - DEF-HS-SEO-1)' });
add('HS-MOB-001', 'Mobile (390 px): no sideways scrolling, the menu button opens the menu, search bar and results usable', { module: 'Mobile', feature: 'Layout', spec: HF, type: 'UI',
    steps: '1. Open on a 390 px wide screen\n2. Open the menu\n3. Read results', expected: 'Page fits the width; menu opens with ABOUT ... DONATE; trainer cards listed' });

const defects = [
    { id: 'DEF-HS-DIST-1', severity: 'Medium', module: 'Search', url: HOME, tc: 'HS-SRCH-007', category: 'Validation',
        title: 'Distance accepts 0, negative, below-minimum (4) and very large (5000) values and searches with them - 0 KM still lists 8 centres',
        description: 'The distance box has min 5 (the slider starts at 5 and ends at 100) but any number is sent: distance=0 lists "TRAINERS(0) MEDITATION CENTERS(8)", distance=-5 shows "No Trainers or Centers available", distance=4 and 5000 search as typed (5000 KM = 943 centres). No message is shown.',
        steps: `1. Open ${HOME}\n2. Choose a place (Chennai)\n3. Enter 0, -5, 4 or 5000 in the distance box\n4. SEARCH`, expected: 'Value kept between 5 and 100 (or a message)', actual: 'Searched with distance=0 / -5 / 4 / 5000; 0 KM returns centres', fix: 'Clamp / validate the distance (5-100) before searching; server: reject distance <= 0.' },
    { id: 'DEF-HS-MSG-1', severity: 'Medium', module: 'Send a message', url: HOME, tc: 'HS-MSG-011', category: 'Functional',
        title: 'Send a message: the Location typed by the visitor is not sent - the request carries the place searched in the finder instead',
        description: 'The pop-up has a Location field, but it offers no suggestions and whatever is typed is dropped. In the contact-us request, formattedAddress / placeId are the place searched in Search Location (e.g. "Vivekanand Marg, Kanha Village, Telangana 509328, India" after searching Kanha Shanti Vanam), and both are empty when the results came from the browser location. The trainer / verification team never sees where the visitor said they are.',
        steps: `1. Open ${HOME}\n2. SEND A MESSAGE on a trainer\n3. Fill the form with Location "Hyderabad"\n4. SUBMIT`, expected: 'The request carries "Hyderabad"', actual: 'formattedAddress = the searched place ("Vivekanand Marg, Kanha Village, ...") or "" with the browser location; "Hyderabad" is not sent', fix: 'Add place suggestions to the field (as in Search Location) or send the typed text.' },
    { id: 'DEF-HS-TXT-1', severity: 'Low', module: 'Send a message', url: HOME, tc: 'HS-MSG-001', category: 'Content',
        title: 'Send a message pop-up: spelling "verification by Hearspots team"',
        description: 'The note under SEND A MESSAGE reads "Your message will be sent after verification by Hearspots team." (missing "t"); the success text spells it "heartspots".',
        steps: '1. Open SEND A MESSAGE', expected: '"... by HeartSpots team."', actual: '"... by Hearspots team."', fix: 'Fix the text (and use one spelling: HeartSpots).' },
    { id: 'DEF-HS-LINK-1', severity: 'Low', module: 'Header', url: HOME, tc: 'HS-HDR-004', category: 'Navigation',
        title: 'INSIGHTS > Books links to "https://new.staging.heartfulness.org#" - goes nowhere',
        description: 'The Books item of the INSIGHTS menu has the href "https://new.staging.heartfulness.org#" (the home page with an empty anchor) instead of the Books page.',
        steps: '1. Click INSIGHTS\n2. Click Books', expected: 'The Heartfulness Books page', actual: 'Heartfulness home page (href ends with "#")', fix: 'Point Books to the Books page (e.g. heartfulness.org/books).' },
    { id: 'DEF-HS-LINK-3', severity: 'High', module: 'Header', url: HOME, tc: 'HS-HDR-001 HS-HDR-002 HS-HDR-003 HS-HDR-004 HS-HDR-005 HS-FTR-003', category: 'Navigation',
        title: 'Logo, ABOUT and EXPLORE menus, EVENTS, INSIGHTS > Simple Heartfulness Practices / Books and footer "Trainers" link to new.staging.heartfulness.org - a host that does not exist',
        description: 'new.staging.heartfulness.org has no DNS record (checked with the local DNS and Google 8.8.8.8 on 09-Dec-2026), so every link to it ends in "This site can\'t be reached": the logo, Who we are, Connect with us, Individual Practice, Personal Trainer, Group Sessions, Heartfulness Initiatives, EVENTS, Simple Heartfulness Practices, Books and the footer Trainers link. Links to other hosts (Research, Magazine, Daaji, Kanha ...) work.',
        steps: `1. Open ${HOME}\n2. Click the Heartfulness logo (or ABOUT > Who we are, EVENTS ...)`, expected: 'The Heartfulness page opens', actual: '"This site can\'t be reached - new.staging.heartfulness.org\'s server IP address could not be found"',
        fix: 'Point the QA build to an existing Heartfulness site (e.g. the staging site that exists, or heartfulness.org) - probably a wrong environment variable.' },
    { id: 'DEF-HS-RES-1', severity: 'Low', module: 'Results', url: HOME, tc: 'HS-RES-005', category: 'Functional',
        title: 'Centre card shows an empty phone link "tel:undefined" when the centre\'s first phone number is missing',
        description: 'For a centre without a first phone number (e.g. "Kanha Shanti Vanam, Chegur" near Kanha) the card renders an empty link to "tel:undefined" before the second number; tapping it on a phone tries to call "undefined".',
        steps: '1. Search "Kanha Shanti Vanam", 5 KM\n2. MEDITATION CENTERS\n3. Look at the phone line of "Kanha Shanti Vanam, Chegur"', expected: 'Only the numbers the centre has', actual: 'An empty link with href "tel:undefined"', fix: 'Skip empty phone numbers when building the phone links.' },
    { id: 'DEF-HS-LINK-2', severity: 'Medium', module: 'Footer', url: u('/global/terms'), tc: 'HS-FTR-004', category: 'Navigation',
        title: 'Footer Terms and Privacy open "404: This page could not be found"',
        description: 'The footer links are relative ("/global/terms", "/global/privacy-policy"), so they open heartspots.staging.heartfulness.org/global/terms and /global/privacy-policy - both answer 404. The pop-up\'s "Terms & Conditions" link uses the full heartfulness.org address and works.',
        steps: `1. Open ${HOME}\n2. Click Terms (or Privacy) in the footer`, expected: 'The Heartfulness Terms / Privacy pages', actual: '404: This page could not be found', fix: 'Use the full heartfulness.org/global/terms and /global/privacy-policy addresses.' },
    { id: 'DEF-HS-CFG-1', severity: 'Low', module: 'Home', url: HOME, tc: 'HS-TECH-001', category: 'Technical',
        title: 'Every page load requests "/undefined/conf/hfn-maintenance-web/projects.json" (404) - a missing configuration value',
        description: 'The page builds a URL from an undefined setting ("undefined/conf/hfn-maintenance-web/projects.json") and gets 404 each time; the maintenance-mode check behind it cannot work.',
        steps: `1. Open ${HOME} with DevTools > Network`, expected: 'No failing request', actual: 'GET .../undefined/conf/hfn-maintenance-web/projects.json -> 404', fix: 'Set the missing environment variable (base URL of the maintenance config).' },
    { id: 'DEF-HS-SEO-1', severity: 'Low', module: 'SEO', url: HOME, tc: 'HS-SEO-001', category: 'SEO',
        title: 'Page title is only "Heartfulness" and the description is the generic Heartfulness one - nothing about HeartSpots / finding a trainer',
        description: 'Search results and browser tabs show "Heartfulness" for this page; the meta description is the general organisation text.',
        steps: `1. Open ${HOME}\n2. Read the browser tab / page source`, expected: 'e.g. "HeartSpots - Find Heartfulness Trainers and Meditation Centres near you"', actual: '"Heartfulness"', fix: 'Set a page-specific title and description.' },
];

const observations = [
    { id: 'OBS-HS-1', type: 'Scope', module: 'Send a message', url: HOME, title: 'Messages are not really delivered by the automation: the contact-us request is intercepted (nothing reaches the HeartSpots verification team) and the site\'s reCAPTCHA may refuse automated browsers - that scenario is then skipped. Real delivery is a manual test case (HS-MSG-012).', tc: 'HS-MSG-009 HS-MSG-010 HS-MSG-012', owner: 'QA' },
    { id: 'OBS-HS-2', type: 'Usability', module: 'Search', url: HOME, title: 'Typing a place without choosing a suggestion and pressing SEARCH gives no hint - a message such as "Please choose a location from the list" would help.', tc: 'HS-SRCH-004', owner: 'Dev team' },
    { id: 'OBS-HS-3', type: 'Content', module: 'Header', url: HOME, title: 'GLOBAL region / language list on QA contains test entries ("HINDII", "LUFFY") - make sure production only lists real regions.', tc: 'HS-HDR-006', owner: 'Content team' },
    { id: 'OBS-HS-4', type: 'Content', module: 'Results', url: HOME, title: 'QA centre addresses skip empty parts badly ("Chengalpattu, , India") and some combine places from different cities - test data; check the address format on production data.', tc: 'HS-RES-002', owner: 'Dev team' },
    { id: 'OBS-HS-5', type: 'Environment', module: 'Home', url: HOME, title: 'Trainer and centre photos are dummy images on QA - not checked (agreed with the tester).', tc: 'HS-RES-001', owner: 'QA' },
    { id: 'OBS-HS-6', type: 'Usability', module: 'Send a message', url: HOME, title: 'After sign in the Send a message form is not pre-filled with the signed-in name and e-mail.', tc: 'HS-HDR-008', owner: 'Dev team' },
    { id: 'OBS-HS-8', type: 'Content', module: 'Results', url: HOME, title: 'Many QA trainers are named "Heartfulness Trainer", often at the same distance (e.g. 3 at 48.1 KM around Chennai) - on the screen they cannot be told apart; the paging check uses the trainer ids instead. Check real names are shown on production.', tc: 'HS-RES-004', owner: 'Content team' },
    { id: 'OBS-HS-7', type: 'Content', module: 'Footer', url: HOME, title: 'Footer "Heartfulness Celebrations" links to the April 2026 page (heartfulness.org/in-en/celebrations/apr-2026) - check it is the intended (current) page.', tc: 'HS-FTR-003', owner: 'Content team' },
];

const fieldValidations = [
    ['Search', 'Search Location', 'Yes', 'A place chosen from the suggestions', 'Chennai (not chosen)', 'No search (no hint - OBS-HS-2)', 'HS-SRCH-002 / 003 / 004'],
    ['Search', 'Distance', 'Yes (default 5)', 'Number 5 - 100 (slider range)', '0, -5, 4, 5000, abc', 'None - searched as typed (DEF-HS-DIST-1)', 'HS-SRCH-006 / 007'],
    ['Search', 'Unit', 'Yes (default KM)', 'KM or MILES', 'MILES', 'Request distanceUnit=MILES', 'HS-SRCH-005'],
    ['Send a message', 'Name', 'Yes', 'Letters and spaces', '(empty), "   ", 12345, @@##', `${MSG.nameEmpty} / ${MSG.nameInvalid}`, 'HS-MSG-003 / 004'],
    ['Send a message', 'Email address', 'Yes', 'Valid e-mail', '(empty), abc, abc@, abc@mail, @mail.com, abc mail@x.com', `${MSG.emailEmpty} / ${MSG.emailInvalid}`, 'HS-MSG-003 / 005'],
    ['Send a message', 'Phone Number', 'No', 'Valid number for the chosen country (default +91)', '+91 123', MSG.phoneInvalid, 'HS-MSG-006 / 007'],
    ['Send a message', 'Location', 'No', 'Free text', 'Hyderabad', 'Not sent - the searched place is sent instead (DEF-HS-MSG-1)', 'HS-MSG-011'],
    ['Send a message', 'Your Message', 'No', 'Free text', '-', '-', 'HS-MSG-009'],
    ['Send a message', 'Terms & Conditions', 'Yes', 'Ticked', '(not ticked)', MSG.terms, 'HS-MSG-003'],
];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, BASE, u, HOME, BASE_PLACE, NO_PLACE, API, MSG, MENUS, T, KD };
