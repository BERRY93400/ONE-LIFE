import { expect, test } from '@playwright/test';

test('les données locales survivent au rechargement', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /charger un exemple/i }).click();
  await expect(page.getByText(/marcher 10 minutes/i)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/marcher 10 minutes/i)).toBeVisible();
});
