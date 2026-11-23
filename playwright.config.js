// @ts-check
require('dotenv').config();
const { defineConfig, devices } = require('@playwright/test');
const path = require('path');

// Generate a readable timestamp (e.g., 25-01-2025_14-45-12)  ==> Added by RanjithKumar
const getReadableTimestamp = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0'); // Months are 0-based
  const date = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${date}-${month}-${year}_${hours}-${minutes}-${seconds}`;
};

/**
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  testDir: './tests',
  /* Different spec files still run in parallel with each other, but tests within
     the same file always run one after another in a single worker. Needed because
     DS_LangVerify.spec.js's 12 language tests share one Gmail inbox over IMAP —
     concurrent workers polling the same mailbox race for OTPs. */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry to absorb transient flakiness against the live staging site (more retries on CI) */
  retries: process.env.CI ? 2 : 1,
  /* Cap parallel workers: too many concurrent real browsers hitting the same live
     staging site starve each other (slow navigations, dropped connections) and cause
     flaky timeouts across unrelated test files. Opt out of parallelism entirely on CI. */
  /* 4 = what this kind of PC (8 cores / 16 GB) handles well for the HFN suites; --workers=N overrides it. */
  workers: process.env.CI ? 1 : 4,

  /* Assertion timeout. The default 5s is too short for the live site when several suites run in parallel
     (e.g. --workers=8): client-rendered content then appears after 5s and checks fail although the page is fine.
     Passing checks are not slowed down - expect() returns as soon as the condition holds. */
  expect: { timeout: 15000 },

   /* Reporter to use. See https://playwright.dev/docs/test-reporters */
 //  reporter: 'html',
 
  //==>Experiment  @Ranjith

  reporter: [
    // Default HTML reporter
    ['html', { open: 'never' }],

    // Custom HTML reporter with timestamp
    ['html', {
      outputFolder: path.join('Custom-playwright-report', `report-${getReadableTimestamp()}`),
      open: 'never', // Don’t automatically open the report
    }],

    // Allure reporter - absolute folder, so results land here whichever folder the command is run from
    ['allure-playwright', { resultsDir: path.join(__dirname, 'allure-results') }],

    // Console summary table (pass / re-run / known / fail / time per suite + total time) and an Allure
    // report generated automatically for every run (allure-reports/report-<date_time> + allure-report = latest).
    [path.join(__dirname, 'reporters', 'hfn-summary-reporter.js')],
  ],

   // This has been edited by RanjithKumar
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  // reporter: [
  //   ['html', {
  //     outputFolder: path.join('Custom-playwright-report', `report-${getReadableTimestamp()}`), 
  //     open: 'never', // Don’t automatically open the report
  //   }]
  // ],

  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    // baseURL: 'http://127.0.0.1:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Optional slow motion for watching flows: set HFN_SLOWMO=400 (used by scripts/run-hfn-suites.js --slowmo). */
    launchOptions: { slowMo: Number(process.env.HFN_SLOWMO || 0) },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://127.0.0.1:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
