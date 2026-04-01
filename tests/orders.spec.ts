import { test, expect } from '@playwright/test';

test.describe('Order Management', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        // Use Desktop selectors
        await page.fill('input[placeholder="ENTER USERNAME"]', 'admin');
        await page.fill('input[placeholder="••••••••••••"]', 'Admin@2025!');
        await page.click('button:has-text("SIGN IN")');
        await expect(page).toHaveURL(/.*\/desktop/);
    });

    test('should create a Vente order and show QR code', async ({ page }) => {
        // Click Nouveau Order
        await page.click('button:has-text("Nouveau"), button:has-text("NEW ORDER")');
        await expect(page).toHaveURL(/.*\/nouveau/);

        // Select Vente
        await page.click('text=Vente, text=SELL');

        // Select Wallet (e.g., Binance)
        await page.click('text=Binance');

        // Fill Client Info
        await page.fill('input[placeholder="NOM COMPLET"], input[placeholder="FULL NAME"]', 'E2E TEST CLIENT');
        await page.fill('input[placeholder="05 50 00 00 00"]', '0123456789');

        // Fill Amount
        await page.fill('input[placeholder="0.00"]', '100');

        // Deploy Order
        await page.click('button:has-text("DÉPLOYER"), button:has-text("DEPLOY"), button:has-text("CONFIRMER")');

        // Should be on suivi page
        await expect(page).toHaveURL(/.*\/suivi/);
        await expect(page.locator('text=EN ATTENTE, text=PENDING').first()).toBeVisible();

        // Verify QR code or address presence
        await expect(page.locator('canvas').or(page.locator('img[alt*="QR"]'))).toBeVisible();
    });

    test('should create an Achat order and show user account info', async ({ page }) => {
        await page.click('button:has-text("Nouveau"), button:has-text("NEW ORDER")');
        await page.click('text=Achat, text=BUY');
        await page.click('text=Binance');

        // Fill Amount
        await page.fill('input[name="amount"], input[placeholder="0.00"]', '50');

        // Select internal account if visible
        const select = page.locator('select');
        if (await select.count() > 0) {
            await select.first().selectOption({ index: 0 });
        }

        await page.click('button:has-text("CONFIRMER"), button:has-text("DEPLOY")');

        await expect(page).toHaveURL(/.*\/suivi/);
        await expect(page.locator('text=EN ATTENTE, text=PENDING').first()).toBeVisible();
    });
});
