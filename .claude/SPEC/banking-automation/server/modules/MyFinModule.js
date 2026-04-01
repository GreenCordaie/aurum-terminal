const AutomationModule = require('./AutomationModule');

class MyFinModule extends AutomationModule {
    constructor(deviceId, runCommand, adbCommand) {
        super(deviceId, runCommand, adbCommand);
        this.packageName = 'bg.myfin.myfin'; // Correct package name from inspection
        this.appName = 'MyFin';
    }

    async launchApp() {
        console.log(`[${this.deviceId}] Launching ${this.appName}...`);
        // Using monkey to launch app is often more reliable than AM start if main activity is not known
        // Simplified monkey command
        await this.exec(`monkey -p ${this.packageName} 1`);
        return { success: true, message: `Opened ${this.appName}` };
    }

    async readBalance() {
        console.log(`[${this.deviceId}] Reading balance for ${this.appName}...`);

        try {
            // 1. Dump UI Hierarchy to a temporary file on device
            const dumpPath = '/data/local/tmp/window_dump.xml'; // /sdcard/ sometimes has permission issues, /data/local/tmp is safer usually, or just /sdcard/
            // Usage of 'uiautomator dump'
            await this.exec(`uiautomator dump ${dumpPath}`);

            // 2. Read the file content
            const { stdout: xmlContent } = await this.exec(`cat ${dumpPath}`);

            // 3. Clean up
            await this.exec(`rm ${dumpPath}`);

            // 4. Parse XML for balance
            // Targets: 
            // - totalAmountTextView (e.g. "0.51 EUR")
            // - money_amount (e.g. "0.51 EUR")

            // Regex to match: resource-id="..." ... text="VALUE" OR text="VALUE" ... resource-id="..."
            // The attribute order can vary.

            // Pattern A: id then text
            const totalBalanceRegexA = /resource-id="bg\.myfin\.myfin:id\/totalAmountTextView"[^>]*text="([^"]+)"/;
            // Pattern B: text then id
            const totalBalanceRegexB = /text="([^"]+)"[^>]*resource-id="bg\.myfin\.myfin:id\/totalAmountTextView"/;

            // Backup ID
            const accountBalanceRegexA = /resource-id="bg\.myfin\.myfin:id\/money_amount"[^>]*text="([^"]+)"/;
            const accountBalanceRegexB = /text="([^"]+)"[^>]*resource-id="bg\.myfin\.myfin:id\/money_amount"/;

            let match = xmlContent.match(totalBalanceRegexA) || xmlContent.match(totalBalanceRegexB) ||
                xmlContent.match(accountBalanceRegexA) || xmlContent.match(accountBalanceRegexB);

            if (match && match[1]) {
                const rawText = match[1].trim(); // "0.51 EUR" or "1,250.00 EUR"
                // Remove currency (non-digit/dot/comma chars at the end usually, or split)
                // Assuming format "NUMBER CURRENCY"
                const parts = rawText.split(' ');
                let amountStr = parts[0];
                const currency = parts.length > 1 ? parts[1] : 'EUR';

                // Handle thousands separator (comma or space) and decimal dot
                // If format is 1,250.00 -> replace , with empty
                // If format is 1.250,00 -> complex, but usually English format in logs shown "0.51"
                // Let's assume standard float parsing after removing ',' if it's not the decimal separator
                // For safety: remove all non-numeric chars except '.' and ','
                // Then normalize. 
                // Simple approach: remove ',' assuming it is thousands separator if '.' exists later?
                // Given "0.51 EUR", pure float. 

                amountStr = amountStr.replace(/,/g, ''); // Remove commas
                const amount = parseFloat(amountStr);

                return {
                    amount: amount,
                    currency: currency,
                    lastUpdated: new Date()
                };
            }

            console.warn("Balance element not found in XML dump.");
            return { amount: 0.00, currency: 'EUR (Not Found)', lastUpdated: new Date() }; // Indicate failure safely

        } catch (error) {
            console.error("Error reading balance:", error);
            throw error;
        }
    }

    async handleLogin(pin) {
        console.log(`[${this.deviceId}] Handling Login...`);

        // 1. Check for Onboarding Screen (First launch)
        // ID: bg.myfin.myfin:id/onboarding_login_btn
        // We can just try to click it, if it exists, good.
        try {
            await this.click('bg.myfin.myfin:id/onboarding_login_btn');
            await this.wait(2000); // Wait for transition to PIN screen
            console.log("Clicked Onboarding Login");
        } catch (e) {
            // Ignore if not present (might already be past it)
            console.log("Onboarding button not found or already past it.");
        }

        // 2. Handle Password/PIN Input
        const passwordFieldId = 'bg.myfin.myfin:id/form_edit_text';
        const loginButtonId = 'bg.myfin.myfin:id/loginButton';

        try {
            // Wait for password field to appear
            await this.wait(2000);

            console.log("Entering password...");
            await this.click(passwordFieldId);
            await this.wait(500);

            // Escape special chars for ADB if needed, though PIN is usually digits
            // If pin is actually a password, ensure it is treated as string
            const escapedPin = pin.toString().replace(/\s/g, '%s');

            // Use shell input text
            await this.exec(`input text "${escapedPin}"`);
            await this.wait(1000);

            // Hide keyboard to ensure button is visible/clickable (sometimes overlays cover it)
            await this.exec(`input keyevent 111`); // KEYCODE_ESCAPE handles back/dismiss keyboard
            await this.wait(500);

            console.log("Clicking Login...");
            await this.click(loginButtonId);
            await this.wait(3000); // Wait for login to process

            return { success: true, message: "Login credentials submitted" };

        } catch (error) {
            console.error("Error during login input:", error);
            return { success: false, message: "Failed to input password/pin" };
        }
    }

    async startTransfer() {
        console.log(`[${this.deviceId}] Starting transfer flow...`);
        // 1. Ensure we are on Dashboard or Accounts
        // For now, assume we are on Dashboard, click "Accounts"
        // ID: bg.myfin.myfin:id/accountsButton
        await this.click('bg.myfin.myfin:id/accountsButton');
        await this.wait(2000); // Wait for animation

        // 2. Click "Send" (Second button in the row)
        // ID: bg.myfin.myfin:id/secondButton
        await this.click('bg.myfin.myfin:id/secondButton');
        await this.wait(2000);

        // 3. Click "Transfer" (First option in the grid)
        // ID: bg.myfin.myfin:id/transferButton
        await this.click('bg.myfin.myfin:id/transferButton');
        await this.wait(2000);

        // 4. Click "New Beneficiary" (First button in the top row)
        // ID: bg.myfin.myfin:id/firstButton
        await this.click('bg.myfin.myfin:id/firstButton');
        await this.wait(2000);

        return { success: true, message: "Navigated to New Beneficiary Form" };
    }

    async fillBeneficiaryForm(details) {
        console.log(`[${this.deviceId}] Filling beneficiary form...`);

        // Helper to clear and input text via ADB
        const inputField = async (id, text) => {
            if (!text) return;
            await this.click(id);
            await this.wait(500);

            // Escape spaces for ADB input text
            const escapedText = text.replace(/\s/g, '%s');
            await this.exec(`input text "${escapedText}"`);
            await this.wait(1000);
            await this.exec(`input keyevent 66`); // Enter/Next
            await this.wait(500);
        };

        // Fill Name
        if (details.name) {
            await inputField('bg.myfin.myfin:id/create_new_beneficiary_step_2_name_edit_text', details.name);
        }

        // Fill IBAN
        if (details.iban) {
            await inputField('bg.myfin.myfin:id/create_new_beneficiary_step_2_iban_edit_text', details.iban);
        }

        // Scroll down to find the ADD button
        console.log("Scrolling down to find ADD button...");
        await this.exec(`input swipe 500 1500 500 500 300`);
        await this.wait(1000);

        // Click ADD
        // ID: bg.myfin.myfin:id/addButton
        await this.click('bg.myfin.myfin:id/addButton');
        await this.wait(2000);

        return { success: true, message: "Form submitted" };
    }

    async enterTransferAmount(amount, reference = "Transfer") {
        console.log(`[${this.deviceId}] Entering amount: ${amount}`);

        // Helper to clear and input text via ADB
        const inputField = async (id, text) => {
            if (!text) return;
            await this.click(id);
            await this.wait(500);

            const escapedText = text.toString().replace(/\s/g, '%s');
            await this.exec(`input text "${escapedText}"`);
            await this.wait(1000);
            await this.exec(`input keyevent 66`); // Enter
            await this.wait(500);
        };

        // 1. Enter Amount
        // ID: bg.myfin.myfin:id/amountEditText
        await inputField('bg.myfin.myfin:id/amountEditText', amount);

        // 2. Enter Reference (Optional but good practice)
        // ID: bg.myfin.myfin:id/beneficiary_payment_reference_edit_text
        await inputField('bg.myfin.myfin:id/beneficiary_payment_reference_edit_text', reference);

        // 3. Click SEND
        // ID: bg.myfin.myfin:id/sendButton
        await this.click('bg.myfin.myfin:id/sendButton');
        await this.wait(2000);

        return { success: true, message: "Transfer Sent" };
    }

    async executeFullTransfer(pin, details) {
        console.log(`[${this.deviceId}] EXECUTING FULL TRANSFER FLOW...`);

        // 1. Launch & Login
        await this.launchApp();
        await this.wait(5000); // Wait for app load
        await this.handleLogin(pin);

        // 2. Check Balance (Optional, just to ensure we are logged in)
        await this.wait(3000);
        await this.readBalance();

        // 3. Navigate to Transfer
        await this.startTransfer();

        // 4. Fill Beneficiary
        await this.fillBeneficiaryForm(details);

        // 5. Enter Amount & Send
        // Wait for screen transition after "ADD"
        await this.wait(3000);
        await this.enterTransferAmount(details.amount, details.reference || "Auto Transfer");

        return { success: true, message: "Full transfer flow completed" };
    }

    async getTransactions(limit = 5) {
        // Placeholder for transaction history
        return [
            { id: 1, type: 'IN', amount: 500, currency: 'EUR', date: new Date() },
            { id: 2, type: 'OUT', amount: 20, currency: 'EUR', date: new Date() }
        ];
    }

    // Removed duplicate startTransfer mock

}

module.exports = MyFinModule;
