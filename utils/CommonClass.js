const path = require('path');
const fs = require('fs');
const { test } = require('@playwright/test');
 
// Base directory where all screenshots will be stored
// Uses process.cwd() so it works on any machine/user (Windows, Mac, Linux)
const baseDir = path.join(process.cwd(), 'Screenshots');
 
// Store the screenshot metadata (optional, can be used for debugging/logging)
let screenshotEntries = [];
 
// Function to format the current date and time
// Uses only safe characters: letters, digits, hyphens, underscores (no spaces, commas, colons)
const getFormattedDateTime = () => {
    const now = new Date();
 
    const pad = (n) => String(n).padStart(2, '0');
 
    const year = now.getFullYear();
    const month = pad(now.getMonth() + 1);
    const day = pad(now.getDate());
 
    const hours = pad(now.getHours());
    const minutes = pad(now.getMinutes());
    const seconds = pad(now.getSeconds());
 
    // Example: 2026-08-24_11-41-16 (safe on Windows, Mac, Linux)
    return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
};
 
// Create a new folder for each test session, named with the current date and time
const createSessionFolder = () => {
    const folderName = getFormattedDateTime();
    const sessionDir = path.join(baseDir, folderName);
 
    fs.mkdirSync(sessionDir, { recursive: true });
 
    return sessionDir;
};
 
// Create a session folder for this test run
const sessionDir = createSessionFolder();
 
async function takeScreenshot(page, actionName) {
    if (!actionName) {
        throw new Error('Action name is required to save the screenshot.');
    }
 
    // Guard against closed page (prevents cascading errors)
    if (page.isClosed()) {
        console.warn('Page was already closed — no screenshot taken.');
        return;
    }
 
    // Sanitize action name so it's safe for filenames on all OSes
    const safeActionName = actionName.replace(/[^a-zA-Z0-9_-]/g, '_');
 
    // Construct the full file path for the screenshot
    const timestamp = Date.now();
    const screenshotFileName = `${safeActionName}_${timestamp}.png`;
    const screenshotPath = path.join(sessionDir, screenshotFileName);
 
    try {
        // Take a screenshot with a bounded timeout so it doesn't hang
        await page.screenshot({ path: screenshotPath, timeout: 5000 });
 
        // Optional: metadata entry
        const createdAt = new Date(timestamp).toLocaleString();
        screenshotEntries.push({
            actionName: actionName,
            screenshotPath: screenshotPath,
            createdAt: createdAt,
        });
 
        console.log(`Screenshot saved at: ${path.resolve(screenshotPath)}`);
 
        // Add screenshot to Allure report (via Playwright's own attachment mechanism,
        // which the allure-playwright reporter picks up automatically)
        await test.info().attach(`${actionName} screenshot`, {
            path: screenshotPath,
            contentType: 'image/png',
        });
    } catch (err) {
        console.warn(`Screenshot failed for "${actionName}":`, err.message);
    }
}
 
// Best-effort dismissal of overlays (cookie consent banner, chat widget bubble)
// that can intercept clicks on the Heartfulness site. Never throws — each step
// is short-timeout and swallowed so a missing overlay never blocks the test.
async function dismissOverlays(page) {
    try {
        await page.getByRole('link', { name: 'Accept' }).first().click({ timeout: 3000 });
    } catch (e) {
        // Cookie banner not present — nothing to dismiss.
    }

    try {
        const chatCloseButtons = page.frameLocator('iframe').getByRole('button', { name: 'Close' });
        await chatCloseButtons.first().click({ timeout: 3000 });
    } catch (e) {
        // Chat widget bubble not present or already closed.
    }
}

module.exports = { takeScreenshot, dismissOverlays };