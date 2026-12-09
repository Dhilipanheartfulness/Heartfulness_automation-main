// HFN Magazine - Heartfulness Magazine (print subscription, My Subscription, website) and the Sahaj Marg Quarterly Magazine
// subscription - ONE catalogue for the automation suite AND the QA workbooks (scripts/Heartfulness.org/build_app_reports.py).
// Verified on the staging sites 08-Dec-2026.
//
// Scope given by the tester (08-Dec-2026):
//  1. Sahaj Marg Quarterly subscription (qtlymag-awsstaging): form + ONE payment success and ONE failure, the flow end to end.
//  2. Heartfulness Magazine print subscription: India / United States (different fields), "Give as a gift" toggle (fields change),
//     auto-renewal check-box, payment success / failure. Non auto-renewal flow: pay -> My Subscription -> login with e-mail + OTP
//     (Mailinator) -> auto renewal (enabled at once - confirmed by the tester) -> address edit -> auto renewal + its payment.
//  3. Heartfulness Magazine website: flow and redirections.
// Payments only in TEST mode: Razorpay (key rzp_test_...) for India / Sahaj Marg, the sandbox card gateway for the United States.

const MAG = (process.env.MAG_URL || 'https://awsstaging.heartfulness.org/magazine').replace(/\/$/, '');
const SMQ = (process.env.SMQ_URL || 'https://qtlymag-awsstaging.heartfulness.org').replace(/\/$/, '');
const m = (p = '') => MAG + p;
const PRINT = m('/subscribe/print-subscription');
const DIGITAL = m('/subscribe/digital-subscription');
const LOGIN = m('/subscribe/existing-customers');
const PROFILE = m('/subscribe/user-profile');
const CONFIRM = m('/subscribe/print-subscription-confirmation');
const SMQ_FORM = SMQ + '/subscribe/';

// Prices shown on the print form (staging 08-Dec-2026)
const PRICE = {
    India: { y1: 1500, y2: 2900, gift: 800, currency: 'INR', langs: ['English', 'Hindi', 'Tamil', 'Telugu'], code: '+91', pickup: true },
    'United States': { y1: 65, y2: 120, gift: 65, currency: 'USD', langs: ['English'], code: '+1', pickup: false },
};
// Sahaj Marg Quarterly price per copy (1 year): mailed / picked up at the centre
const SMQ_PRICES = [
    { id: 'price_11', lang: 'English & Hindi', mail: 400, pickupId: 'price_4', pickup: 200 },
    { id: 'price_12', lang: 'Telugu', mail: 350, pickup: 150 },
    { id: 'price_13', lang: 'Tamil', mail: 350, pickup: 150 },
    { id: 'price_14', lang: 'Malayalam', mail: 350, pickup: 150 },
    { id: 'price_15', lang: 'Gujrathi', mail: 350, pickup: 150 },
    { id: 'price_16', lang: 'Marathi', mail: 350, pickup: 150 },
    { id: 'price_17', lang: 'Kannada', mail: 350, pickup: 150 },
];
const CATEGORIES = ['PRACTICE', 'GUIDANCE', 'RESEARCH', 'WELLNESS', 'CHILDREN', 'LEADERSHIP', 'ECOLOGY', 'READER VOICES'];

const app = {
    code: 'mag',
    name: 'HFN Magazine - Heartfulness Magazine & Sahaj Marg Quarterly Magazine subscriptions',
    prefix: 'HFN_Magazine',
    docsDir: 'HFN_Magazine',
    base: m(''),
    env: 'Staging (awsstaging.heartfulness.org/magazine, qtlymag-awsstaging.heartfulness.org) - Razorpay TEST mode, US card gateway sandbox',
    pre: 'Browser open; staging sites reachable; Razorpay checkout in Test Mode (key rzp_test_...); mailinator.com reachable (confirmation e-mails, login OTP)',
    scope: 'Heartfulness Magazine website (home, header / category menus, editions, articles, search, language switch, social / footer links, subscribe pages), ' +
        'the print subscription form for India and the United States (every field validation, prices, gift toggle, auto-renewal check-box), ' +
        'print payments (India Razorpay success / failure, gift, auto-renewal; US card success / decline), the confirmation e-mails, ' +
        'Existing Customers login with e-mail OTP (Mailinator), My Subscription (details, Edit Address, Create Auto Renewal and its payment success / failure, logout), ' +
        'and the Sahaj Marg Quarterly Magazine subscription (form validation, prices, one payment success and one failure, e-mail). ' +
        'Validation scenarios never submit (the subscription request is intercepted); only payment scenarios create QA subscriptions. ' +
        'Out of scope: live payments, the yearly auto-renewal debit itself (manual), login by mobile OTP (SMS - manual), donations.',
    run: 'npm run test:hfn-magazine   (= npx playwright test tests/HFN_Magazine --project=chromium --workers=4 --retries=1)',
    report: 'npm run report:hfn-magazine',
};

const cases = {};
/** Register a scenario. o: { module, feature, url, steps, data, expected, type, priority, newTab, spec, manual, pre } */
function add(id, scenario, o) {
    if (cases[id]) throw new Error('duplicate scenario id ' + id);
    cases[id] = { scenario, module: o.module, feature: o.feature || '', url: o.url || app.base, steps: o.steps || '', data: o.data || '-',
        expected: o.expected || '', type: o.type || 'Functional', priority: o.priority || 'P2', newTab: o.newTab || '', spec: o.spec || '',
        manual: !!o.manual, pre: o.pre };
    if (!o.pre) delete cases[id].pre;
}

// ---------------------------------------------------------------- Website (05_Website.spec.js)
const WS = '05_Website.spec.js';
const W = { module: 'Magazine website', url: m(''), spec: WS };
add('MAG-WEB-001', 'Magazine home page loads: title, heartfulness logo, top links, category menu, featured stories, no broken image, no JavaScript error', { ...W, feature: 'Home page', type: 'Smoke', priority: 'P1',
    steps: `1. Open ${m('')}`, expected: 'HTTP 200; title "Heartfulness Magazine: Meditation, Wellness and Spiritual Life"; CONTACT US / CONTRIBUTE / SUBSCRIBE / DONATE; 8 categories + EDITIONS; "FEATURED STORIES"; every image loads; no JS error' });
add('MAG-WEB-002', 'Top links CONTACT US, CONTRIBUTE, SUBSCRIBE and DONATE open their pages', { ...W, feature: 'Top links', type: 'Navigation', priority: 'P1',
    steps: '1. Click each top link\n2. Check the page\n3. Back', expected: 'Contact Us ("We would love to hear from you"), Contribute ("Contribution Guidelines"), Print Subscription, "Donate to Heartfulness magazine" open in the same tab' });
add('MAG-WEB-003', `Category menu ${CATEGORIES.join(', ')} opens each category page`, { ...W, feature: 'Category menu', type: 'Navigation', priority: 'P1',
    steps: '1. Click each category in the menu\n2. Check the heading and breadcrumb', expected: '/magazine/category/<name> opens with the category heading and "Home › <category>"' });
add('MAG-WEB-004', 'Every category page lists its articles ("Latest Post" / "All Articles")', { ...W, feature: 'Category page', priority: 'P1', url: m('/category/practice'),
    steps: '1. Open each category page\n2. Scroll through "Latest Post" and "All Articles"', expected: 'At least one article card (title + link) on every category page' });
add('MAG-WEB-005', 'EDITIONS opens the editions archive ("Available in PRINT & DIGITAL versions") and an edition opens its page', { ...W, feature: 'Editions', type: 'Navigation',
    steps: '1. Click EDITIONS\n2. Click the latest edition', expected: '/magazine/editions with volumes / months; /magazine/editions/<month-year> opens' });
add('MAG-WEB-006', 'A home page article "READ MORE" opens the article (title, author, date, reading time)', { ...W, feature: 'Article', type: 'Navigation', priority: 'P1',
    steps: '1. Click READ MORE under an article\n2. Read the article page', expected: 'The article opens with its title as heading, author / date / "Min Read" line and the breadcrumb' });
add('MAG-WEB-007', '"LOAD MORE" on the home page adds more articles', { ...W, feature: 'Load more', steps: '1. Count the article links\n2. Click LOAD MORE', expected: 'More article links than before' });
add('MAG-WEB-008', 'Home "SUBSCRIBE" buttons open the "A Word, A Thought, A Question" and the print subscription pages', { ...W, feature: 'Subscribe buttons', type: 'Navigation',
    steps: '1. Click SUBSCRIBE (A Word, A Thought, A Question)\n2. Back\n3. Click "SUBSCRIBE TO"', expected: '"Subscribe to A Word, A Thought, A Question" page; the print subscription form' });
add('MAG-WEB-009', 'Search "meditation" shows matching results', { ...W, feature: 'Search', priority: 'P1', data: 'meditation',
    steps: '1. Click "Type here to Search"\n2. Type meditation, Enter', expected: '"About … results" with magazine articles about meditation' });
add('MAG-WEB-010', 'Language switcher lists English, Hindi, Tamil, Telugu; Hindi shows the magazine in Hindi', { ...W, feature: 'Language', priority: 'P1',
    steps: '1. Click "English" in the header\n2. Click Hindi', expected: 'The four languages are listed (English ticked); Hindi opens /magazine/hi/... with the menu in Hindi (अभ्यास, मार्गदर्शन ...)' });
add('MAG-WEB-011', 'Header social icons open Facebook, Twitter / X, LinkedIn and Instagram in a new tab', { ...W, feature: 'Social icons', type: 'Navigation',
    newTab: 'facebook.com/heartfulnessmagazine | twitter.com/hfn_magazine | linkedin.com/company/heartfulness-magazine | instagram.com/magazine.heartfulness',
    steps: '1. Click each social icon\n2. Check the new tab\n3. Close it', expected: 'Each icon opens the magazine\'s page in a new tab' });
add('MAG-WEB-012', 'Footer "Explore" links, HEARTFLIX, NEWSLETTER, Terms of Use and Privacy & Cookie Policy work', { ...W, feature: 'Footer', type: 'Navigation',
    steps: '1. Request every footer link\n2. Click Terms of Use and Privacy & Cookie Policy', expected: 'Every footer link answers 200; Terms of Use and Privacy & Cookie Policy pages open' });
add('MAG-WEB-013', 'Every link on the home page leads to a working page (no removed / "undefined" page)', { ...W, feature: 'Links', priority: 'P1',
    steps: '1. Collect every magazine link of the home page\n2. Request each', expected: 'Every link answers 200 - no /magazine/undefined or /category/undefined link' });
add('MAG-WEB-014', 'The heartfulness logo returns to the magazine home page', { ...W, feature: 'Logo', type: 'Navigation', url: m('/editions'), steps: '1. Open Editions\n2. Click the logo', expected: '/magazine home page' });
add('MAG-WEB-015', 'Subscribe page: Print / Digital Subscription tabs switch the form and "Existing Customers" opens the login page', { ...W, feature: 'Subscribe tabs', type: 'Navigation', url: PRINT,
    steps: '1. Click Digital Subscription\n2. Click Print Subscription\n3. Click Existing Customers', expected: 'Digital form (language, Name, Email, Terms); print form; "Existing Customers" login (Email / Phone, GET OTP)' });
add('MAG-WEB-016', 'Digital subscription form shows its fields and asks for the mandatory ones', { ...W, feature: 'Digital subscription', url: DIGITAL,
    steps: '1. Open Digital Subscription\n2. Click SUBMIT without filling', expected: 'Choose Edition Language (English / Hindi / Tamil / Telugu), Name*, Email*, Terms check-box; required messages; nothing sent' });

// ---------------------------------------------------------------- Sahaj Marg Quarterly Magazine (03_SahajMarg.spec.js)
const SS = '03_SahajMarg.spec.js';
const S = { module: 'Sahaj Marg Quarterly', url: SMQ_FORM, spec: SS };
add('MAG-SMQ-001', 'Sahaj Marg subscription page loads: banner, notes, subscriber details, deliver at, Abhyasi Id, 7 language options, total INR 0.00', { ...S, feature: 'Page load', type: 'Smoke', priority: 'P1',
    steps: `1. Open ${SMQ_FORM}`, expected: 'Title "Sahaj Marg Quarterly Magazine Subscription"; quarterly.magazine@hfnlife.com mail link; every field; English & Hindi 400, other languages 350; Total Amount INR 0.00' });
add('MAG-SMQ-002', 'SUBMIT appears only after a quantity is entered (nothing to pay before)', { ...S, feature: 'Submit', steps: '1. Look for SUBMIT\n2. Enter 1 copy', expected: 'No SUBMIT with total 0; SUBMIT shown once a copy is chosen' });
add('MAG-SMQ-003', 'Submitting with every subscriber field empty shows "This field is required." for each mandatory field and is not sent', { ...S, feature: 'Mandatory fields', priority: 'P1',
    steps: '1. Enter 1 copy\n2. Click SUBMIT', expected: 'First / Last Name, Mobile, Address 1 / 2, City, State, Postal Code, Email: "This field is required."; stays on the form' });
add('MAG-SMQ-004', 'Mobile number with letters / too short is rejected ("Please enter the valid phone number.")', { ...S, feature: 'Mobile', data: '12ab, 123',
    steps: '1. Enter each value\n2. SUBMIT', expected: '"Please enter the valid phone number."' });
add('MAG-SMQ-005', 'Invalid e-mail addresses are rejected with "Please enter a valid Email" (never a server error)', { ...S, feature: 'Email', data: 'abc, abc@, abc@mail, @mail.com', steps: '1. Enter each e-mail\n2. SUBMIT', expected: 'A "valid email" message for every value; not sent' });
add('MAG-SMQ-006', 'Deliver At "Pickup at nearest center" shows the pickup prices (English & Hindi 200, others 150); "Mail directly" the mail prices (400 / 350)', { ...S, feature: 'Deliver at', priority: 'P1',
    steps: '1. Choose Pickup at nearest center\n2. Choose Mail directly to address given', expected: 'Pickup: 200 / 150; mail: 400 / 350' });
add('MAG-SMQ-007', 'Total Amount is the sum of copies × price (2 × English & Hindi + 1 × Telugu = INR 1,150.00)', { ...S, feature: 'Total amount', priority: 'P1', data: 'English & Hindi 2, Telugu 1',
    steps: '1. Enter the quantities', expected: 'Total Amount INR 1,150.00' });
add('MAG-SMQ-008', 'Quantity accepts digits only - letters / negative numbers are not counted in the total', { ...S, feature: 'Quantity', data: 'x, -1',
    steps: '1. Enter x / -1 in a quantity', expected: 'Total stays INR 0.00 (or a validation message); never a negative amount' });
add('MAG-SMQ-009', 'Country India lists the Indian states; United States lists the US states', { ...S, feature: 'Country / State', data: 'India, United States',
    steps: '1. Read the State list for India\n2. Choose United States', expected: 'India: Andhra Pradesh ... Tamil Nadu; United States: Alabama ... Wyoming' });
add('MAG-SMQ-010', 'Sahaj Marg - Razorpay netbanking payment SUCCESS: confirmation page "Payment for order ID QTLYMAG… is successful"', { ...S, module: 'Sahaj Marg payments', feature: 'Payment success', type: 'E2E', priority: 'P1',
    data: 'Tamil 1 copy (INR 350); Netbanking > State Bank of India > Success', steps: '1. Fill the form validly (Chennai, Tamil Nadu)\n2. SUBMIT\n3. Razorpay (test key): mobile, Netbanking, SBI\n4. Demo bank: Success\n5. Check the result page',
    expected: 'Payment page amount 350 INR, Razorpay ₹350; /qtlymag-subscription-confirmation/ "Thank you for subscribing … Payment for order ID QTLYMAG<n> is successful."' });
add('MAG-SMQ-011', 'Sahaj Marg - Razorpay netbanking payment FAILURE: "Payment Failed - could not be processed"', { ...S, module: 'Sahaj Marg payments', feature: 'Payment failure', type: 'E2E', priority: 'P1',
    data: 'Netbanking > State Bank of India > Failure', steps: '1. Fill and submit\n2. Razorpay: Netbanking, SBI\n3. Demo bank: Failure\n4. Check the result page',
    expected: '/qtlymag-subscription-failed/ "Payment Failed - Payment for order ID QTLYMAG<n> could not be processed. Please try again."' });
add('MAG-SMQ-012', 'Sahaj Marg - confirmation e-mail for the paid subscription and none for the failed one', { ...S, module: 'Sahaj Marg payments', feature: 'Confirmation e-mail', type: 'E2E', priority: 'P1',
    steps: '1. Open the Mailinator inboxes of MAG-SMQ-010 / 011', expected: 'Paid: e-mail "Sahaj Marg Quarterly Magazine"; failed: no e-mail' });

// ---------------------------------------------------------------- Print subscription form (validation, nothing is submitted)
const PS = '04_PrintForm.spec.js';
const P = { module: 'Print subscription form', url: PRINT, spec: PS };
add('MAG-PRT-001', 'Print subscription page loads: Existing Customers, Print / Digital tabs, "Give as a gift" off, country India / United States, every field, SUBMIT', { ...P, feature: 'Page load', type: 'Smoke', priority: 'P1',
    steps: `1. Open ${PRINT}`, expected: 'Title "Heartfulness Magazine Print Subscription | Available in 4 Languages"; gift toggle "off"; Choose your Country (India, United States); all fields; SUBMIT' });
add('MAG-PRT-002', 'Submitting the empty form shows a "required" message for every mandatory field', { ...P, feature: 'Mandatory fields', priority: 'P1',
    steps: '1. Click SUBMIT without filling', expected: 'Language, Number of copies, First / Last name, E-mail, Phone, Shipping Address Line 1 / 2, Pincode, City, State, Accept Terms & Conditions "… is required"; nothing sent' });
add('MAG-PRT-003', 'India: languages English / Hindi / Tamil / Telugu, phone +91, Indian states, 1 year INR 1500 / 2 years INR 2900, pickup option, auto-renewal ticked, no card fields', { ...P, feature: 'India fields', priority: 'P1', data: 'Country India',
    steps: '1. Choose India\n2. Read the fields and prices', expected: 'As listed; "I agree to the auto-renewal subscription." ticked; no Credit Card section' });
add('MAG-PRT-004', 'United States: English only, phone +1, US states, Credit Card + Billing address + discount code, 1 year USD 65 / 2 years USD 120, no pickup option', { ...P, feature: 'United States fields', priority: 'P1', data: 'Country United States',
    steps: '1. Choose United States\n2. Read the fields and prices', expected: 'Card Number, Security Code, Expiration month / year, Same as Billing, Billing name / street / country / city / state / zip, coupon + APPLY; USD 65 / 120; only "Deliver to address given"' });
add('MAG-PRT-005', 'Number of Copies updates "No of Copies" and Total Payable of both plans', { ...P, feature: 'Copies / total', priority: 'P1', data: 'India 2 copies; United States 3 copies',
    steps: '1. India, 2 copies\n2. United States, 3 copies', expected: 'India: INR 3000.00 / 5800.00; United States: USD 195.00 / 360.00' });
add('MAG-PRT-006', 'India - "Give as a gift" ON: donor labels, Gift Note, receiver block, 1-year gift plan INR 800, auto-renewal hidden; OFF restores the form', { ...P, feature: 'Gift toggle - India', priority: 'P1',
    steps: '1. India\n2. Switch "Give as a gift" on\n3. Read the form\n4. Switch it off', expected: 'On: "Donor Address line 1/2", Gift Note*, Same as Donor Address, Receiver Country / First / Last name / Email / Phone / Address 1 / 2 / Postal Code / City / State; only 1 year INR 800; no auto-renewal. Off: shipping labels, 2 plans, auto-renewal back' });
add('MAG-PRT-007', 'United States - "Give as a gift" ON: receiver block added next to the card / billing section, auto-renewal hidden', { ...P, feature: 'Gift toggle - United States', priority: 'P1',
    steps: '1. United States\n2. Switch the gift on', expected: 'Receiver fields (+1 phone, US states) shown together with the card section; no auto-renewal check-box' });
add('MAG-PRT-008', '"Same as Donor Address" copies the donor name / address into the receiver fields', { ...P, feature: 'Gift - same as donor', steps: '1. India, gift on\n2. Fill the donor details\n3. Tick "Same as Donor Address"', expected: 'Receiver fields filled with the donor values' });
add('MAG-PRT-009', 'United States: "Same as Billing Name and Address" copies the subscriber name / address into the billing fields', { ...P, feature: 'US billing address',
    steps: '1. United States, fill name / address\n2. Tick "Same as Billing Name and Address"', expected: 'Billing first / last name, street, city, state, zip copied' });
add('MAG-PRT-010', 'E-mail, phone, pincode and number of copies reject invalid values', { ...P, feature: 'Field formats', priority: 'P1', data: 'e-mail abc@ ; phone 12345 ; pincode 12 / abcdef ; copies 0 / abc',
    steps: '1. India\n2. Enter each invalid value\n3. SUBMIT', expected: 'A validation message for each invalid value; nothing sent' });
add('MAG-PRT-011', 'Names, city and address reject digits-only / symbol-only values', { ...P, feature: 'Name / city formats', data: 'First name 12345, City @@@',
    steps: '1. Enter the values\n2. SUBMIT', expected: 'A validation message; nothing sent' });
add('MAG-PRT-012', 'Terms & Conditions must be accepted; the update / promotional check-boxes are optional', { ...P, feature: 'Terms', steps: '1. Fill the form validly without Terms\n2. SUBMIT', expected: '"Accept Terms & Conditions is required"; nothing sent' });
add('MAG-PRT-013', 'Auto-renewal ticked: SUBMIT asks "Confirm Auto-Renewal" (NO, THANKS / CONFIRM); closing it keeps the form', { ...P, feature: 'Auto-renewal confirmation', priority: 'P1',
    steps: '1. India, fill validly, auto-renewal ticked\n2. SUBMIT\n3. Read the dialog\n4. Close it', expected: '"You have enabled the auto renewal, your subscription will be renewed automatically using your saved payment method until you cancel it."; form kept, nothing sent' });
add('MAG-PRT-014', 'A valid India form sends the subscription with the chosen values (request intercepted - nothing created)', { ...P, feature: 'Valid form - India', priority: 'P1',
    steps: '1. Fill India validly, auto-renewal off\n2. SUBMIT', expected: 'One subscription request with country 1101, language, copies, name, e-mail, address; no validation message' });
add('MAG-PRT-015', 'United States: the card number and security code are NOT sent in the request URL (request intercepted)', { ...P, feature: 'Card data security', priority: 'P1', type: 'Security',
    data: 'Test card 4111 1111 1111 1111, CVV 123', steps: '1. Fill United States validly with the test card\n2. SUBMIT (intercepted)\n3. Read the request', expected: 'Card number / CVV only in the request body over HTTPS - never in the URL (no API key in the URL either)' });
add('MAG-PRT-016', 'Changing the country refreshes the state list and the price / currency', { ...P, feature: 'Country change', steps: '1. India, pick Tamil Nadu\n2. Switch to United States\n3. Back to India',
    expected: 'State emptied and the list changes with the country; INR <-> USD prices' });
add('MAG-PRT-017', 'Existing Customers login: Email / Phone choice, GET OTP; an empty or invalid e-mail is refused', { ...P, feature: 'Existing Customers', url: LOGIN, priority: 'P1', data: '(empty), abc@',
    steps: `1. Open ${LOGIN}\n2. GET OTP with no e-mail\n3. GET OTP with abc@`, expected: 'Email / Phone radio, GET OTP; a validation message and no OTP request for empty / invalid e-mails' });
add('MAG-PRT-018', 'Existing Customers login accepts an e-mail containing "+" (e.g. name+tag@domain): GET OTP sends the OTP', { ...P, feature: 'Existing Customers - "+" e-mail', url: LOGIN, data: 'mag-plus+qa@mailinator.com',
    steps: `1. Open ${LOGIN}
2. Enter an e-mail with "+", GET OTP`, expected: '"One Time Passcode has been sent to your email(…)"; no error' });

// ---------------------------------------------------------------- Print payments (02_PrintPayments.spec.js)
const PY = '02_PrintPayments.spec.js';
const Y = { module: 'Print payments', url: PRINT, spec: PY, type: 'E2E', priority: 'P1' };
const RZ = 'Razorpay checkout (test key)';
add('MAG-PAY-IN-S', 'India (Tamil, 2 copies, 1 year, auto-renewal off) - Razorpay netbanking SUCCESS: confirmation page, amount INR 3000', { ...Y, feature: 'India payment success',
    data: 'Netbanking > State Bank of India > Success', steps: `1. Fill the India form (auto-renewal off)\n2. SUBMIT\n3. ${RZ}: mobile, Netbanking, SBI\n4. Demo bank: Success\n5. Check the confirmation page`,
    expected: 'Payment page amount 3000 INR, auto_renewal=0; Razorpay ₹3,000; "Thank you for subscribing to Heartfulness Magazine. Payment for reference ID HFNMAG<n> is successful."' });
add('MAG-PAY-IN2-S', 'India (English, 1 copy, 2 years) - Razorpay netbanking SUCCESS: amount INR 2900', { ...Y, feature: 'India payment success (2 years)',
    data: '2 year subscription; Netbanking > SBI > Success', steps: '1. Fill the India form, choose 2 year subscription\n2. Pay (Success)', expected: 'Payment page amount 2900 INR; success page' });
add('MAG-PAY-IN-F', 'India - Razorpay netbanking FAILURE: Razorpay "Payment could not be completed", exit -> "Payment Failed!" page', { ...Y, feature: 'India payment failure',
    data: 'Netbanking > SBI > Failure', steps: `1. Fill and submit\n2. ${RZ}: Netbanking, SBI\n3. Demo bank: Failure\n4. Close the checkout, "Yes, exit"\n5. Check the result page`,
    expected: 'Confirmation page with status=failed: "Payment Failed! Payment for reference ID HFNMAG<n> could not be processed. Try again."' });
add('MAG-PAY-GIFT-S', 'India GIFT (Tamil, 2 copies) - Razorpay SUCCESS: amount INR 1600 (gift price 800 × 2)', { ...Y, feature: 'Gift payment success',
    data: 'Gift on, Gift Note, receiver in Chennai; Netbanking > SBI > Success', steps: '1. India, gift on\n2. Fill donor, gift note and receiver\n3. Pay (Success)', expected: 'Payment page amount 1600 INR; success page' });
add('MAG-PAY-AR-S', 'India NEW subscription WITH auto-renewal - CONFIRM, Razorpay card mandate SUCCESS (₹5 authorisation): auto-renewal success page', { ...Y, feature: 'Auto-renewal payment success',
    data: 'Recurring test card 4718 6091 0820 4366, 12/30, CVV 123 > Yes, secure my card > Skip OTP > Pay on bank\'s page > Success',
    steps: '1. India form, auto-renewal ticked\n2. SUBMIT, CONFIRM\n3. Razorpay subscription checkout: mobile, Cards, test card\n4. Secure the card, skip OTP, bank page: Success\n5. Check the result page',
    expected: 'Checkout "a refundable amount of ₹5 will be charged now … ₹3,000 every year"; result page "Payment for reference ID HFNMAG<n> is successful" with auto-renewal enabled - worded for a NEW subscription ("Thank you for subscribing")' });
add('MAG-PAY-AR-LIST', 'The new auto-renewal subscription (MAG-PAY-AR-S) is listed in My Subscription after the e-mail OTP login', { ...Y, feature: 'Auto-renewal subscription listed', url: LOGIN,
    steps: '1. Existing Customers: e-mail of MAG-PAY-AR-S, GET OTP\n2. OTP from Mailinator, SUBMIT\n3. Read Your active subscriptions', expected: 'The subscription with "Auto Renewal Enabled", 2 copies, Tamil' });
add('MAG-PAY-AR-F', 'India NEW subscription WITH auto-renewal - card mandate FAILURE: "Payment Failed!" page', { ...Y, feature: 'Auto-renewal payment failure',
    data: 'Recurring test card > bank page: Failure', steps: '1. India form, auto-renewal ticked, CONFIRM\n2. Razorpay: card, bank page Failure\n3. Check the result page', expected: 'Confirmation page with status=failed, "Payment Failed!"' });
add('MAG-PAY-AR-PLUS', 'India NEW subscription WITH auto-renewal for an e-mail containing "+": the Razorpay subscription checkout opens', { ...Y, feature: 'Auto-renewal - "+" e-mail',
    data: 'mag-plus+ar@mailinator.com', steps: '1. India form, auto-renewal ticked, e-mail with "+"\n2. SUBMIT, CONFIRM\n3. Watch the payment page', expected: 'subscription/preSubscribe answers 200 and the Razorpay subscription checkout opens (as for any other e-mail)' });
add('MAG-PAY-US-S', 'United States (1 copy, 1 year, auto-renewal off) - test card SUCCESS: confirmation page, USD 65', { ...Y, feature: 'US payment success',
    data: 'Card 4111 1111 1111 1111, 12/2030, CVV 123, New York 10001', steps: '1. Fill the US form with the test card, Same as Billing\n2. SUBMIT\n3. Check the confirmation page',
    expected: 'Subscription answer amount 65; "Thank you for subscribing to Heartfulness Magazine … is successful."' });
add('MAG-PAY-US-F', 'United States - card DECLINED by the gateway: the form shows "This transaction has been declined" and no subscription is confirmed', { ...Y, feature: 'US payment failure',
    data: 'Card 4111 1111 1111 1111 with billing ZIP 46282 (sandbox decline)', steps: '1. Fill the US form, billing ZIP 46282\n2. SUBMIT', expected: '"Payment Error" / "This transaction has been declined." on the form - a readable message without the gateway code; no confirmation page' });
add('MAG-PAY-US-CARD', 'United States - an invalid card number is refused ("Please enter a valid Card Number")', { ...Y, feature: 'US invalid card', data: '4111 1111 1111 1112',
    steps: '1. Fill the US form with an invalid card number\n2. SUBMIT', expected: '"Please enter a valid Card Number"; no payment' });
add('MAG-PAY-MAIL', 'Confirmation e-mails: India, gift (donor + receiver) and US subscriptions receive their e-mail; failed payments none', { ...Y, module: 'Confirmation e-mail', feature: 'Confirmation e-mail',
    steps: '1. After the payments open each Mailinator inbox\n2. Read the e-mails', expected: 'India: e-mail with the transaction number; gift: "Heartfulness Magazine Gift Subscription" to donor and receiver with the gift note; US: "Print Subscription Receipt" with USD 65, consistent auto-renewal text; failed payments: no e-mail' });

// ---------------------------------------------------------------- My Subscription (01_MySubscription.spec.js) (non auto-renewal flow -> login -> address -> auto renewal)
const MS = '01_MySubscription.spec.js';
const U = { module: 'My Subscription', url: PROFILE, spec: MS, priority: 'P1' };
add('MAG-SUB-001', 'After a successful payment (auto-renewal off) the confirmation page button leads to the login page (user not logged in yet)', { ...U, feature: 'My Subscription link', type: 'E2E', url: PRINT,
    steps: '1. India subscription, auto-renewal off, Razorpay Success\n2. On the confirmation page click "Create Subscription" (My Subscription)', expected: 'The Existing Customers login page (e-mail / OTP) - not an account page' });
add('MAG-SUB-002', 'Login: GET OTP says "One Time Passcode has been sent to your email(<e-mail>)"; a wrong OTP is refused', { ...U, feature: 'Login - wrong OTP', url: LOGIN, data: 'OTP 000000',
    steps: '1. Existing Customers: e-mail, GET OTP\n2. Enter 000000, SUBMIT', expected: '"Given OTP is not matching with email or mobile number"; stays on the login page' });
add('MAG-SUB-003', 'Login with the e-mail OTP from Mailinator opens My Subscription with the subscription details', { ...U, feature: 'Login - OTP', type: 'E2E', url: LOGIN,
    steps: '1. Read the OTP e-mail ("Please find the OTP below")\n2. Enter it, SUBMIT\n3. Read the page', expected: 'Name and e-mail, ACTIVE / EXPIRED / CREATE SUBSCRIPTION, the subscription: e-mail, phone, type (Print 1 year Tamil), copies 2, start date, amount ₹3000.00, address, Delivery At' });
add('MAG-SUB-004', 'Right after login Create Auto Renewal is offered and enabled (auto renewal not yet on)', { ...U, feature: 'Auto renewal available',
    steps: '1. Look at "Create Auto Renewal" right after login', expected: 'Create Auto Renewal shown and enabled; no "Auto Renewal Enabled" yet (confirmed rule: the address need not be edited first)' });
add('MAG-SUB-005', 'Create Auto Renewal shows the billing name and address read-only (country, name, e-mail, address, pincode, city, state)', { ...U, feature: 'Auto renewal form',
    steps: '1. Click Create Auto Renewal\n2. Read the pop-up\n3. Close it', expected: '"Create Auto Renewal" pop-up with the subscriber values, all fields disabled, SUBMIT' });
add('MAG-SUB-006', 'Edit Address: "Update Contact details" with the current values; copies read-only; an empty Address Line 1 is refused', { ...U, feature: 'Edit Address - validation',
    steps: '1. Click Edit Address\n2. Read the pop-up\n3. Empty Address Line 1, UPDATE', expected: 'Country, language, copies (disabled), name, e-mail, phone, address 1 / 2, pincode, city, state; "Address Line1 is required"' });
add('MAG-SUB-007', 'Edit Address: UPDATE saves the new address ("Contact details have been updated successfully") and My Subscription shows it', { ...U, feature: 'Edit Address - update', data: 'Address Line 1 "45 Updated Street <n>"',
    steps: '1. Enter a new Address Line 1\n2. UPDATE\n3. Close the message', expected: 'Success message; the subscription address shows the new value' });
add('MAG-SUB-008', 'After the address update Create Auto Renewal is available and its pop-up shows the UPDATED address', { ...U, feature: 'Auto renewal after update',
    steps: '1. Click Create Auto Renewal\n2. Read the address', expected: 'Enabled; the pop-up shows the new Address Line 1' });
add('MAG-SUB-009', 'Auto renewal payment FAILURE (card mandate, bank page Failure): "Payment Failed!" and auto renewal is still not enabled', { ...U, feature: 'Auto renewal payment failure', type: 'E2E',
    data: 'Recurring test card > Failure', steps: '1. Create Auto Renewal, SUBMIT\n2. Razorpay subscription checkout: ₹5 now, yearly amount; card; bank page Failure\n3. Back to My Subscription',
    expected: 'Result page status=failed "Payment Failed!"; My Subscription still offers Create Auto Renewal (no "Auto Renewal Enabled")' });
add('MAG-SUB-010', 'Auto renewal payment SUCCESS (card mandate): "Your subscription has been renewed with auto-renewal enabled"', { ...U, feature: 'Auto renewal payment success', type: 'E2E',
    data: 'Recurring test card 4718 6091 0820 4366 > Success', steps: '1. Create Auto Renewal, SUBMIT\n2. Razorpay: card, secure, skip OTP, bank page Success\n3. Read the result page',
    expected: 'Checkout ₹5 refundable now, then the yearly amount; result "Payment for reference ID HFNMAG<n>-<k> is successful … auto-renewal enabled"; "My Subscriptions" button' });
add('MAG-SUB-011', 'My Subscription then shows "Auto Renewal Enabled" and no longer offers Create Auto Renewal', { ...U, feature: 'Auto renewal enabled',
    steps: '1. Open My Subscription (log in again with OTP if asked)\n2. Read the subscription', expected: '"Auto Renewal Enabled" on the subscription; "Auto Renewal" instead of "Create Auto Renewal"' });
add('MAG-SUB-012', 'EXPIRED SUBSCRIPTION tab lists expired subscriptions (none for a new subscriber) and CREATE SUBSCRIPTION opens the print form', { ...U, feature: 'Tabs',
    steps: '1. Click EXPIRED SUBSCRIPTION\n2. Click CREATE SUBSCRIPTION', expected: 'Expired list / empty message; the print subscription form' });
add('MAG-SUB-013', 'LOGOUT ends the session: My Subscription opened again by its URL shows the login page, not the subscriber', { ...U, feature: 'Logout', steps: '1. Click LOGOUT\n2. Open My Subscription again by its URL', expected: 'No subscriber data; the Existing Customers login page' });
add('MAG-SUB-014', 'Auto-renewal e-mails: the subscriber receives the auto-renewal notification', { ...U, feature: 'Auto-renewal e-mail', type: 'E2E',
    steps: '1. Open the subscriber\'s Mailinator inbox', expected: 'E-mail "Heartfulness Print Subscription - Auto-renewal Subscription Notification"' });

// ---------------------------------------------------------------- manual test cases
const MAN_PRE = 'A print subscription with auto-renewal enabled in the QA environment';
const man = (id, scenario, o) => add(id, scenario, { module: 'Manual', type: 'Manual', priority: 'P2', manual: true, ...o });
man('MAG-MAN-001', 'Auto-renewal: the yearly amount is debited on the Next Renewal Date and the subscription is extended', { feature: 'Yearly debit', pre: MAN_PRE,
    steps: '1. Ask the payments team to run the renewal (or wait for the date) on a test subscription\n2. Check My Subscription and the e-mails', expected: 'Yearly amount charged on the saved test card; new renewal date; renewal e-mail' });
man('MAG-MAN-002', 'Existing Customers login with the MOBILE number (SMS OTP)', { feature: 'Login by mobile', url: LOGIN, pre: 'A subscriber with a reachable test mobile number',
    steps: '1. Existing Customers: choose Phone, enter the number, GET OTP\n2. Enter the SMS OTP', expected: 'My Subscription of that subscriber (not automated: the OTP goes to a real phone)' });
man('MAG-MAN-003', 'Auto Renewal management: cancel the auto renewal from My Subscription', { feature: 'Cancel auto renewal', pre: MAN_PRE,
    steps: '1. Log in\n2. Click "Auto Renewal" on the subscription\n3. Cancel the auto renewal', expected: 'Auto renewal cancelled at Razorpay, the badge disappears, e-mail sent (needs the expected flow from the dev team)' });
man('MAG-MAN-004', 'Printed copy delivery / Heartspot pickup after a subscription', { feature: 'Delivery', pre: 'A paid QA subscription',
    steps: '1. Check the subscription in CiviCRM (back office)', expected: 'Membership created with the right plan, copies, language, delivery option' });

// ---------------------------------------------------------------- known defects (verified on staging 08-Dec-2026)
const defects = [
    { id: 'DEF-MAG-SEC-1', severity: 'Critical', module: 'Print subscription form', url: PRINT, tc: 'MAG-PRT-015', category: 'Security',
        title: 'United States subscription sends the full CARD NUMBER and SECURITY CODE (CVV) - and the CiviCRM API key - in the request URL',
        description: 'On SUBMIT the US form calls https://sandboxsubscription.heartfulnessmagazine.com/civicrm/?q=civicrm/member/api&api_key=…&json={…"credit_card_number":"4111…","cvv2":"123"…} - the whole form, with the card number, CVV and the API key, is in the query string (the POST body is empty). URLs are written to server / proxy / CDN logs and browser tools, so card data and the API key leak (PCI-DSS violation).',
        steps: `1. Open ${PRINT}\n2. United States, fill the form with a test card\n3. Open DevTools > Network, SUBMIT\n4. Look at the member/api request URL`, expected: 'Card data only in the POST body (better: tokenised by the gateway in the browser); no API key in the browser', actual: 'Card number, CVV and api_key in the URL',
        fix: 'Send the data in the POST body, tokenise the card with the gateway\'s JS (Accept.js), and call CiviCRM from the server with the key kept server-side.' },
    { id: 'DEF-MAG-SEC-2', severity: 'High', module: 'Existing Customers / My Subscription', url: LOGIN, tc: 'MAG-SUB-003', category: 'Security',
        title: 'The CiviCRM API key is used from the browser and the login OTP is checked by sending it with the API key in the URL (subscription/list&api_key=…&email=…&otp=…)',
        description: 'Login, subscriber data, contact update and subscription creation call sandboxsubscription.heartfulnessmagazine.com directly from the browser with api_key in the URL. Anyone can read the key from the page and call the CiviCRM API for any contact; the OTP is also sent in the URL on every page load of My Subscription.',
        steps: `1. Open ${LOGIN}, log in with e-mail + OTP\n2. DevTools > Network`, expected: 'No API key in the browser; OTP verified once by the server, then a session', actual: 'api_key=… and otp=… in the request URLs', fix: 'Proxy the CiviCRM calls through the magazine backend; keep the key server-side; use a session token after the OTP check.' },
    { id: 'DEF-MAG-AUTH-1', severity: 'Medium', module: 'My Subscription', url: PROFILE, tc: 'MAG-SUB-013', category: 'Functional',
        title: 'My Subscription (/subscribe/user-profile) opened by its URL (bookmark, refresh, e-mail link) without login shows an empty account page with LOGOUT instead of the login page',
        description: 'Inside the site the "Existing Customers" link does redirect to the login page, but loading /subscribe/user-profile directly in a new browser shows LOGOUT, the ACTIVE / EXPIRED / CREATE SUBSCRIPTION tabs and "No active Subscriptions for your account" - a subscriber thinks the subscription is missing.',
        steps: `1. Open ${PROFILE} in a new browser (not logged in)`, expected: 'Redirect to the Existing Customers login page', actual: 'Empty account page with LOGOUT and "No active Subscriptions for your account"', fix: 'Apply the same login guard on a direct page load (server side / on mount).' },
    { id: 'DEF-MAG-AUTH-2', severity: 'Medium', module: 'My Subscription', url: CONFIRM, tc: 'MAG-SUB-001', category: 'Functional',
        title: 'After a successful payment the confirmation page button "Create Subscription" (My Subscription link) opens the print subscription FORM instead of the login page',
        description: 'The button links to /subscribe/user-profile; with no logged-in subscriber the page then redirects to /subscribe/print-subscription. The subscriber who just paid lands on an empty subscription form instead of the Existing Customers login (e-mail + OTP) that leads to My Subscription. The label "Create Subscription" also does not say "My Subscription".',
        steps: '1. Pay an India print subscription with auto-renewal off (Success)\n2. On the confirmation page click "Create Subscription"', expected: 'The Existing Customers login page (e-mail / OTP), then My Subscription', actual: 'The print subscription form', fix: 'Redirect a visitor without session to /subscribe/existing-customers (as the "Existing Customers" link does) and label the button "My Subscription".' },
    { id: 'DEF-MAG-AR-2', severity: 'Low', module: 'Print payments', url: CONFIRM, tc: 'MAG-PAY-AR-S', category: 'Content',
        title: 'A NEW subscription paid with auto-renewal shows "Thank you for renewing your Heartfulness Magazine subscription … has been renewed"',
        description: 'The first subscription with the auto-renewal box ticked lands on the renewal wording ("renewal=1" in the URL) although nothing was renewed.',
        steps: `1. ${PRINT}: India, auto-renewal ticked, SUBMIT, CONFIRM\n2. Pay the mandate (Success)`, expected: '"Thank you for subscribing … auto-renewal enabled"', actual: '"Thank you for renewing your Heartfulness Magazine subscription. … Your subscription has been renewed with auto-renewal enabled."', fix: 'Use the new-subscription text when the subscription was created in the same flow.' },
    { id: 'DEF-MAG-AR-3', severity: 'High', module: 'My Subscription', url: PROFILE, tc: 'MAG-PAY-AR-LIST', category: 'Functional',
        title: 'A new subscription paid with auto-renewal is NOT listed in My Subscription ("No active Subscriptions for your account")',
        description: 'After the ₹5 mandate succeeded (success page, auto-renewal notification e-mail) the subscriber logs in with the e-mail OTP: My Subscription shows no name and "No active Subscriptions for your account". Only ₹5 was authorised - confirm when / whether the first year is charged and the membership created.',
        steps: `1. ${PRINT}: India, auto-renewal ticked, pay the mandate (Success)\n2. ${LOGIN}: same e-mail, OTP`, expected: 'The new subscription with "Auto Renewal Enabled"', actual: '"No active Subscriptions for your account" (checked 5+ minutes later)', fix: 'Create / activate the membership when the subscription is authorised (Razorpay webhook) and charge / record the first year.' },
    { id: 'DEF-MAG-TXT-1', severity: 'Low', module: 'Print payments', url: CONFIRM, tc: 'MAG-PAY-IN-F MAG-PAY-AR-F MAG-SUB-009', category: 'Content',
        title: 'Payment failed page: spelling "could not be proceesed"', description: 'The failure text reads "Payment for reference ID HFNMAG<n> could not be proceesed. Try again."',
        steps: '1. Pay a print subscription and choose Failure in the demo bank', expected: '"could not be processed"', actual: '"could not be proceesed"', fix: 'Fix the text.' },
    { id: 'DEF-MAG-US-1', severity: 'Low', module: 'Print payments', url: PRINT, tc: 'MAG-PAY-US-F', category: 'Usability',
        title: 'US card decline shows the raw gateway text with its code: "2 This Transaction Has Been Declined."', description: 'The gateway reason code "2" is shown to the subscriber and the sentence is title-cased.',
        steps: '1. United States form, billing ZIP 46282 (sandbox decline)\n2. SUBMIT', expected: 'A friendly message, e.g. "Your card was declined. Please use another card."', actual: '"2 This Transaction Has Been Declined."', fix: 'Map gateway codes to readable messages.' },
    { id: 'DEF-MAG-MAIL-1', severity: 'Medium', module: 'Confirmation e-mail', url: PRINT, tc: 'MAG-PAY-MAIL', category: 'Content',
        title: 'US receipt e-mail of a subscription WITHOUT auto-renewal says "Thank you for … enabling auto-renewal" and ends with "Auto renewal Disabled."',
        description: 'The "Heartfulness Magazine Print Subscription Receipt" e-mail of a US subscription paid with the auto-renewal box unticked contradicts itself.',
        steps: '1. US subscription, auto-renewal unticked, test card\n2. Open the receipt e-mail', expected: 'Text matching the choice (no auto-renewal)', actual: '"Thank you for subscribing to Heartfulness magazine and enabling auto-renewal …" … "Auto renewal Disabled."', fix: 'Choose the e-mail text from the auto-renewal flag.' },
    { id: 'DEF-MAG-SMQ-1', severity: 'High', module: 'Sahaj Marg Quarterly', url: SMQ_FORM, tc: 'MAG-SMQ-005', category: 'Security',
        title: 'Sahaj Marg form: an e-mail with nothing after / before the "@" ("abc@", "@mail.com") crashes the server - PHP "ValueError: idn_to_ascii(): Argument #1 ($domain) must not be empty" with the full stack trace and server paths',
        description: 'CiviCRM e-mail validation (CRM/Utils/Rule.php line 696) throws on an empty domain / local part. The subscriber sees a white page with the PHP error and a 20-line stack trace exposing /srcm/projects/sahajmargsubscription/... paths, and the entered data is lost.',
        steps: `1. Open ${SMQ_FORM}
2. Fill the form, 1 copy, e-mail "abc@"
3. SUBMIT`, expected: '"Please enter a valid Email" on the form', actual: 'ValueError page with stack trace', fix: 'Guard the empty domain before idn_to_ascii (CiviCRM patch / upgrade), validate the e-mail format in the browser, and turn off display of PHP errors on the server.' },
    { id: 'DEF-MAG-SMQ-2', severity: 'Medium', module: 'Sahaj Marg Quarterly', url: SMQ_FORM, tc: 'MAG-SMQ-008', category: 'Functional',
        title: 'Sahaj Marg form: a negative quantity (-1) is accepted and gives a NEGATIVE Total Amount',
        description: 'The language quantity boxes accept "-1"; the Total Amount turns negative (e.g. INR -400.00 / -350.00).',
        steps: `1. Open ${SMQ_FORM}
2. Enter -1 in a language quantity`, expected: 'Negative numbers rejected; total never below 0', actual: 'Negative Total Amount', fix: 'min="0" on the inputs and a server-side check (whole numbers ≥ 0).' },
    { id: 'DEF-MAG-PLUS-1', severity: 'Medium', module: 'Existing Customers / My Subscription', url: LOGIN, tc: 'MAG-PRT-018', category: 'Functional',
        title: 'Subscribers whose e-mail contains "+" cannot log in: GET OTP answers "Invalid HMAC token"',
        description: 'The OTP request (civicrm/generate/otp&email=…) puts the e-mail in the URL WITHOUT encoding the "+", so the server reads it as a space and the HMAC check fails. The subscription itself accepts and stores such e-mails (the subscription request encodes "+" as %2B), so these subscribers can pay but never reach My Subscription.',
        steps: `1. Subscribe with an e-mail like name+tag@domain (or use any "+" e-mail)
2. ${LOGIN}: enter it, GET OTP`, expected: '"One Time Passcode has been sent …" and the OTP e-mail', actual: '"Invalid HMAC token" under the e-mail field; no OTP', fix: 'encodeURIComponent() the e-mail in the OTP / login requests (as the subscription request already does).' },
    { id: 'DEF-MAG-PLUS-2', severity: 'High', module: 'Print payments', url: PRINT, tc: 'MAG-PAY-AR-PLUS', category: 'Functional',
        title: 'Auto-renewal subscription cannot be paid for an e-mail containing "+": payment page spins on "Please don\'t hit back button or refresh" - preSubscribe answers 400 "Invalid signature"',
        description: 'The payment page builds the subscription/preSubscribe request with the e-mail decoded from the URL query, so the "+" becomes a space ("name tag@domain") and the signature check fails (400 Bad Request, "Invalid signature"). The Razorpay checkout never opens; refreshing gives "Payment session reset". One-time (non auto-renewal) payments with the same e-mail work.',
        steps: `1. ${PRINT}: India, auto-renewal ticked, e-mail like name+tag@domain
2. SUBMIT, CONFIRM`, expected: 'The Razorpay subscription checkout (₹5 refundable mandate, ₹3,000 yearly)', actual: 'Endless "Please don\'t hit back button or refresh"; preSubscribe 400 "Invalid signature"', fix: 'Encode the e-mail (%2B) when passing it to the payment page, or sign / send the value exactly as received.' },
    { id: 'DEF-MAG-CAT-1', severity: 'High', module: 'Magazine website', url: m('/category/practice'), tc: 'MAG-WEB-004', category: 'Functional',
        title: 'Category pages (PRACTICE, GUIDANCE, RESEARCH, WELLNESS, CHILDREN, LEADERSHIP, ECOLOGY, READER VOICES) show no articles - only the "Latest Post" / "All Articles" headings',
        description: 'Every category reached from the main menu renders an empty list, so readers cannot browse the magazine by topic.',
        steps: `1. Open ${m('')}\n2. Click PRACTICE (or any category)`, expected: 'The category\'s articles', actual: 'Headings only, no article', fix: 'Check the category query (hm-category-menus / articles API) for the en locale.' },
    { id: 'DEF-MAG-LINK-1', severity: 'Medium', module: 'Magazine website', url: m(''), tc: 'MAG-WEB-013', category: 'Functional',
        title: 'Home page has article links to /magazine/undefined (HTTP 410 "This page has been permanently removed") and /magazine/category/undefined ("not available in .")',
        description: 'A story card on the home page has no slug: its image, title and category link point to "undefined".',
        steps: `1. Open ${m('')}\n2. Find the card linking to /magazine/undefined and click it`, expected: 'The article', actual: '410 "This page has been permanently removed"; the category link shows "The page you are looking for is not available in ."', fix: 'Skip / fix the story without slug in the home page data.' },
];
const observations = [

    { id: 'OBS-MAG-1', type: 'Functional', module: 'My Subscription', url: PROFILE, title: 'A 1-year subscription started 2026-12-08 shows "Next Renewal Date: 2027-11-07" (11 months) - the e-mails say "Subscription End Date 2027-11-07". Confirm the term (12 issues from the following month?)', tc: 'MAG-SUB-003', owner: 'Magazine team' },
    { id: 'OBS-MAG-2', type: 'Functional', module: 'Print payments', url: PRINT, title: 'Auto-renewal checkout charges only a refundable ₹5 now and the yearly amount from the renewal date - for a NEW subscription the first year therefore seems unpaid (see DEF-MAG-AR-3). Confirm the intended charging', tc: 'MAG-PAY-AR-S', owner: 'Dev team' },
    { id: 'OBS-MAG-3', type: 'Usability', module: 'Print payments', url: PROFILE, title: 'The auto-renewal checkout asks for the mobile number again: the site sends phone_number "" to the payment service although the subscriber has a phone', tc: 'MAG-SUB-010', owner: 'Dev team' },
    { id: 'OBS-MAG-4', type: 'Test limitation', module: 'Print payments', url: PRINT, title: 'Razorpay offers UPI only as a QR code on desktop, so UPI is not paid automatically - netbanking (one-time) and the recurring test card (auto-renewal) are paid end to end', tc: 'MAG-PAY-AR-S', owner: 'QA' },
    { id: 'OBS-MAG-5', type: 'Usability', module: 'Confirmation e-mail', url: LOGIN, title: 'The login OTP e-mail and the India subscription e-mail have the same subject "Heartfulness Magazine Print Subscription" - an OTP e-mail with a clear subject would help subscribers', tc: 'MAG-SUB-003', owner: 'Dev team' },
    { id: 'OBS-MAG-6', type: 'Usability', module: 'Print subscription form', url: PRINT, title: 'The US card number is checked only by the server after SUBMIT ("Please enter a valid Card Number") - no check while typing', tc: 'MAG-PAY-US-CARD', owner: 'Dev team' },
    { id: 'OBS-MAG-7', type: 'Content', module: 'Print payments', url: CONFIRM, title: 'Confirmation page "reference ID": India shows the subscription number (HFNMAG<n>), the United States shows the gateway payment id (e.g. 120095264270)', tc: 'MAG-PAY-US-S', owner: 'Dev team' },
    { id: 'OBS-MAG-8', type: 'Content', module: 'Magazine website', url: m(''), title: 'Language switcher sends Hindi / Tamil / Telugu to /<lang>/editions (not a home page); Kannada is also offered (not in the brief); /magazine/ta redirects to /ta/editions; the Hindi home page shows "No Post" blocks', tc: 'MAG-WEB-010', owner: 'Web team' },
    { id: 'OBS-MAG-9', type: 'Content', module: 'Magazine website', url: m('/editions'), title: 'Editions "Sort by Year" offers "august" among the years', tc: 'MAG-WEB-005', owner: 'Web team' },
    { id: 'OBS-MAG-10', type: 'Environment', module: 'Sahaj Marg Quarterly', url: SMQ_FORM, title: 'Sahaj Marg uses the payment page payments-hfn-qa.web.app (account razorpay_het_hfn_magazine_quarterly); the print subscription uses payments.staging.heartfulness.org - both Razorpay TEST', tc: 'MAG-SMQ-010', owner: 'Dev team' },
    { id: 'OBS-MAG-11', type: 'Content', module: 'Magazine website', url: m(''), title: 'Home page "Fever" story shows "No Post"; test articles ("Testing Image Responsive") are published on staging', tc: 'MAG-WEB-001', owner: 'Content team' },
    { id: 'OBS-MAG-12', type: 'Performance', module: 'My Subscription', url: PROFILE, title: 'A new print subscription (auto-renewal off) appears in My Subscription only 12-20 minutes after the successful payment (730 s and 1216 s measured on 2026-12-08/09); until then the subscriber who logs in sees no name and "No active Subscriptions for your account"', tc: 'MAG-SUB-003', owner: 'Dev team' },
];

const fieldValidations = [
    ['Print - India / US', 'Choose your Country', 'Yes', 'India / United States', '(none)', 'Fields depend on the country', 'MAG-PRT-003 / 004'],
    ['Print - India / US', 'Choose Edition Language', 'Yes', 'India: English / Hindi / Tamil / Telugu; US: English', 'Select Language', 'Language is required', 'MAG-PRT-002'],
    ['Print - India / US', 'Number of Copies', 'Yes', 'Whole number ≥ 1', '(empty), 0, abc', 'Number of copies is required / invalid', 'MAG-PRT-002 / 010'],
    ['Print - India / US', 'First Name, Last Name', 'Yes', 'Letters', '(empty), 12345', 'First / Last name is required', 'MAG-PRT-002 / 011'],
    ['Print - India / US', 'Email', 'Yes', 'Valid e-mail', '(empty), abc@', 'E-mail is required / invalid', 'MAG-PRT-002 / 010'],
    ['Print - India / US', 'Phone', 'Yes', '+91 10 digits / +1 10 digits', '(empty), 12345', 'Phone number is required / invalid', 'MAG-PRT-002 / 010'],
    ['Print - India / US', 'Shipping (Donor) Address line 1 / 2, City', 'Yes', 'Text', '(empty)', '… is required', 'MAG-PRT-002'],
    ['Print - India / US', 'Pincode', 'Yes', 'India 6 digits; US 5 digits', '(empty), 12, abcdef', 'Pincode is required / invalid', 'MAG-PRT-002 / 010'],
    ['Print - India / US', 'State', 'Yes', 'State of the chosen country', 'Select the State', 'State is required', 'MAG-PRT-002 / 016'],
    ['Print - India / US', 'I agree to the Terms & Conditions', 'Yes', 'Ticked', '(unticked)', 'Accept Terms & Conditions is required', 'MAG-PRT-012'],
    ['Print - India / US', 'I agree to the auto-renewal subscription', 'No', 'Ticked by default (hidden for gifts)', '-', 'Confirm Auto-Renewal dialog on SUBMIT', 'MAG-PRT-013'],
    ['Print - US', 'Card Number, Security Code, Expiration', 'Yes', 'Valid card', '4111 1111 1111 1112', 'Please enter a valid Card Number (server)', 'MAG-PAY-US-CARD'],
    ['Print - US', 'Billing First / Last Name, Street, City, State, Zip', 'Yes', 'Text / list; "Same as Billing" copies', '(empty)', 'required', 'MAG-PRT-009'],
    ['Print - Gift', 'Gift Note, Receiver Country / Name / Email / Phone / Address / Postal Code / City / State', 'Yes (gift)', 'As for the subscriber; "Same as Donor Address" copies', '(empty)', 'required', 'MAG-PRT-006 / 008'],
    ['Existing Customers', 'Email / Phone', 'Yes', 'Registered e-mail', '(empty), abc@', 'validation message, no OTP sent', 'MAG-PRT-017'],
    ['Existing Customers', 'Enter OTP', 'Yes', 'OTP from the e-mail', '000000', 'Given OTP is not matching with email or mobile number', 'MAG-SUB-002'],
    ['Edit Address', 'Address Line 1 (and other contact fields)', 'Yes', 'Text', '(empty)', 'Address Line1 is required', 'MAG-SUB-006'],
    ['Sahaj Marg', 'First / Last Name, Address 1 / 2, City, State, Postal Code, Email', 'Yes', 'Text / list', '(empty)', 'This field is required.', 'MAG-SMQ-003'],
    ['Sahaj Marg', 'Mobile Number', 'Yes', 'Valid phone number', '12ab, 123', 'Please enter the valid phone number.', 'MAG-SMQ-004'],
    ['Sahaj Marg', 'Email', 'Yes', 'Valid e-mail', 'abc, abc@, abc@mail', 'valid e-mail message', 'MAG-SMQ-005'],
    ['Sahaj Marg', 'Deliver At', 'Yes', 'Mail directly (400 / 350) / Pickup (200 / 150)', '-', 'Prices change', 'MAG-SMQ-006'],
    ['Sahaj Marg', 'Language quantities', 'At least one', 'Whole numbers', 'x, -1', 'Not counted in the total', 'MAG-SMQ-007 / 008'],
];

const T = (id) => { if (!cases[id]) throw new Error('unknown scenario id ' + id); return `${id} | ${cases[id].scenario}`; };
const KD = (id) => { const d = defects.find((x) => x.id === id); if (!d) throw new Error('unknown defect ' + id); return [id, d.title]; };

module.exports = { app, cases, defects, observations, fieldValidations, MAG, SMQ, m, PRINT, DIGITAL, LOGIN, PROFILE, CONFIRM, SMQ_FORM, PRICE, SMQ_PRICES, CATEGORIES, T, KD };
