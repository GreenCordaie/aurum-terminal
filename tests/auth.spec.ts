import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
    test('should login successfully as admin', async ({ page }) => {
        await page.goto('/');

        // Fill login form (Desktop version has placeholders in uppercase)
        await page.fill('input[placeholder="ENTER USERNAME"]', 'admin');
        await page.fill('input[placeholder="••••••••••••"]', 'Admin@2025!');

        // Click login
        await page.click('button:has-text("SIGN IN")');

        // Should be on dashboard
        await expect(page).toHaveURL(/.*\/desktop/);
        await expect(page.locator('h1')).toContainText('TERMINAL');
    });

    test('should persist session after reload', async ({ page }) => {
        await page.goto('/');
        await page.fill('input[placeholder="ENTER USERNAME"]', 'admin');
        await page.fill('input[placeholder="••••••••••••"]', 'Admin@2025!');
        await page.click('button:has-text("SIGN IN")');

        await expect(page).toHaveURL(/.*\/desktop/);

        await page.reload();
        await expect(page).toHaveURL(/.*\/desktop/);
    });

    test('should logout successfully', async ({ page }) => {
        await page.goto('/');
        await page.fill('input[placeholder="ENTER USERNAME"]', 'admin');
        await page.fill('input[placeholder="••••••••••••"]', 'Admin@2025!');
        await page.click('button:has-text("SIGN IN")');

        // Click logout (look for Deconnexion or the last button in aside)
        const logoutBtn = page.locator('button:has-text("DECONNEXION"), button:has-text("Déconnexion"), button:has-text("Se déconnecter")');
        if (await logoutBtn.count() > 0) {
            await logoutBtn.first().click();
        } else {
            // Try sidebar bottom or profile menu
            await page.click('aside >> button:last-child');
        }

        await expect(page).toHaveURL(/.*\/login|^\/$/);
    });
});
