import { expect, test } from '@playwright/test';

test('export JSON disponible dans les réglages', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /charger un exemple/i }).click();
  await page.getByRole('button', { name: /réglages/i }).click();
  await expect(page.getByRole('button', { name: /exporter json/i })).toBeVisible();
});
