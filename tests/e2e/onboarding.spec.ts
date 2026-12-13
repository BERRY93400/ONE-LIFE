import { expect, test } from '@playwright/test';

test('démarrage guidé puis action du jour', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(/prénom ou nom affiché/i).fill('Broklin');
  await page.getByLabel(/objectif pour 30 jours/i).fill('Avancer simplement');
  await page.getByRole('button', { name: /commencer/i }).click();
  await expect(page.getByText(/aucune action choisie/i)).toBeVisible();
  await page.getByRole('button', { name: /choisir une action/i }).click();
  await page.getByLabel(/titre/i).fill('Marcher 10 minutes');
  await page.getByRole('button', { name: /ajouter/i }).click();
  await page.getByRole('button', { name: /aujourd’hui/i }).click();
  await expect(page.getByText('Marcher 10 minutes')).toBeVisible();
});
