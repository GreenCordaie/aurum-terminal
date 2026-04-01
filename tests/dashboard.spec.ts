import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Use Desktop selectors
    await page.fill('input[placeholder="ENTER USERNAME"]', 'admin');
    await page.fill('input[placeholder="••••••••••••"]', 'Admin@2025!');
    await page.click('button:has-text("SIGN IN")');
    await expect(page).toHaveURL(/.*\/desktop/);
});

test.describe('Dashboard & Navigation', () => {
    test('should display active terminal stats', async ({ page }) => {
        // Check for KPI cards - updated to match Noir theme / Desktop strings
        await expect(page.locator('text=Liquidité Globale, Flux de Trésorerie, Système On-Line').or(page.locator('text=TRÉSORERIE GLOBA'))).toBeVisible();
    });

    test('should navigate between settings, crm and analytics', async ({ page }) => {
        // Navigate to Settings
        await page.click('button:has-text("Configuration"), button:has-text("SETTINGS"), button:has-text("PARAMÈTRES")');
        await expect(page).toHaveURL(/.*\/settings/);

        // Navigate to CRM
        await page.click('button:has-text("CRM Clients"), button:has-text("DIRECTORY")');
        await expect(page).toHaveURL(/.*\/crm/);

        // Navigate back to Dashboard
        await page.click('button:has-text("Terminal Principal"), button:has-text("TERMINAL")');
        await expect(page).toHaveURL(/.*\/desktop/);
    });
});
