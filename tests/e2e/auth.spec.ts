import { expect, test, type Page } from '@playwright/test';

const accountId = '93c1d06b-278d-4b2a-ad2e-c043a4fb7926';
const employer = { id: accountId, role: 'employer', full_name: 'Example Employer', verification_status: 'not verified' };
const worker = { ...employer, role: 'worker', full_name: 'Example Worker' };

async function mockSupabase(page: Page, options: { account?: typeof employer | null; jobsUnavailable?: boolean } = {}) {
  const account = options.account === undefined ? employer : options.account;
  const requests = {
    signup: null as Record<string, unknown> | null,
    login: null as Record<string, unknown> | null,
    employerEdit: null as Record<string, unknown> | null,
    recoveryUrl: null as string | null,
    passwordUpdate: null as Record<string, unknown> | null,
  };
  const session = {
    access_token: 'test-access-token', refresh_token: 'test-refresh-token', expires_in: 3600, token_type: 'bearer',
    user: { id: accountId, aud: 'authenticated', role: 'authenticated', email: 'account@example.com', user_metadata: {}, app_metadata: {} },
  };
  await page.route('https://workora-auth.test/**', async route => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,OPTIONS',
      'access-control-allow-headers': '*',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (pathname === '/auth/v1/signup') {
      requests.signup = request.postDataJSON();
      return route.fulfill({ headers, json: session });
    }
    if (pathname === '/auth/v1/token') {
      requests.login = request.postDataJSON();
      return route.fulfill({ headers, json: session });
    }
    if (pathname === '/auth/v1/recover') {
      requests.recoveryUrl = searchParams.get('redirect_to');
      return route.fulfill({ headers, json: {} });
    }
    if (pathname === '/auth/v1/user') {
      if (request.method() === 'PUT') requests.passwordUpdate = request.postDataJSON();
      return route.fulfill({ headers, json: session.user });
    }
    if (pathname === '/rest/v1/public_jobs' && options.jobsUnavailable) {
      return route.fulfill({ status: 503, headers, json: { message: 'Listing service unavailable' } });
    }
    if (pathname === '/rest/v1/profiles') return route.fulfill({ headers, json: account ? [account] : [] });
    if (pathname === '/rest/v1/employer_profiles') {
      const profile = { user_id: accountId, business_name: 'Example Workshop' };
      if (request.method() === 'PATCH') requests.employerEdit = request.postDataJSON();
      return route.fulfill({ headers, json: [profile] });
    }
    return route.fulfill({ headers, json: [] });
  });
  return requests;
}

test('registration starts with an account choice and saves the worker role', async ({ page }) => {
  const requests = await mockSupabase(page, { account: worker });
  await page.goto('/#/register');
  await expect(page.getByRole('radio', { name: /^Employer/ })).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveCount(0);
  await page.getByRole('radio', { name: /^Worker/ }).check();
  await page.getByLabel('Full name').fill('Example Worker');
  await page.getByLabel('Email').fill('account@example.com');
  await page.getByLabel('Password', { exact: true }).fill('signup-password');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/#\/worker\/dashboard$/);
  await expect(page.locator('.dash-content')).toBeVisible();
  expect(requests.signup?.data).toEqual({ role: 'worker', full_name: 'Example Worker' });
});

test('sign-in opens the database role even if listings are unavailable', async ({ page }) => {
  const requests = await mockSupabase(page, { jobsUnavailable: true });
  await page.goto('/#/login');
  await expect(page.getByRole('radio', { name: /^Employer/ })).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveCount(0);
  await page.getByRole('radio', { name: /^Worker/ }).check();
  await page.getByLabel('Email').fill('account@example.com');
  await page.getByLabel('Password', { exact: true }).fill('old123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page).toHaveURL(/#\/employer\/dashboard$/);
  await expect(page.locator('.dash-content')).toBeVisible();
  await expect(page.getByText('Listing service unavailable')).toBeVisible();
  expect(requests.login?.password).toBe('old123');
});

test('missing profiles leave the user on sign-in with a clear error', async ({ page }) => {
  await mockSupabase(page, { account: null });
  await page.goto('/#/login?role=employer');
  await expect(page.getByRole('radio', { name: /^Employer/ })).toBeChecked();
  await page.getByLabel('Email').fill('account@example.com');
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page.getByRole('alert')).toContainText('your Workora profile is missing');
  await expect(page).toHaveURL(/#\/login\?role=employer$/);
});

test('employer signup links and profile edits use the employer account', async ({ page }) => {
  const requests = await mockSupabase(page);
  await page.goto('/#/employers');
  await page.getByRole('link', { name: /Create employer account/ }).click();
  await expect(page.getByRole('radio', { name: /^Employer/ })).toBeChecked();
  await page.getByLabel('Full name').fill('Example Employer');
  await page.getByLabel('Email').fill('account@example.com');
  await page.getByLabel('Password', { exact: true }).fill('signup-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/#\/employer\/dashboard$/);
  expect(requests.signup?.data).toEqual({ role: 'employer', full_name: 'Example Employer' });

  await page.getByRole('link', { name: 'Business profile' }).click();
  await page.getByLabel('Business name').fill('Updated Workshop');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Profile saved' })).toBeVisible();
  expect(requests.employerEdit).toEqual({ business_name: 'Updated Workshop', description: '' });
});

test('dark mode applies to sign-in and persists across a reload', async ({ page }) => {
  await mockSupabase(page);
  await page.goto('/#/login?role=worker');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByLabel('Email')).toHaveCSS('background-color', 'rgb(19, 32, 23)');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('password recovery returns to the current site and saves a new password', async ({ page }) => {
  const requests = await mockSupabase(page, { account: worker });
  await page.goto('/#/login?role=worker');
  page.once('dialog', dialog => dialog.accept('account@example.com'));
  await page.getByRole('button', { name: 'Request password reset' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Check your inbox' })).toBeVisible();
  expect(requests.recoveryUrl).toBe(new URL('/?flow=recovery', page.url()).href);

  const recoveryHash = new URLSearchParams({
    access_token: 'test-access-token', refresh_token: 'test-refresh-token',
    expires_in: '3600', token_type: 'bearer', type: 'recovery',
  });
  await page.goto(requests.recoveryUrl + '#' + recoveryHash.toString());
  await page.getByLabel('New password', { exact: true }).fill('new-example-password');
  await page.getByLabel('Confirm new password').fill('new-example-password');
  await page.getByRole('button', { name: 'Save new password' }).click();

  await expect(page.getByRole('heading', { name: 'Password updated' })).toBeVisible();
  expect(requests.passwordUpdate?.password).toBe('new-example-password');
  await page.getByRole('button', { name: 'Continue to Workora' }).click();
  await expect(page).toHaveURL(/\/#\/worker\/dashboard$/);
});
