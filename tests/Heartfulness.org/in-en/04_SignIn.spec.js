// HFN in-en | Sign In (Keycloak at hfnauth.heartfulness.org): e-mail, phone, social options, validations
// ONE suite for this screen: every scenario below runs as a step of a single flow (helpers/flow.js).
const { expect } = require('@playwright/test');
const H = require('./helpers/hfn');
const test = require('./helpers/flow').createFlow('HFN in-en | 04 Sign In - email, phone, social, validations');

// Login submission re-uses performLogin() from the existing tests/Heartfulness.org/Sign_in.spec.js
// (now H.submitKeycloakLogin / H.performLogin). Valid-login tests need HFN_EMAIL / HFN_PASSWORD in .env.

test.use({ storageState: { cookies: [], origins: [] } });

async function openEmailSignIn(page) {
    await H.openPage(page);
    const option = await H.signInOption(page, 'Signin with Email', { alreadyOn: '#username' });
    if (option !== 'already-open') await option.click();
    await expect(page).toHaveURL(/hfnauth\.heartfulness\.org\/realms\/heartfulness/, { timeout: 30000 });
    await expect(page.locator('#username')).toBeVisible();
}

async function openPhoneSignIn(page) {
    await H.openPage(page);
    // The auth site remembers the last method - the phone form may already be open.
    const option = await H.signInOption(page, 'Signin with Phone', { alreadyOn: 'input[type="tel"]' });
    if (option !== 'already-open') await option.click();
    await expect(page).toHaveURL(/hfnauth\.heartfulness\.org/, { timeout: 30000 });
}

// Auth page labels (hfnauth.heartfulness.org). Re-worded on 02/03-Dec-2026 ("Signin with Google" -> "Sign in with Google",
// "Sign Up" -> "Sign up", "Email ID *" -> "Email ID", "Forgot Password?" -> "Forgot password?") - accept both spellings,
// so a wording change alone does not fail the run; a control that is really gone still does.
const LABEL = {
    email: /^\s*Email ID\s*\*?\s*$/i,
    forgot: /^\s*Forgot password\?\s*$/i,
    google: /^\s*Sign ?in with Google\s*$/i,
    apple: /^\s*Sign ?in with Apple\s*$/i,
    phone: /^\s*Sign ?in with Phone( number)?\s*$/i,
    signUp: /^\s*Sign ?up\s*$/i,
};
const control = (page, re) => page.getByText(re).filter({ visible: true }).first();

const loginError = (page) => page.locator('#input-error, .kc-feedback-text, [id*="error"], .alert-error').filter({ visible: true }).first();

test.describe('Sign In - e-mail', () => {
    test('HFN-AUTH-001 | "Signin with Email" opens the Heartfulness auth page with redirect back to in-en', async ({ page }) => {
        await openEmailSignIn(page);
        expect(decodeURIComponent(page.url())).toContain('redirect_uri=https://heartfulness.org/in-en/');
    });

    test('HFN-AUTH-002 | E-mail sign-in page shows all controls', async ({ page }) => {
        await openEmailSignIn(page);
        await expect(control(page, LABEL.email), 'Email ID label').toBeVisible();
        await expect(page.locator('#username')).toBeVisible();
        await expect(page.locator('#password')).toBeVisible();
        await expect(page.getByRole('link', { name: LABEL.forgot })).toBeVisible();
        for (const k of ['google', 'phone', 'apple', 'signUp']) {
            await expect(control(page, LABEL[k]), `"${k}" option`).toBeVisible();
        }
    });

    test('HFN-AUTH-003 | Password is masked and "Show password" reveals it', async ({ page }) => {
        await openEmailSignIn(page);
        await page.locator('#password').fill('Secret@123');
        await expect(page.locator('#password')).toHaveAttribute('type', 'password');
        const toggle = page.locator('[data-password-toggle]');
        await expect(toggle, 'Show-password (eye) toggle should be visible').toBeVisible();
        await toggle.dispatchEvent('click');
        await expect(page.locator('#password')).toHaveAttribute('type', 'text');
    });

    test('HFN-AUTH-004 | Empty e-mail and password cannot sign in', async ({ page }) => {
        await openEmailSignIn(page);
        await page.locator('#kc-login, button[type=submit], input[type=submit]').first().click();
        await expect(page).toHaveURL(/hfnauth\.heartfulness\.org/);
        await expect(page).not.toHaveURL(/heartfulness\.org\/in-en\/?$/);
    });

    test('HFN-AUTH-005 | Unregistered e-mail shows an error and stays on auth page', async ({ page }) => {
        await openEmailSignIn(page);
        await H.submitKeycloakLogin(page, 'no.such.user.hfn.qa@example.com', 'WrongPass@123');
        await expect(page).toHaveURL(/hfnauth\.heartfulness\.org/);
        await expect(loginError(page)).toContainText(/invalid|incorrect|not found|does not exist|does not match/i);
    });

    test('HFN-AUTH-006 | Wrong password for a registered user shows an error', async ({ page }) => {
        test.skip(!H.CREDENTIALS.email, 'HFN_EMAIL not set in .env');
        await openEmailSignIn(page);
        await H.submitKeycloakLogin(page, H.CREDENTIALS.email, 'Definitely-Wrong-123');
        await expect(loginError(page)).toContainText(/invalid|incorrect|does not match/i);
    });

    test('HFN-AUTH-007 | Malformed e-mail is not accepted', async ({ page }) => {
        await openEmailSignIn(page);
        await H.submitKeycloakLogin(page, 'abc@', 'Whatever@123');
        await expect(page).toHaveURL(/hfnauth\.heartfulness\.org/);
    });

    test('HFN-AUTH-008 | Valid credentials sign in and return to in-en (Sign In replaced by profile)', async ({ page }) => {
        test.skip(!H.CREDENTIALS.email || !H.CREDENTIALS.password, 'HFN_EMAIL / HFN_PASSWORD not set in .env');
        await openEmailSignIn(page);
        await H.submitKeycloakLogin(page, H.CREDENTIALS.email, H.CREDENTIALS.password);
        await expect(page).toHaveURL(/heartfulness\.org\/in-en/, { timeout: 45000 });
        await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toHaveCount(0, { timeout: 20000 });
    });

    test('HFN-AUTH-009 | "Forgot Password?" opens the reset-password page', async ({ page }) => {
        await openEmailSignIn(page);
        await page.getByRole('link', { name: LABEL.forgot }).click();
        await expect(page).toHaveURL(/hfnauth\.heartfulness\.org.*(reset|forgot)/i);
        await expect(page.locator('input[name="username"], #username, input[type="email"]').first()).toBeVisible();
    });

    test('HFN-AUTH-010 | "Sign Up" opens the registration page', async ({ page }) => {
        await openEmailSignIn(page);
        await control(page, LABEL.signUp).click();
        await expect(page).toHaveURL(/hfnauth\.heartfulness\.org.*(registration|register|signup)/i);
    });

    test('HFN-AUTH-011 | "Signin with Google" redirects to accounts.google.com', async ({ page }) => {
        await openEmailSignIn(page);
        await control(page, LABEL.google).click();
        await expect(page).toHaveURL(/accounts\.google\.com/, { timeout: 30000 });
    });

    test('HFN-AUTH-012 | "Signin with Apple" redirects to appleid.apple.com', async ({ page }) => {
        await openEmailSignIn(page);
        await control(page, LABEL.apple).click();
        await expect(page).toHaveURL(/appleid\.apple\.com/, { timeout: 30000 });
    });
});

test.describe('Sign In - phone', () => {
    test('HFN-AUTH-013 | "Signin with Phone" shows phone number, country code and OTP fields', async ({ page }) => {
        await openPhoneSignIn(page);
        await expect(page.getByText('Phone number').first()).toBeVisible();
        await expect(page.getByText(/India \+91|\+91/).first()).toBeVisible();
        await expect(page.locator('input[type="tel"]').first()).toBeVisible();
        // Since 03-Dec-2026 the OTP is requested first ("Send OTP", sent via WhatsApp / SMS); older layout showed a
        // "Verification code" field straight away - either one is the OTP step.
        await expect(page.getByRole('button', { name: /Send OTP/i }).or(page.getByText('Verification code')).filter({ visible: true }).first()).toBeVisible();
    });

    test('HFN-AUTH-014 | Switching from phone back to e-mail sign-in works', async ({ page }) => {
        await openPhoneSignIn(page);
        const toEmail = await H.signInOption(page, 'Signin with Email', { alreadyOn: '#username' });
        if (toEmail !== 'already-open') await toEmail.click();
        await expect(page.locator('#username')).toBeVisible();
    });

    test('HFN-AUTH-015 | Phone field rejects letters [DEF-013]', async ({ page }) => {
        H.knownDefect(test, 'DEF-013', 'Phone sign-in field accepts alphabetic characters (e.g. "abc12")');
        await openPhoneSignIn(page);
        const phone = page.locator('input[type="tel"], input[name*="phone" i]').first();
        await phone.fill('');
        await phone.pressSequentially('abc12');
        await expect(phone).not.toHaveValue(/[a-z]/i);
    });
});

// Register this screen suite: its sections run as parallel parts (see helpers/flow.js register()).
const base = require('@playwright/test');
test.register((title, body) => base.test(title, body));
