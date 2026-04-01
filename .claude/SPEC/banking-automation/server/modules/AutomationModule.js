class AutomationModule {
    constructor(deviceId, runCommand, adbCommand = 'adb') {
        this.deviceId = deviceId;
        this.runCommand = runCommand;
        this.adbCommand = adbCommand;
    }

    async exec(command) {
        // Execute shell info
        return this.runCommand(`${this.adbCommand} -s ${this.deviceId} shell "${command}"`);
    }

    async wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async tap(x, y) {
        await this.exec(`input tap ${x} ${y}`);
    }

    async dumpUi() {
        const dumpPath = '/data/local/tmp/window_dump.xml';
        await this.exec(`uiautomator dump ${dumpPath}`);
        const { stdout } = await this.exec(`cat ${dumpPath}`);
        // Cleanup? Maybe keep it for debugging or clean later. 
        // Removing it is safer for next dump.
        await this.exec(`rm ${dumpPath}`);
        return stdout;
    }

    async getBounds(resourceId) {
        const xml = await this.dumpUi();
        if (!xml) return null;

        // Regex to find node with resource-id and bounds
        // <node ... resource-id="ID" ... bounds="[0,0][100,100]" ... />
        // or
        // <node ... bounds="[0,0][100,100]" ... resource-id="ID" ... />

        // Simple regex approach (might be fragile if attributes order changes wildly, but usually consistent)
        // Look for the cached resource ID in the string, then find bounds attribute near it?
        // XML is usually one long line or properly indented.
        // Let's use a regex that matches the tag containing the ID.
        // <node [^>]*resource-id="bg.myfin.myfin:id/accountsButton"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"

        const escapedId = resourceId.replace(/\./g, '\\.').replace(/\//g, '\\/'); // Escape . and /
        const regex = new RegExp(`resource-id="${escapedId}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`);
        const match = xml.match(regex);

        if (match) {
            const x1 = parseInt(match[1]);
            const y1 = parseInt(match[2]);
            const x2 = parseInt(match[3]);
            const y2 = parseInt(match[4]);
            return {
                x: Math.floor((x1 + x2) / 2),
                y: Math.floor((y1 + y2) / 2)
            };
        }

        // Try reverse order of attributes if needed, or just improve regex
        // Usually resource-id triggers first.
        return null;
    }

    async click(resourceId) {
        console.log(`[${this.deviceId}] Clicking ${resourceId}...`);
        const center = await this.getBounds(resourceId);
        if (center) {
            await this.tap(center.x, center.y);
            return true;
        } else {
            console.warn(`[${this.deviceId}] Element ${resourceId} not found.`);
            return false;
        }
    }

    async launchApp() {
        throw new Error("Method 'launchApp()' must be implemented.");
    }

    async readBalance() {
        throw new Error("Method 'readBalance()' must be implemented.");
    }

    async getTransactions() {
        throw new Error("Method 'getTransactions()' must be implemented.");
    }

    async startTransfer(details) {
        throw new Error("Method 'startTransfer()' must be implemented.");
    }
}

module.exports = AutomationModule;
