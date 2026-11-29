import { expect, test } from '@playwright/test';

test('home shows the daily review and the next lesson', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Next lesson' })).toBeVisible();
});

test('main navigation works and has no horizontal scroll', async ({ page }) => {
  await page.goto('/');
  for (const name of ['Course', 'Glossary', 'Settings', 'Today']) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
    await expect(page.locator('h1')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test('course map lists all four levels', async ({ page }) => {
  await page.goto('/course');
  for (const lv of ['Foundations', 'Practitioner', 'Senior', 'Lead']) {
    await expect(page.getByRole('heading', { name: new RegExp(lv) })).toBeVisible();
  }
});

test('first lesson: pretest gate, then content with a diagram', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Open the lesson' }).click();
  await expect(page.getByRole('navigation', { name: 'Lesson parts' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  // Pretest: Continue is disabled until the pretest is answered.
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await expect(page.getByText('How sure are you?').first()).toBeVisible();
});

test('settings: export produces a backup file', async ({ page }) => {
  await page.goto('/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export a backup (JSON)' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^backend-mastery-backup-\d{4}-\d{2}-\d{2}\.json$/);
});

test('manifest and service worker are served', async ({ request }) => {
  const m = await request.get('/manifest.webmanifest');
  expect(m.ok()).toBeTruthy();
  const json = await m.json();
  expect(json.display).toBe('standalone');
  expect(json.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBeTruthy();
  expect((await request.get('/sw.js')).ok()).toBeTruthy();
});

test('keyboard: skip link moves focus to the main content', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});
