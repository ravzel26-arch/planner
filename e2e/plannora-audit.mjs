import { chromium } from 'playwright';

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const UNIQUE_SUFFIX = String(Date.now()).slice(-6);
const TEST_PHONE = `9876${UNIQUE_SUFFIX}`;
const TEST_PASSWORD = 'TestUser@123';
const TEST_NAME = `E2E Audit ${UNIQUE_SUFFIX}`;
const TEST_UPI = `audit.${UNIQUE_SUFFIX}@okaxis`;

const results = [];
const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];

function record(area, name, status, detail = '') {
  results.push({ area, name, status, detail });
  const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
  console.log(`${icon} [${status}] ${area} — ${name}${detail ? `: ${detail}` : ''}`);
}

async function checkNoOverflow(page, label) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (scrollWidth <= clientWidth + 1) {
    record('Layout', `${label} no horizontal overflow`, 'PASS', `${scrollWidth}/${clientWidth}px`);
  } else {
    record('Layout', `${label} no horizontal overflow`, 'FAIL', `scrollWidth=${scrollWidth} > clientWidth=${clientWidth}`);
  }
}

async function run() {
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. Check root route `/` behavior
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const landingUrl = page.url();
    if (landingUrl.includes('/login')) {
      record(
        'Landing Page',
        'Public Landing Page (/)',
        'FAIL',
        'Root "/" redirects to "/login" — no dedicated public landing page component exists yet.'
      );
    } else {
      record('Landing Page', 'Public Landing Page (/)', 'PASS', `Loaded ${landingUrl}`);
    }

    // 2. Login page Desktop & Mobile overflow + theme check
    await page.waitForSelector('#login-phone', { timeout: 10000 });
    await checkNoOverflow(page, 'Login Desktop (1280x800)');

    const themeColors = await page.evaluate(() => {
      const read = (t) => {
        document.documentElement.setAttribute('data-theme', t);
        const s = getComputedStyle(document.documentElement);
        return {
          bg: s.getPropertyValue('--bg').trim(),
          accent: s.getPropertyValue('--accent').trim(),
          text: s.getPropertyValue('--text').trim(),
        };
      };
      const out = { universal: read('universal'), bold: read('bold'), bloom: read('bloom') };
      document.documentElement.setAttribute('data-theme', 'universal');
      return out;
    });
    const noGreen =
      themeColors.universal.accent.toLowerCase() === '#5b5bd6' &&
      themeColors.bold.accent.toLowerCase() === '#f97316' &&
      themeColors.bloom.accent.toLowerCase() === '#c85a7c';
    record(
      'Themes',
      'universal / bold / bloom CSS tokens (no green)',
      noGreen ? 'PASS' : 'FAIL',
      JSON.stringify(themeColors)
    );

    await page.setViewportSize({ width: 390, height: 844 });
    await checkNoOverflow(page, 'Login Mobile (390x844)');
    await page.setViewportSize({ width: 1280, height: 800 });

    // 3. Forgot password flow
    await page.goto(`${BASE_URL}/forgot-password`, { waitUntil: 'networkidle' });
    await page.fill('#reset-phone', TEST_PHONE);
    await page.click('button[type="submit"]');
    try {
      await page.waitForSelector('text=If an account matches this phone number', { timeout: 10000 });
      record('Auth', 'Forgot password request submission', 'PASS', `Submitted for +91${TEST_PHONE}`);
    } catch {
      const bodyText = await page.textContent('body');
      record('Auth', 'Forgot password request submission', 'FAIL', `Unexpected page state: ${(bodyText || '').slice(0, 180)}`);
    }

    // 4. Register fresh user -> redirect to /payment
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await page.fill('#reg-name', TEST_NAME);
    await page.fill('#reg-phone', TEST_PHONE);
    await page.fill('#reg-password', TEST_PASSWORD);
    await page.fill('#reg-confirm-password', TEST_PASSWORD);
    await page.click('button[type="submit"]');

    let registered = false;
    try {
      await page.waitForURL('**/payment', { timeout: 15000 });
      registered = true;
      record('Auth', 'Register new user -> redirect /payment', 'PASS', `Phone +91${TEST_PHONE}`);
    } catch {
      const alertText = await page.locator('[role="alert"]').textContent().catch(() => '');
      record('Auth', 'Register new user -> redirect /payment', 'FAIL', `URL=${page.url()} Alert=${alertText || 'none'}`);
    }

    if (registered) {
      // 5. Payment page checks
      await page.waitForSelector('img[alt*="UPI QR code"]', { timeout: 10000 });
      const qrSrc = await page.getAttribute('img[alt*="UPI QR code"]', 'src');
      record(
        'Payment',
        'Dynamic UPI QR code renders',
        qrSrc && qrSrc.startsWith('data:image/png;base64,') ? 'PASS' : 'FAIL',
        qrSrc ? `dataUrl length=${qrSrc.length}` : 'missing src'
      );

      const pageText = await page.textContent('body');
      const hasUpi = (pageText || '').includes('nasheehasathik09@okaxis');
      const hasPrice = (pageText || '').includes('150');
      const hasOrderCode = /PLN-\d{8}-[A-Z0-9]{4}/.test(pageText || '');
      record(
        'Payment',
        'UPI ID, ₹150 amount, and order code visible',
        hasUpi && hasPrice && hasOrderCode ? 'PASS' : 'FAIL',
        `upi=${hasUpi}, price=${hasPrice}, orderCode=${hasOrderCode}`
      );

      await page.setViewportSize({ width: 390, height: 844 });
      await checkNoOverflow(page, 'Payment Mobile (390x844)');
      await page.setViewportSize({ width: 1280, height: 800 });

      // 6. Unpaid user guard on /planner & /admin
      await page.goto(`${BASE_URL}/planner`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      record(
        'Guards',
        'Unpaid user blocked from /planner',
        page.url().includes('/payment') ? 'PASS' : 'FAIL',
        `Redirected to ${page.url()}`
      );

      await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      record(
        'Guards',
        'Non-admin blocked from /admin',
        page.url().includes('/payment') ? 'PASS' : 'FAIL',
        `Redirected to ${page.url()}`
      );

      // 7. Submit manual UPI payment -> pending verification state
      await page.fill('#payer-upi-id', TEST_UPI);
      await page.click('button[type="submit"]');
      try {
        await page.waitForSelector('text=Payment Under Verification', { timeout: 12000 });
        record('Payment', 'Submit manual UPI payment -> pending state', 'PASS', `payerUpiId=${TEST_UPI}`);
      } catch {
        const alertText = await page.locator('[role="alert"]').textContent().catch(() => '');
        record('Payment', 'Submit manual UPI payment -> pending state', 'FAIL', `Alert=${alertText || 'none'}`);
      }
    }

    // 8. Admin & Paid Planner E2E check
    const adminPhone = process.env.E2E_ADMIN_PHONE;
    const adminPassword = process.env.E2E_ADMIN_PASSWORD;
    if (!adminPhone || !adminPassword) {
      record(
        'Admin',
        'Admin dashboard & payment approval',
        'BLOCKED',
        'No E2E_ADMIN_PHONE/E2E_ADMIN_PASSWORD or SUPABASE_SERVICE_ROLE_KEY in backend/.env'
      );
      record(
        'Planner',
        'Authenticated notebook & 7-module CRUD E2E',
        'BLOCKED',
        'Requires approved purchase via Admin or SUPABASE_SERVICE_ROLE_KEY'
      );
    }

    // 9. Console / Page / Network errors
    record(
      'Health',
      'Zero uncaught page errors',
      pageErrors.length === 0 ? 'PASS' : 'FAIL',
      pageErrors.length ? pageErrors.join(' | ') : '0 errors'
    );
    record(
      'Health',
      'Zero console errors',
      consoleErrors.length === 0 ? 'PASS' : 'FAIL',
      consoleErrors.length ? consoleErrors.slice(0, 5).join(' | ') : '0 errors'
    );
    record(
      'Health',
      'Zero failed HTTP requests (4xx/5xx)',
      failedRequests.length === 0 ? 'PASS' : 'FAIL',
      failedRequests.length ? failedRequests.slice(0, 5).join(' | ') : '0 failed'
    );

    await context.close();
  } finally {
    await browser.close();
  }

  console.log('\n--- SUMMARY ---');
  const counts = results.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    },
    {}
  );
  console.log(JSON.stringify(counts, null, 2));
}

run().catch((err) => {
  console.error('E2E runner fatal error:', err);
  process.exit(1);
});
