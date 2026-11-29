import { expect, test } from '@playwright/test';

for (const role of ['worker', 'employer']) {
  test(`${role} can view account verification status without submitting documents`, async ({ page }) => {
    await page.goto('/#/login');
    await page.getByRole('button', { name: `Enter ${role} demo` }).click();
    await page.getByRole('link', { name: 'Verification', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Account verification' })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Not verified' })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Submit verification request' })).toHaveCount(0);
  });
}

test('the admin account list displays verification status without approval actions', async ({ page }) => {
  await page.goto('/#/login');
  await page.getByRole('button', { name: 'Enter admin demo' }).click();
  await page.getByRole('link', { name: 'Users', exact: true }).click();

  const account = page.locator('.record').filter({ hasText: 'Arjun Kumar' });
  await expect(account).toContainText('Not verified');
  await expect(account).toContainText('demo-worker');
  await expect(page.getByRole('button', { name: /Approve|Reject|Review document/ })).toHaveCount(0);
});
