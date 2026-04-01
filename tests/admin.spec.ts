import { test, expect } from '@playwright/test';

test.describe('Administration & Settings', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        // Use Desktop selectors
        await page.fill('input[placeholder="ENTER USERNAME"]', 'admin');
        await page.fill('input[placeholder="••••••••••••"]', 'Admin@2025!');
        await page.click('button:has-text("SIGN IN")');
        await expect(page).toHaveURL(/.*\/desktop/);

        // Navigate to Settings
        await page.click('button:has-text("Configuration"), button:has-text("SETTINGS"), button:has-text("PARAMÈTRES")');
        await expect(page).toHaveURL(/.*\/settings/);
    });

    test('should add a new staff member and log it in audit', async ({ page }) => {
        // Click Add Member (might be in French or English)
        const addMemberBtn = page.locator('button:has-text("Add Member"), button:has-text("Ajouter")');
        await addMemberBtn.first().click();

        const testUsername = 'e2e_staff_' + Date.now();
        await page.fill('input[placeholder="vince_k"], input[placeholder*="Nom"]', testUsername);
        await page.fill('input[placeholder="vince@aurum.com"], input[placeholder*="Email"]', testUsername + '@aurum.com');
        await page.fill('input[placeholder="••••••••"], input[placeholder*="Passe"]', 'Staff@2024!');

        // Select role
        const select = page.locator('select');
        if (await select.count() > 0) {
            await select.first().selectOption('AGENT');
        }

        // Click Provision
        await page.click('button:has-text("Provision"), button:has-text("Ajouter"), button:has-text("Confirmer")');

        // Verify user appears in table
        await expect(page.locator(`text=${testUsername}`)).toBeVisible();

        // Verify Audit Ledger in Security tab
        await page.click('text=Security Protocol, text=Sécurité, text=AUDIT');

        // Check if AUDIT_LOG action USER_CREATED or similar is there
        await expect(page.locator('text=USER_CREATED, text=CRÉATION').first()).toBeVisible();
    });
});
