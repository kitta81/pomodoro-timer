import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
});

test('初期表示は集中25:00', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'ポモドーロタイマー' })).toBeVisible();
  await expect(page.getByLabel('残り時間')).toHaveText('25:00');
  await expect(page.getByRole('button', { name: 'スタート', exact: true })).toBeVisible();
});

test('スタートすると時間が減り、一時停止すると止まる', async ({ page }) => {
  await page.getByRole('button', { name: 'スタート', exact: true }).click();
  await expect(page.getByLabel('残り時間')).toHaveText('24:58', { timeout: 5000 });
  await page.getByRole('button', { name: '一時停止', exact: true }).click();
  await page.waitForTimeout(2000);
  await expect(page.getByLabel('残り時間')).toHaveText('24:58');
});

test('スキップすると休憩に移る', async ({ page }) => {
  await page.getByRole('button', { name: 'スキップ', exact: true }).click();
  await expect(page.getByText('休憩', { exact: true })).toBeVisible();
  await expect(page.getByLabel('残り時間')).toHaveText('05:00');
});

test('集中時間を変えると残り時間が変わる', async ({ page }) => {
  await page.getByRole('combobox', { name: '集中時間' }).click();
  await page.getByRole('option', { name: '15分', exact: true }).click();
  await expect(page.getByLabel('残り時間')).toHaveText('15:00');
});
