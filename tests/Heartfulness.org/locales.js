// Heartfulness.org language sites - the single list of all 18 locales offered by the site's language selector.
//
//   status 'automated' = a full regression suite exists in tests/Heartfulness.org/<folder>/
//   status 'pending'   = not automated yet (create it with: npm run hfn:new-locale -- <code>)
//
// Used by scripts/Heartfulness.org/new-locale.js and scripts/Heartfulness.org/run-hfn-suites.js; keep the status in
// step with the folders. (The header language-selector scenarios HFN-LANG-003..018 check the same 16 destinations.)
const LOCALES = [
    { code: 'in-en', name: 'English (India)', label: 'English', url: 'https://heartfulness.org/in-en/', status: 'automated' },
    { code: 'in-hi', name: 'Hindi', label: 'à¤¹à¤¿à¤‚à¤¦à¥€', url: 'https://heartfulness.org/in-hi/', status: 'automated' },
    { code: 'in-mr', name: 'Marathi', label: 'à¤®à¤°à¤¾à¤ à¥€', url: 'https://heartfulness.org/in-mr/', status: 'automated' },
    { code: 'in-tl', name: 'Telugu', label: 'à°¤à±†à°²à±à°—à±', url: 'https://heartfulness.org/in-tl/', status: 'automated' },
    { code: 'jp', name: 'Japan', label: 'JP', url: 'https://heartfulness.org/jp/', status: 'automated' },
    { code: 'sg', name: 'Singapore', label: 'SG', url: 'https://heartfulness.org/sg/', status: 'automated' },
    { code: 'uk', name: 'United Kingdom', label: 'UK', url: 'https://www.heartfulness.uk/', status: 'automated' }, // separate Wix site - own uk-specific suite (not the shared heartfulness.org layout)
    { code: 'lv', name: 'Latvia', label: 'LV', url: 'https://heartfulness.org/lv/', status: 'automated' },
    { code: 'ua', name: 'Ukraine', label: 'UA', url: 'https://heartfulness.org/ua/', status: 'automated' },
    { code: 'si', name: 'Slovenia', label: 'SI', url: 'https://heartfulness.org/si/', status: 'automated' },
    { code: 'ru', name: 'Russia', label: 'RU', url: 'https://heartfulness.org/ru/', status: 'automated' },
    { code: 'ro', name: 'Romania', label: 'RO', url: 'https://heartfulness.org/ro/', status: 'automated' },
    { code: 'no-en', name: 'Norway (English)', label: 'NO-EN', url: 'https://heartfulness.org/no-en/', status: 'automated' },
    { code: 'no-no', name: 'Norway (Norwegian)', label: 'NO-NO', url: 'https://heartfulness.org/no-no/', status: 'automated' },
    { code: 'hr', name: 'Croatia', label: 'HR', url: 'https://heartfulness.org/hr/', status: 'automated' },
    { code: 'ke', name: 'Kenya', label: 'KE', url: 'https://heartfulness.org/ke/', status: 'automated' },
    { code: 'us', name: 'United States', label: 'US', url: 'https://heartfulness.org/us/', status: 'automated' },
    { code: 'global', name: 'Global', label: 'GLOBAL', url: 'https://heartfulness.org/global/', status: 'automated' },
];

const byCode = (code) => LOCALES.find((l) => l.code === code);

module.exports = { LOCALES, byCode };
