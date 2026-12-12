import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
});

test('初期表示はフォーカス25:00', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'ポモドーロタイマー' })).toBeVisible();
  await expect(page.getByLabel('残り時間')).toHaveText('25:00');
  await expect(page.getByRole('button', { name: 'スタート', exact: true })).toBeVisible();
});

test('スタートすると時間が減り、ポーズすると止まる', async ({ page }) => {
  await page.getByRole('button', { name: 'スタート', exact: true }).click();
  await expect(page.getByLabel('残り時間')).toHaveText('24:58', { timeout: 5000 });
  await page.getByRole('button', { name: 'ポーズ', exact: true }).click();
  await page.waitForTimeout(2000);
  await expect(page.getByLabel('残り時間')).toHaveText('24:58');
});

test('スキップするとブレイクに移る', async ({ page }) => {
  await page.getByRole('button', { name: 'スキップ', exact: true }).click();
  // 「ブレイク」は設定ラベルにもあるため、フェーズ表示の段落に絞る
  await expect(page.getByRole('paragraph').filter({ hasText: /^ブレイク$/ })).toBeVisible();
  await expect(page.getByLabel('残り時間')).toHaveText('05:00');
});

test('フォーカス時間を変えると残り時間が変わる', async ({ page }) => {
  await page.getByRole('combobox', { name: 'フォーカス' }).click();
  await page.getByRole('option', { name: '15 min', exact: true }).click();
  await expect(page.getByLabel('残り時間')).toHaveText('15:00');
});

test('セッション履歴のグラフが表示される', async ({ page }) => {
  const chart = page.getByRole('img', { name: 'セッション' });
  await expect(chart).toBeVisible();
  await expect(chart.getByRole('meter').first()).toBeVisible();
});
